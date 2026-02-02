import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SaleDialog } from "@/components/sales/SaleDialog";
import { ProductTagBadge } from "@/components/products/ProductTagBadge";
import { 
  Search, 
  Package,
  IndianRupee,
  Percent,
  Filter,
  Loader2,
  ShoppingCart,
  Eye,
  EyeOff,
} from "lucide-react";

interface ProductTag {
  id: string;
  name: string;
  badge_color: string;
  badge_text_color: string | null;
  discount_percentage: number | null;
}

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
  tags: ProductTag[];
}

interface Category {
  id: string;
  name: string;
}

export default function ProductsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [isSellDialogOpen, setIsSellDialogOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<CourseWithCommission | null>(null);
  const [visibleCommissions, setVisibleCommissions] = useState<Set<string>>(new Set());

  const toggleCommissionVisibility = (courseId: string) => {
    setVisibleCommissions(prev => {
      const newSet = new Set(prev);
      if (newSet.has(courseId)) {
        newSet.delete(courseId);
      } else {
        newSet.add(courseId);
      }
      return newSet;
    });
  };

  // Fetch active courses with their commission and tags
  const { data: courses = [], isLoading } = useQuery({
    queryKey: ["reseller-products"],
    queryFn: async () => {
      const { data: coursesData, error: coursesError } = await supabase
        .from("courses")
        .select("*, category:course_categories(name)")
        .eq("is_active", true)
        .order("name");

      if (coursesError) throw coursesError;

      // Fetch all course tags with their tag details
      const { data: courseTagsData } = await supabase
        .from("course_tags")
        .select("course_id, tag:product_tags(*)");

      // Create a map of course_id to tags
      const courseTagsMap = new Map<string, ProductTag[]>();
      courseTagsData?.forEach(ct => {
        if (ct.tag && ct.course_id) {
          const existing = courseTagsMap.get(ct.course_id) || [];
          existing.push(ct.tag as ProductTag);
          courseTagsMap.set(ct.course_id, existing);
        }
      });

      const coursesWithCommission: CourseWithCommission[] = (coursesData || []).map(course => ({
        id: course.id,
        name: course.name,
        description: course.description,
        price: course.price,
        sale_price: course.sale_price,
        thumbnail_url: course.thumbnail_url,
        category_id: course.category_id,
        category_name: course.category?.name || null,
        commission_type: course.commission_type || null,
        commission_value: course.commission_value || null,
        tags: courseTagsMap.get(course.id) || [],
      }));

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

  const openSellDialog = (product: CourseWithCommission) => {
    setSelectedProduct(product);
    setIsSellDialogOpen(true);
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
                <Package className="h-5 w-5 text-success" />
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
                      {/* Tags at the top */}
                      {course.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mb-3">
                          {course.tags.map((tag) => (
                            <ProductTagBadge
                              key={tag.id}
                              name={tag.name}
                              badgeColor={tag.badge_color}
                              badgeTextColor={tag.badge_text_color || undefined}
                              discountPercentage={tag.discount_percentage}
                              size="sm"
                            />
                          ))}
                        </div>
                      )}
                      <div className="flex items-start gap-3">
                        {course.thumbnail_url ? (
                          <img 
                            src={course.thumbnail_url} 
                            alt={course.name}
                            className="h-12 w-12 rounded-lg object-cover flex-shrink-0"
                          />
                        ) : (
                          <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                            <Package className="h-6 w-6 text-primary" />
                          </div>
                        )}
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
                        
                        {/* Commission Toggle */}
                        <div className="pt-3 border-t border-border">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="w-full justify-between text-muted-foreground hover:text-foreground"
                            onClick={() => toggleCommissionVisibility(course.id)}
                          >
                            <span className="text-sm">Commission Details</span>
                            {visibleCommissions.has(course.id) ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </Button>
                          
                          {visibleCommissions.has(course.id) && (
                            <div className="mt-3 p-3 rounded-lg bg-muted/50 space-y-2">
                              {course.commission_value ? (
                                <>
                                  {getCommissionDisplay(course)}
                                  {commissionAmount && (
                                    <div className="flex items-center justify-between text-sm">
                                      <span className="text-muted-foreground">You earn per sale</span>
                                      <span className="font-bold text-success">
                                        {formatCurrency(commissionAmount)}
                                      </span>
                                    </div>
                                  )}
                                </>
                              ) : (
                                <p className="text-sm text-muted-foreground italic">
                                  Commission not set
                                </p>
                              )}
                            </div>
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

        {/* Sale Dialog */}
        <SaleDialog 
          open={isSellDialogOpen} 
          onOpenChange={setIsSellDialogOpen}
          product={selectedProduct}
        />
      </div>
    </AppLayout>
  );
}
