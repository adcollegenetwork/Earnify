import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { ProductImageUpload } from "@/components/products/ProductImageUpload";
import { ProductTagBadge } from "@/components/products/ProductTagBadge";
import { 
  Plus, 
  Search, 
  MoreHorizontal, 
  Pencil, 
  Trash2, 
  Package,
  IndianRupee,
  Percent,
  Eye,
  EyeOff,
  FolderPlus,
  Loader2,
  ImageIcon
} from "lucide-react";
import { format } from "date-fns";

interface Course {
  id: string;
  name: string;
  description: string | null;
  price: number;
  sale_price: number | null;
  thumbnail_url: string | null;
  is_active: boolean;
  category_id: string | null;
  created_at: string;
  category?: { name: string } | null;
  commission_type: string | null;
  commission_value: number | null;
}

interface Category {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
}

interface ProductTag {
  id: string;
  name: string;
  badge_color: string;
  badge_text_color: string;
  discount_percentage: number | null;
}

interface CourseTag {
  tag_id: string;
  tag: ProductTag;
}

export default function CoursesList() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    sale_price: "",
    category_id: "",
    is_active: true,
    commission_type: "percentage" as "percentage" | "fixed",
    commission_value: "",
    thumbnail_url: null as string | null,
    selectedTags: [] as string[],
  });
  const [categoryForm, setCategoryForm] = useState({ name: "", description: "" });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: courses, isLoading } = useQuery({
    queryKey: ["courses"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("courses")
        .select("*, category:course_categories(name)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Course[];
    },
  });

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("course_categories")
        .select("*")
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      return data as Category[];
    },
  });

  const { data: availableTags = [] } = useQuery({
    queryKey: ["product-tags"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_tags")
        .select("*")
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      return data as ProductTag[];
    },
  });

  const createCourse = useMutation({
    mutationFn: async (data: typeof formData) => {
      const { data: newCourse, error } = await supabase.from("courses").insert({
        name: data.name,
        description: data.description || null,
        price: parseFloat(data.price),
        sale_price: data.sale_price ? parseFloat(data.sale_price) : null,
        category_id: data.category_id || null,
        is_active: data.is_active,
        commission_type: data.commission_type,
        commission_value: data.commission_value ? parseFloat(data.commission_value) : 0,
        thumbnail_url: data.thumbnail_url,
      }).select().single();
      if (error) throw error;
      
      // Insert course tags
      if (data.selectedTags.length > 0 && newCourse) {
        const tagInserts = data.selectedTags.map(tagId => ({
          course_id: newCourse.id,
          tag_id: tagId,
        }));
        const { error: tagError } = await supabase.from("course_tags").insert(tagInserts);
        if (tagError) throw tagError;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      queryClient.invalidateQueries({ queryKey: ["reseller-products"] });
      setIsAddOpen(false);
      resetForm();
      toast({ title: "Product created successfully" });
    },
    onError: (error) => {
      toast({ title: "Error creating product", description: error.message, variant: "destructive" });
    },
  });

  const updateCourse = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: typeof formData }) => {
      const { error } = await supabase
        .from("courses")
        .update({
          name: data.name,
          description: data.description || null,
          price: parseFloat(data.price),
          sale_price: data.sale_price ? parseFloat(data.sale_price) : null,
          category_id: data.category_id || null,
          is_active: data.is_active,
          commission_type: data.commission_type,
          commission_value: data.commission_value ? parseFloat(data.commission_value) : 0,
          thumbnail_url: data.thumbnail_url,
        })
        .eq("id", id);
      if (error) throw error;
      
      // Update course tags: delete existing and insert new
      await supabase.from("course_tags").delete().eq("course_id", id);
      if (data.selectedTags.length > 0) {
        const tagInserts = data.selectedTags.map(tagId => ({
          course_id: id,
          tag_id: tagId,
        }));
        const { error: tagError } = await supabase.from("course_tags").insert(tagInserts);
        if (tagError) throw tagError;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      queryClient.invalidateQueries({ queryKey: ["reseller-products"] });
      setIsEditOpen(false);
      setSelectedCourse(null);
      resetForm();
      toast({ title: "Product updated successfully" });
    },
    onError: (error) => {
      toast({ title: "Error updating product", description: error.message, variant: "destructive" });
    },
  });

  const deleteCourse = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("courses").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      queryClient.invalidateQueries({ queryKey: ["reseller-products"] });
      toast({ title: "Product deleted successfully" });
    },
    onError: (error) => {
      toast({ title: "Error deleting product", description: error.message, variant: "destructive" });
    },
  });

  const createCategory = useMutation({
    mutationFn: async (data: typeof categoryForm) => {
      const { error } = await supabase.from("course_categories").insert({
        name: data.name,
        description: data.description || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      setIsCategoryOpen(false);
      setCategoryForm({ name: "", description: "" });
      toast({ title: "Category created successfully" });
    },
    onError: (error) => {
      toast({ title: "Error creating category", description: error.message, variant: "destructive" });
    },
  });

  const toggleStatus = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from("courses")
        .update({ is_active })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      queryClient.invalidateQueries({ queryKey: ["reseller-products"] });
      toast({ title: "Product status updated" });
    },
  });

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      price: "",
      sale_price: "",
      category_id: "",
      is_active: true,
      commission_type: "percentage",
      commission_value: "",
      thumbnail_url: null,
      selectedTags: [],
    });
  };

  const openEditDialog = async (course: Course) => {
    setSelectedCourse(course);
    
    // Fetch existing tags for this course
    const { data: existingTags } = await supabase
      .from("course_tags")
      .select("tag_id")
      .eq("course_id", course.id);
    
    const tagIds = existingTags?.map(t => t.tag_id) || [];
    
    setFormData({
      name: course.name,
      description: course.description || "",
      price: course.price.toString(),
      sale_price: course.sale_price?.toString() || "",
      category_id: course.category_id || "",
      is_active: course.is_active,
      commission_type: (course.commission_type as "percentage" | "fixed") || "percentage",
      commission_value: course.commission_value?.toString() || "",
      thumbnail_url: course.thumbnail_url,
      selectedTags: tagIds,
    });
    setIsEditOpen(true);
  };

  const filteredCourses = courses?.filter((course) =>
    course.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    course.category?.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Products</h1>
            <p className="text-muted-foreground">Manage your product catalog and pricing</p>
          </div>
          <div className="flex gap-2">
            <Dialog open={isCategoryOpen} onOpenChange={setIsCategoryOpen}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <FolderPlus className="h-4 w-4 mr-2" />
                  Add Category
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Category</DialogTitle>
                  <DialogDescription>Create a new product category</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>Category Name</Label>
                    <Input
                      value={categoryForm.name}
                      onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                      placeholder="e.g., Web Development"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Description</Label>
                    <Textarea
                      value={categoryForm.description}
                      onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                      placeholder="Brief description..."
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsCategoryOpen(false)}>Cancel</Button>
                  <Button onClick={() => createCategory.mutate(categoryForm)} disabled={!categoryForm.name}>
                    Create Category
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Product
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Add New Product</DialogTitle>
                  <DialogDescription>Create a new product for resellers to sell. Image is required.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  {/* Product Image - Required */}
                  <div className="space-y-2">
                    <Label className="flex items-center gap-1">
                      Product Image
                      <span className="text-destructive">*</span>
                    </Label>
                    <ProductImageUpload
                      value={formData.thumbnail_url}
                      onChange={(url) => setFormData({ ...formData, thumbnail_url: url })}
                    />
                    <p className="text-xs text-muted-foreground">
                      Upload a square image (500×500px recommended)
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Product Name</Label>
                    <Input
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g., Complete Web Development Bootcamp"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Category</Label>
                    <Select
                      value={formData.category_id}
                      onValueChange={(value) => setFormData({ ...formData, category_id: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories?.map((cat) => (
                          <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Description</Label>
                    <Textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Course description..."
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Price (₹)</Label>
                      <Input
                        type="number"
                        value={formData.price}
                        onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                        placeholder="9999"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Sale Price (₹)</Label>
                      <Input
                        type="number"
                        value={formData.sale_price}
                        onChange={(e) => setFormData({ ...formData, sale_price: e.target.value })}
                        placeholder="7999"
                      />
                    </div>
                  </div>
                  
                  {/* Product Tags */}
                  <div className="space-y-2">
                    <Label>Product Tags</Label>
                    <div className="flex flex-wrap gap-2 p-3 border border-border rounded-lg bg-background">
                      {availableTags.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No tags available</p>
                      ) : (
                        availableTags.map((tag) => {
                          const isSelected = formData.selectedTags.includes(tag.id);
                          return (
                            <button
                              key={tag.id}
                              type="button"
                              onClick={() => {
                                setFormData(prev => ({
                                  ...prev,
                                  selectedTags: isSelected
                                    ? prev.selectedTags.filter(id => id !== tag.id)
                                    : [...prev.selectedTags, tag.id]
                                }));
                              }}
                              className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium transition-all ${
                                isSelected 
                                  ? 'ring-2 ring-offset-2 ring-primary' 
                                  : 'opacity-60 hover:opacity-100'
                              }`}
                              style={{
                                backgroundColor: tag.badge_color,
                                color: tag.badge_text_color || '#FFFFFF',
                              }}
                            >
                              {tag.discount_percentage ? `${tag.discount_percentage}% OFF` : tag.name}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                  
                  {/* Commission Settings */}
                  <div className="space-y-3 p-4 bg-muted/50 rounded-lg border border-border">
                    <Label className="text-sm font-medium">Reseller Commission</Label>
                    <RadioGroup
                      value={formData.commission_type}
                      onValueChange={(value) => setFormData({ ...formData, commission_type: value as "percentage" | "fixed" })}
                      className="flex gap-4"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="percentage" id="percentage" />
                        <Label htmlFor="percentage" className="font-normal cursor-pointer flex items-center gap-1">
                          <Percent className="h-3.5 w-3.5" /> Percentage
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="fixed" id="fixed" />
                        <Label htmlFor="fixed" className="font-normal cursor-pointer flex items-center gap-1">
                          <IndianRupee className="h-3.5 w-3.5" /> Fixed Amount
                        </Label>
                      </div>
                    </RadioGroup>
                    <div className="space-y-2">
                      <Label className="text-sm">
                        {formData.commission_type === "percentage" ? "Commission (%)" : "Commission (₹)"}
                      </Label>
                      <Input
                        type="number"
                        value={formData.commission_value}
                        onChange={(e) => setFormData({ ...formData, commission_value: e.target.value })}
                        placeholder={formData.commission_type === "percentage" ? "e.g., 10" : "e.g., 500"}
                      />
                      <p className="text-xs text-muted-foreground">
                        Amount the reseller will receive for each sale of this product
                      </p>
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => { setIsAddOpen(false); resetForm(); }}>Cancel</Button>
                  <Button 
                    onClick={() => createCourse.mutate(formData)} 
                    disabled={!formData.name || !formData.price || !formData.thumbnail_url || createCourse.isPending}
                  >
                    {createCourse.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    Create Product
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Search */}
        <div className="flex gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search products..."
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Table */}
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-10">
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                    </div>
                  </TableCell>
                </TableRow>
              ) : filteredCourses?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                    No products found
                  </TableCell>
                </TableRow>
              ) : (
                  filteredCourses?.map((course) => (
                    <TableRow key={course.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {course.thumbnail_url ? (
                            <img 
                              src={course.thumbnail_url} 
                              alt={course.name}
                              className="h-12 w-12 rounded-lg object-cover flex-shrink-0"
                            />
                          ) : (
                            <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                              <Package className="h-5 w-5 text-muted-foreground" />
                            </div>
                          )}
                          <div>
                            <p className="font-medium">{course.name}</p>
                            {course.description && (
                              <p className="text-sm text-muted-foreground line-clamp-1">{course.description}</p>
                            )}
                          </div>
                        </div>
                      </TableCell>
                    <TableCell>
                      {course.category?.name ? (
                        <Badge variant="outline">{course.category.name}</Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        {course.sale_price ? (
                          <>
                            <span className="font-medium flex items-center">
                              <IndianRupee className="h-3 w-3" />
                              {course.sale_price.toLocaleString()}
                            </span>
                            <span className="text-xs text-muted-foreground line-through flex items-center">
                              <IndianRupee className="h-2.5 w-2.5" />
                              {course.price.toLocaleString()}
                            </span>
                          </>
                        ) : (
                          <span className="font-medium flex items-center">
                            <IndianRupee className="h-3 w-3" />
                            {course.price.toLocaleString()}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={course.is_active ? "default" : "secondary"}>
                        {course.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {format(new Date(course.created_at), "MMM d, yyyy")}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openEditDialog(course)}>
                            <Pencil className="h-4 w-4 mr-2" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => toggleStatus.mutate({ id: course.id, is_active: !course.is_active })}
                          >
                            {course.is_active ? (
                              <><EyeOff className="h-4 w-4 mr-2" /> Deactivate</>
                            ) : (
                              <><Eye className="h-4 w-4 mr-2" /> Activate</>
                            )}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => deleteCourse.mutate(course.id)}
                            className="text-destructive focus:text-destructive"
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Product</DialogTitle>
              <DialogDescription>Update product details. Image is required.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              {/* Product Image - Required */}
              <div className="space-y-2">
                <Label className="flex items-center gap-1">
                  Product Image
                  <span className="text-destructive">*</span>
                </Label>
                <ProductImageUpload
                  value={formData.thumbnail_url}
                  onChange={(url) => setFormData({ ...formData, thumbnail_url: url })}
                />
                <p className="text-xs text-muted-foreground">
                  Upload a square image (500×500px recommended)
                </p>
              </div>
              
              <div className="space-y-2">
                <Label>Product Name</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Select
                  value={formData.category_id}
                  onValueChange={(value) => setFormData({ ...formData, category_id: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories?.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Price (₹)</Label>
                  <Input
                    type="number"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Sale Price (₹)</Label>
                  <Input
                    type="number"
                    value={formData.sale_price}
                    onChange={(e) => setFormData({ ...formData, sale_price: e.target.value })}
                  />
                </div>
              </div>
              
              {/* Product Tags */}
              <div className="space-y-2">
                <Label>Product Tags</Label>
                <div className="flex flex-wrap gap-2 p-3 border border-border rounded-lg bg-background">
                  {availableTags.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No tags available</p>
                  ) : (
                    availableTags.map((tag) => {
                      const isSelected = formData.selectedTags.includes(tag.id);
                      return (
                        <button
                          key={tag.id}
                          type="button"
                          onClick={() => {
                            setFormData(prev => ({
                              ...prev,
                              selectedTags: isSelected
                                ? prev.selectedTags.filter(id => id !== tag.id)
                                : [...prev.selectedTags, tag.id]
                            }));
                          }}
                          className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium transition-all ${
                            isSelected 
                              ? 'ring-2 ring-offset-2 ring-primary' 
                              : 'opacity-60 hover:opacity-100'
                          }`}
                          style={{
                            backgroundColor: tag.badge_color,
                            color: tag.badge_text_color || '#FFFFFF',
                          }}
                        >
                          {tag.discount_percentage ? `${tag.discount_percentage}% OFF` : tag.name}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
              
              {/* Commission Settings */}
              <div className="space-y-3 p-4 bg-muted/50 rounded-lg border border-border">
                <Label className="text-sm font-medium">Reseller Commission</Label>
                <RadioGroup
                  value={formData.commission_type}
                  onValueChange={(value) => setFormData({ ...formData, commission_type: value as "percentage" | "fixed" })}
                  className="flex gap-4"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="percentage" id="edit-percentage" />
                    <Label htmlFor="edit-percentage" className="font-normal cursor-pointer flex items-center gap-1">
                      <Percent className="h-3.5 w-3.5" /> Percentage
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="fixed" id="edit-fixed" />
                    <Label htmlFor="edit-fixed" className="font-normal cursor-pointer flex items-center gap-1">
                      <IndianRupee className="h-3.5 w-3.5" /> Fixed Amount
                    </Label>
                  </div>
                </RadioGroup>
                <div className="space-y-2">
                  <Label className="text-sm">
                    {formData.commission_type === "percentage" ? "Commission (%)" : "Commission (₹)"}
                  </Label>
                  <Input
                    type="number"
                    value={formData.commission_value}
                    onChange={(e) => setFormData({ ...formData, commission_value: e.target.value })}
                    placeholder={formData.commission_type === "percentage" ? "e.g., 10" : "e.g., 500"}
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setIsEditOpen(false); resetForm(); }}>Cancel</Button>
              <Button
                onClick={() => selectedCourse && updateCourse.mutate({ id: selectedCourse.id, data: formData })}
                disabled={!formData.name || !formData.price || !formData.thumbnail_url}
              >
                Save Changes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
