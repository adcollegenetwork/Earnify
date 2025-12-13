import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { 
  Search, 
  GraduationCap,
  IndianRupee,
  Percent,
  Filter,
  Loader2,
  Package,
  ShoppingCart,
  User,
  Phone,
  Mail,
  Tag,
  CreditCard,
  FileText
} from "lucide-react";

interface CourseWithCommission {
  id: string;
  name: string;
  description: string | null;
  price: number;
  sale_price: number | null;
  thumbnail_url: string | null;
  category_id: string | null;
  category_name: string | null;
  commission_type: string | null;
  commission_value: number | null;
}

interface Category {
  id: string;
  name: string;
}

interface SaleFormData {
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  coupon_code: string;
  payment_method: string;
  notes: string;
}

const initialSaleForm: SaleFormData = {
  customer_name: "",
  customer_email: "",
  customer_phone: "",
  coupon_code: "",
  payment_method: "upi",
  notes: "",
};

export default function ProductsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [isSellDialogOpen, setIsSellDialogOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<CourseWithCommission | null>(null);
  const [saleForm, setSaleForm] = useState<SaleFormData>(initialSaleForm);
  const [discountAmount, setDiscountAmount] = useState(0);

  // Fetch active courses with their commission rules
  const { data: courses = [], isLoading } = useQuery({
    queryKey: ["reseller-products"],
    queryFn: async () => {
      const { data: coursesData, error: coursesError } = await supabase
        .from("courses")
        .select("*, category:course_categories(name)")
        .eq("is_active", true)
        .order("name");

      if (coursesError) throw coursesError;

      const { data: commissionRules, error: rulesError } = await supabase
        .from("commission_rules")
        .select("*")
        .eq("is_active", true);

      if (rulesError) throw rulesError;

      const coursesWithCommission: CourseWithCommission[] = (coursesData || []).map(course => {
        let applicableRule = commissionRules?.find(r => r.course_id === course.id && !r.reseller_id);
        if (!applicableRule) {
          applicableRule = commissionRules?.find(r => r.is_global === true && !r.course_id && !r.reseller_id);
        }

        return {
          id: course.id,
          name: course.name,
          description: course.description,
          price: course.price,
          sale_price: course.sale_price,
          thumbnail_url: course.thumbnail_url,
          category_id: course.category_id,
          category_name: course.category?.name || null,
          commission_type: applicableRule?.rule_type || null,
          commission_value: applicableRule 
            ? (applicableRule.first_sale_value || applicableRule.recurring_value) 
            : null,
        };
      });

      return coursesWithCommission;
    },
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["product-categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("course_categories")
        .select("id, name")
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      return data as Category[];
    },
  });

  // Create order mutation
  const createOrderMutation = useMutation({
    mutationFn: async (data: { product: CourseWithCommission; form: SaleFormData }) => {
      const { product, form } = data;
      const basePrice = product.sale_price || product.price;
      const finalAmount = Math.max(0, basePrice - discountAmount);
      
      // Generate a temporary order number (will be overwritten by trigger)
      const tempOrderNumber = `TN${Date.now()}`;

      const { data: order, error } = await supabase.from("orders").insert([{
        order_number: tempOrderNumber,
        course_id: product.id,
        reseller_id: user?.id,
        customer_name: form.customer_name,
        customer_email: form.customer_email,
        customer_phone: form.customer_phone || null,
        amount: basePrice,
        discount_amount: discountAmount,
        final_amount: finalAmount,
        payment_method: form.payment_method,
        order_status: "pending",
        payment_status: "pending",
      }]).select().single();

      if (error) throw error;
      return order;
    },
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      setIsSellDialogOpen(false);
      setSelectedProduct(null);
      setSaleForm(initialSaleForm);
      setDiscountAmount(0);
      toast({ 
        title: "Order created successfully!", 
        description: `Order #${order.order_number} has been created.` 
      });
    },
    onError: (error: any) => {
      toast({ 
        title: "Failed to create order", 
        description: error.message,
        variant: "destructive"
      });
    },
  });

  const openSellDialog = (product: CourseWithCommission) => {
    setSelectedProduct(product);
    setSaleForm(initialSaleForm);
    setDiscountAmount(0);
    setIsSellDialogOpen(true);
  };

  const handleApplyCoupon = () => {
    // Simple coupon validation - in production this would check against a coupons table
    if (saleForm.coupon_code.toUpperCase() === "WELCOME10") {
      const basePrice = selectedProduct?.sale_price || selectedProduct?.price || 0;
      setDiscountAmount(basePrice * 0.1);
      toast({ title: "Coupon applied!", description: "10% discount applied" });
    } else if (saleForm.coupon_code.toUpperCase() === "FLAT500") {
      setDiscountAmount(500);
      toast({ title: "Coupon applied!", description: "₹500 discount applied" });
    } else if (saleForm.coupon_code) {
      toast({ title: "Invalid coupon", description: "This coupon code is not valid", variant: "destructive" });
      setDiscountAmount(0);
    }
  };

  const handleSubmitSale = () => {
    if (!selectedProduct) return;
    createOrderMutation.mutate({ product: selectedProduct, form: saleForm });
  };

  const filteredCourses = courses.filter((course) => {
    const matchesSearch = 
      course.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      course.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = 
      categoryFilter === "all" || course.category_id === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const coursesByCategory = filteredCourses.reduce((acc, course) => {
    const categoryName = course.category_name || "Uncategorized";
    if (!acc[categoryName]) {
      acc[categoryName] = [];
    }
    acc[categoryName].push(course);
    return acc;
  }, {} as Record<string, CourseWithCommission[]>);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getCommissionDisplay = (course: CourseWithCommission) => {
    if (!course.commission_value) return null;
    
    if (course.commission_type === "percentage") {
      return (
        <div className="flex items-center gap-1 text-success font-medium">
          <Percent className="h-3.5 w-3.5" />
          <span>{course.commission_value}% Commission</span>
        </div>
      );
    } else {
      return (
        <div className="flex items-center gap-1 text-success font-medium">
          <IndianRupee className="h-3.5 w-3.5" />
          <span>{formatCurrency(course.commission_value)} Commission</span>
        </div>
      );
    }
  };

  const calculateCommissionAmount = (course: CourseWithCommission) => {
    if (!course.commission_value) return null;
    const salePrice = course.sale_price || course.price;
    
    if (course.commission_type === "percentage") {
      return (salePrice * course.commission_value) / 100;
    }
    return course.commission_value;
  };

  const getFinalAmount = () => {
    if (!selectedProduct) return 0;
    const basePrice = selectedProduct.sale_price || selectedProduct.price;
    return Math.max(0, basePrice - discountAmount);
  };

  return (
    <AppLayout
      title="Products"
      description="Browse available products and sell to your customers"
    >
      <div className="space-y-6 animate-fade-in">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="bg-card rounded-xl border border-border p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Package className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{courses.length}</p>
                <p className="text-sm text-muted-foreground">Total Products</p>
              </div>
            </div>
          </div>
          <div className="bg-card rounded-xl border border-border p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
                <GraduationCap className="h-5 w-5 text-success" />
              </div>
              <div>
                <p className="text-2xl font-bold">{categories.length}</p>
                <p className="text-sm text-muted-foreground">Categories</p>
              </div>
            </div>
          </div>
          <div className="bg-card rounded-xl border border-border p-5 col-span-2 lg:col-span-1">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-info/10 flex items-center justify-center">
                <Percent className="h-5 w-5 text-info" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {courses.filter(c => c.commission_value).length}
                </p>
                <p className="text-sm text-muted-foreground">With Commission</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search products..."
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[180px]">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        )}

        {/* Empty State */}
        {!isLoading && filteredCourses.length === 0 && (
          <div className="text-center py-12">
            <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium">No products found</h3>
            <p className="text-muted-foreground">Try adjusting your search or filter criteria</p>
          </div>
        )}

        {/* Products by Category */}
        {!isLoading && Object.entries(coursesByCategory).map(([categoryName, categoryCourses]) => (
          <div key={categoryName} className="space-y-4">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold">{categoryName}</h2>
              <Badge variant="secondary">{categoryCourses.length}</Badge>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {categoryCourses.map((course) => {
                const commissionAmount = calculateCommissionAmount(course);
                
                return (
                  <Card key={course.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex items-start gap-3">
                        <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <GraduationCap className="h-6 w-6 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <CardTitle className="text-base line-clamp-2">{course.name}</CardTitle>
                          {course.description && (
                            <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                              {course.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="space-y-3">
                        {/* Price */}
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Price</span>
                          <div className="text-right">
                            {course.sale_price ? (
                              <div className="flex items-center gap-2">
                                <span className="text-sm text-muted-foreground line-through">
                                  {formatCurrency(course.price)}
                                </span>
                                <span className="font-semibold text-foreground">
                                  {formatCurrency(course.sale_price)}
                                </span>
                              </div>
                            ) : (
                              <span className="font-semibold">{formatCurrency(course.price)}</span>
                            )}
                          </div>
                        </div>
                        
                        {/* Commission */}
                        <div className="pt-3 border-t border-border">
                          {course.commission_value ? (
                            <div className="space-y-2">
                              {getCommissionDisplay(course)}
                              {commissionAmount && (
                                <div className="flex items-center justify-between text-sm">
                                  <span className="text-muted-foreground">You earn per sale</span>
                                  <span className="font-bold text-success">
                                    {formatCurrency(commissionAmount)}
                                  </span>
                                </div>
                              )}
                            </div>
                          ) : (
                            <p className="text-sm text-muted-foreground italic">
                              Commission not set
                            </p>
                          )}
                        </div>

                        {/* Sell Button */}
                        <Button 
                          className="w-full mt-3" 
                          onClick={() => openSellDialog(course)}
                        >
                          <ShoppingCart className="h-4 w-4 mr-2" />
                          Sell This Product
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        ))}

        {/* Sell Dialog */}
        <Dialog open={isSellDialogOpen} onOpenChange={setIsSellDialogOpen}>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5 text-primary" />
                Create Sale
              </DialogTitle>
              <DialogDescription>
                Enter customer details to create a new sale for{" "}
                <span className="font-medium text-foreground">{selectedProduct?.name}</span>
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              {/* Product Summary */}
              <div className="p-4 bg-muted/50 rounded-lg border border-border">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <GraduationCap className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{selectedProduct?.name}</p>
                    <p className="text-sm text-muted-foreground">
                      Base Price: {formatCurrency(selectedProduct?.sale_price || selectedProduct?.price || 0)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Customer Details */}
              <div className="space-y-4">
                <h4 className="font-medium flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Customer Details
                </h4>
                
                <div className="space-y-2">
                  <Label htmlFor="customer_name">Customer Name *</Label>
                  <Input
                    id="customer_name"
                    value={saleForm.customer_name}
                    onChange={(e) => setSaleForm({ ...saleForm, customer_name: e.target.value })}
                    placeholder="Enter customer's full name"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="customer_email" className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5" />
                    Email Address *
                  </Label>
                  <Input
                    id="customer_email"
                    type="email"
                    value={saleForm.customer_email}
                    onChange={(e) => setSaleForm({ ...saleForm, customer_email: e.target.value })}
                    placeholder="customer@example.com"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="customer_phone" className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5" />
                    Mobile Number
                  </Label>
                  <Input
                    id="customer_phone"
                    type="tel"
                    value={saleForm.customer_phone}
                    onChange={(e) => setSaleForm({ ...saleForm, customer_phone: e.target.value })}
                    placeholder="+91 9876543210"
                  />
                </div>
              </div>

              {/* Coupon Code */}
              <div className="space-y-2">
                <Label htmlFor="coupon_code" className="flex items-center gap-2">
                  <Tag className="h-3.5 w-3.5" />
                  Coupon Code (Optional)
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="coupon_code"
                    value={saleForm.coupon_code}
                    onChange={(e) => setSaleForm({ ...saleForm, coupon_code: e.target.value.toUpperCase() })}
                    placeholder="Enter coupon code"
                    className="flex-1"
                  />
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={handleApplyCoupon}
                    disabled={!saleForm.coupon_code}
                  >
                    Apply
                  </Button>
                </div>
                {discountAmount > 0 && (
                  <p className="text-sm text-success">
                    Discount applied: {formatCurrency(discountAmount)}
                  </p>
                )}
              </div>

              {/* Payment Method */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <CreditCard className="h-3.5 w-3.5" />
                  Payment Method
                </Label>
                <Select
                  value={saleForm.payment_method}
                  onValueChange={(value) => setSaleForm({ ...saleForm, payment_method: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select payment method" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="upi">UPI</SelectItem>
                    <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="card">Credit/Debit Card</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Notes */}
              <div className="space-y-2">
                <Label htmlFor="notes" className="flex items-center gap-2">
                  <FileText className="h-3.5 w-3.5" />
                  Additional Notes (Optional)
                </Label>
                <Textarea
                  id="notes"
                  value={saleForm.notes}
                  onChange={(e) => setSaleForm({ ...saleForm, notes: e.target.value })}
                  placeholder="Any additional information about this sale..."
                  rows={2}
                />
              </div>

              {/* Order Summary */}
              <div className="p-4 bg-primary/5 rounded-lg border border-primary/20 space-y-2">
                <h4 className="font-medium">Order Summary</h4>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Product Price</span>
                  <span>{formatCurrency(selectedProduct?.sale_price || selectedProduct?.price || 0)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-sm text-success">
                    <span>Discount</span>
                    <span>-{formatCurrency(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold pt-2 border-t border-border">
                  <span>Final Amount</span>
                  <span className="text-primary">{formatCurrency(getFinalAmount())}</span>
                </div>
                {selectedProduct?.commission_value && (
                  <div className="flex justify-between text-sm text-success pt-2 border-t border-border">
                    <span>Your Commission</span>
                    <span className="font-medium">
                      {formatCurrency(calculateCommissionAmount(selectedProduct) || 0)}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setIsSellDialogOpen(false);
                  setSaleForm(initialSaleForm);
                  setDiscountAmount(0);
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSubmitSale}
                disabled={
                  !saleForm.customer_name || 
                  !saleForm.customer_email || 
                  createOrderMutation.isPending
                }
              >
                {createOrderMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Create Sale
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
