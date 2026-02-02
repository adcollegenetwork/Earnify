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
  Sparkles,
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
        <div className="flex items-center gap-1.5 text-success font-medium">
          <Percent className="h-3.5 w-3.5" />
          <span>{course.commission_value}% Commission</span>
        </div>
      );
    } else {
      return (
        <div className="flex items-center gap-1.5 text-success font-medium">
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
          <div className="bg-card rounded-xl border border-border p-5 hover:shadow-md transition-shadow">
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
          <div className="bg-card rounded-xl border border-border p-5 hover:shadow-md transition-shadow">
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
          <div className="bg-card rounded-xl border border-border p-5 col-span-2 lg:col-span-1 hover:shadow-md transition-shadow">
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
          <div className="text-center py-16">
            <div className="w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
              <Package className="h-10 w-10 text-muted-foreground/50" />
            </div>
            <h3 className="text-lg font-medium">No products found</h3>
            <p className="text-muted-foreground mt-1">Try adjusting your search or filter criteria</p>
          </div>
        )}

        {/* Products by Category */}
        {!isLoading && Object.entries(coursesByCategory).map(([categoryName, categoryCourses]) => (
          <div key={categoryName} className="space-y-4">
            {/* Category Header with gradient accent */}
            <div className="flex items-center gap-3">
              <div className="relative">
                <h2 className="text-lg font-semibold">{categoryName}</h2>
                <div className="absolute -bottom-1 left-0 h-0.5 w-12 bg-gradient-to-r from-primary to-primary/30 rounded-full" />
              </div>
              <Badge variant="secondary" className="font-medium">
                {categoryCourses.length}
              </Badge>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {categoryCourses.map((course, index) => {
                const commissionAmount = calculateCommissionAmount(course);
                
                return (
                  <Card 
                    key={course.id} 
                    className="group overflow-hidden flex flex-col hover:shadow-xl transition-all duration-300 hover:scale-[1.02] hover:border-primary/30"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    {/* Square Product Image with Tags */}
                    <div className="relative aspect-square bg-muted overflow-hidden">
                      {course.thumbnail_url ? (
                        <img 
                          src={course.thumbnail_url} 
                          alt={course.name}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-muted to-muted/50">
                          <Package className="h-16 w-16 text-muted-foreground/20" />
                          <span className="text-xs text-muted-foreground/40">No Image</span>
                        </div>
                      )}
                      
                      {/* Gradient overlay on hover */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                      
                      {/* Tags overlay on image with glassmorphism */}
                      {course.tags.length > 0 && (
                        <div className="absolute top-2 left-2 flex flex-wrap gap-1.5 max-w-[calc(100%-16px)]">
                          {course.tags.map((tag) => (
                            <ProductTagBadge
                              key={tag.id}
                              name={tag.name}
                              badgeColor={tag.badge_color}
                              badgeTextColor={tag.badge_text_color || undefined}
                              discountPercentage={tag.discount_percentage}
                              size="sm"
                              className="shadow-lg backdrop-blur-sm"
                            />
                          ))}
                        </div>
                      )}
                      
                      {/* Commission badge on image */}
                      {commissionAmount && (
                        <div className="absolute bottom-2 right-2">
                          <div className="flex items-center gap-1 bg-success/90 backdrop-blur-sm text-white text-xs font-semibold px-2 py-1 rounded-full shadow-lg">
                            <Sparkles className="h-3 w-3" />
                            Earn {formatCurrency(commissionAmount)}
                          </div>
                        </div>
                      )}
                    </div>
                    
                    {/* Card Content - Flex column for proper alignment */}
                    <div className="flex flex-col flex-1">
                      <CardHeader className="pb-2 pt-4">
                        <CardTitle className="text-base font-semibold line-clamp-2 group-hover:text-primary transition-colors">
                          {course.name}
                        </CardTitle>
                        {course.description && (
                          <p className="text-sm text-muted-foreground line-clamp-2 mt-1.5">
                            {course.description}
                          </p>
                        )}
                      </CardHeader>
                      
                      <CardContent className="pt-0 pb-4 flex flex-col flex-1">
                        <div className="space-y-3">
                          {/* Price with improved styling */}
                          <div className="flex items-center justify-between py-2 px-3 rounded-lg bg-muted/50">
                            <span className="text-sm text-muted-foreground">Price</span>
                            <div className="text-right">
                              {course.sale_price ? (
                                <div className="flex items-center gap-2">
                                  <span className="text-sm text-muted-foreground line-through">
                                    {formatCurrency(course.price)}
                                  </span>
                                  <span className="font-bold text-lg text-foreground">
                                    {formatCurrency(course.sale_price)}
                                  </span>
                                </div>
                              ) : (
                                <span className="font-bold text-lg">{formatCurrency(course.price)}</span>
                              )}
                            </div>
                          </div>
                          
                          {/* Commission Toggle with improved styling */}
                          <div className="border-t border-border pt-3">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="w-full justify-between text-muted-foreground hover:text-foreground hover:bg-muted/50"
                              onClick={() => toggleCommissionVisibility(course.id)}
                            >
                              <span className="text-sm font-medium">Commission Details</span>
                              {visibleCommissions.has(course.id) ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </Button>
                            
                            {visibleCommissions.has(course.id) && (
                              <div className="mt-3 p-3 rounded-lg bg-success/5 border border-success/20 space-y-2 animate-fade-in">
                                {course.commission_value ? (
                                  <>
                                    {getCommissionDisplay(course)}
                                    {commissionAmount && (
                                      <div className="flex items-center justify-between text-sm pt-1">
                                        <span className="text-muted-foreground">You earn per sale</span>
                                        <span className="font-bold text-success text-base">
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
                        </div>

                        {/* Spacer to push button to bottom */}
                        <div className="flex-grow min-h-3" />

                        {/* Sell Button - Always at bottom */}
                        <Button 
                          className="w-full mt-4 group/btn relative overflow-hidden" 
                          onClick={() => openSellDialog(course)}
                        >
                          <span className="relative z-10 flex items-center justify-center gap-2">
                            <ShoppingCart className="h-4 w-4 transition-transform group-hover/btn:scale-110" />
                            Sell This Product
                          </span>
                        </Button>
                      </CardContent>
                    </div>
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
