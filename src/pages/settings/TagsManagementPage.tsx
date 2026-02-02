import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { ProductTagBadge } from "@/components/products/ProductTagBadge";
import { 
  Plus, 
  MoreHorizontal, 
  Pencil, 
  Trash2,
  Tag,
  Loader2
} from "lucide-react";

interface ProductTag {
  id: string;
  name: string;
  badge_color: string;
  badge_text_color: string;
  discount_percentage: number | null;
  is_active: boolean;
  created_at: string;
}

export default function TagsManagementPage() {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedTag, setSelectedTag] = useState<ProductTag | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    badge_color: "#EF4444",
    badge_text_color: "#FFFFFF",
    discount_percentage: "",
    is_active: true,
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: tags, isLoading } = useQuery({
    queryKey: ["product-tags"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_tags")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as ProductTag[];
    },
  });

  const createTag = useMutation({
    mutationFn: async (data: typeof formData) => {
      const { error } = await supabase.from("product_tags").insert({
        name: data.name,
        badge_color: data.badge_color,
        badge_text_color: data.badge_text_color,
        discount_percentage: data.discount_percentage ? parseFloat(data.discount_percentage) : null,
        is_active: data.is_active,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["product-tags"] });
      setIsAddOpen(false);
      resetForm();
      toast({ title: "Tag created successfully" });
    },
    onError: (error) => {
      toast({ title: "Error creating tag", description: error.message, variant: "destructive" });
    },
  });

  const updateTag = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: typeof formData }) => {
      const { error } = await supabase
        .from("product_tags")
        .update({
          name: data.name,
          badge_color: data.badge_color,
          badge_text_color: data.badge_text_color,
          discount_percentage: data.discount_percentage ? parseFloat(data.discount_percentage) : null,
          is_active: data.is_active,
        })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["product-tags"] });
      setIsEditOpen(false);
      setSelectedTag(null);
      resetForm();
      toast({ title: "Tag updated successfully" });
    },
    onError: (error) => {
      toast({ title: "Error updating tag", description: error.message, variant: "destructive" });
    },
  });

  const deleteTag = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("product_tags").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["product-tags"] });
      toast({ title: "Tag deleted successfully" });
    },
    onError: (error) => {
      toast({ title: "Error deleting tag", description: error.message, variant: "destructive" });
    },
  });

  const toggleStatus = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from("product_tags")
        .update({ is_active })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["product-tags"] });
      toast({ title: "Tag status updated" });
    },
  });

  const resetForm = () => {
    setFormData({
      name: "",
      badge_color: "#EF4444",
      badge_text_color: "#FFFFFF",
      discount_percentage: "",
      is_active: true,
    });
  };

  const openEditDialog = (tag: ProductTag) => {
    setSelectedTag(tag);
    setFormData({
      name: tag.name,
      badge_color: tag.badge_color,
      badge_text_color: tag.badge_text_color || "#FFFFFF",
      discount_percentage: tag.discount_percentage?.toString() || "",
      is_active: tag.is_active,
    });
    setIsEditOpen(true);
  };

  const TagForm = ({ isEdit = false }: { isEdit?: boolean }) => (
    <div className="space-y-4 py-4">
      <div className="space-y-2">
        <Label>Tag Name</Label>
        <Input
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="e.g., Hot, Sale, New"
        />
      </div>
      
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Badge Color</Label>
          <div className="flex gap-2">
            <Input
              type="color"
              value={formData.badge_color}
              onChange={(e) => setFormData({ ...formData, badge_color: e.target.value })}
              className="w-12 h-10 p-1 cursor-pointer"
            />
            <Input
              value={formData.badge_color}
              onChange={(e) => setFormData({ ...formData, badge_color: e.target.value })}
              placeholder="#EF4444"
              className="flex-1"
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label>Text Color</Label>
          <div className="flex gap-2">
            <Input
              type="color"
              value={formData.badge_text_color}
              onChange={(e) => setFormData({ ...formData, badge_text_color: e.target.value })}
              className="w-12 h-10 p-1 cursor-pointer"
            />
            <Input
              value={formData.badge_text_color}
              onChange={(e) => setFormData({ ...formData, badge_text_color: e.target.value })}
              placeholder="#FFFFFF"
              className="flex-1"
            />
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Discount Percentage (Optional)</Label>
        <Input
          type="number"
          value={formData.discount_percentage}
          onChange={(e) => setFormData({ ...formData, discount_percentage: e.target.value })}
          placeholder="e.g., 50 for 50% OFF"
        />
        <p className="text-xs text-muted-foreground">
          If set, the badge will display "X% OFF" instead of the tag name
        </p>
      </div>

      <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
        <div>
          <Label>Active</Label>
          <p className="text-xs text-muted-foreground">Only active tags can be assigned to products</p>
        </div>
        <Switch
          checked={formData.is_active}
          onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
        />
      </div>

      <div className="space-y-2">
        <Label>Preview</Label>
        <div className="p-4 bg-muted/50 rounded-lg flex items-center gap-2">
          <ProductTagBadge
            name={formData.name || "Tag Name"}
            badgeColor={formData.badge_color}
            badgeTextColor={formData.badge_text_color}
            discountPercentage={formData.discount_percentage ? parseFloat(formData.discount_percentage) : null}
          />
          <ProductTagBadge
            name={formData.name || "Tag Name"}
            badgeColor={formData.badge_color}
            badgeTextColor={formData.badge_text_color}
            discountPercentage={formData.discount_percentage ? parseFloat(formData.discount_percentage) : null}
            size="md"
          />
        </div>
      </div>
    </div>
  );

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Product Tags</h1>
            <p className="text-muted-foreground">Manage promotional tags and badges for products</p>
          </div>
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Tag
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Tag</DialogTitle>
                <DialogDescription>Create a new promotional tag for products</DialogDescription>
              </DialogHeader>
              <TagForm />
              <DialogFooter>
                <Button variant="outline" onClick={() => { setIsAddOpen(false); resetForm(); }}>
                  Cancel
                </Button>
                <Button 
                  onClick={() => createTag.mutate(formData)} 
                  disabled={!formData.name || createTag.isPending}
                >
                  {createTag.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Create Tag
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {/* Table */}
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tag</TableHead>
                <TableHead>Preview</TableHead>
                <TableHead>Discount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-10">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                  </TableCell>
                </TableRow>
              ) : tags?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                    <Tag className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>No tags created yet</p>
                  </TableCell>
                </TableRow>
              ) : (
                tags?.map((tag) => (
                  <TableRow key={tag.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div 
                          className="w-6 h-6 rounded-full border border-border"
                          style={{ backgroundColor: tag.badge_color }}
                        />
                        <span className="font-medium">{tag.name}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <ProductTagBadge
                        name={tag.name}
                        badgeColor={tag.badge_color}
                        badgeTextColor={tag.badge_text_color}
                        discountPercentage={tag.discount_percentage}
                      />
                    </TableCell>
                    <TableCell>
                      {tag.discount_percentage ? (
                        <span>{tag.discount_percentage}%</span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={tag.is_active}
                        onCheckedChange={(checked) => toggleStatus.mutate({ id: tag.id, is_active: checked })}
                      />
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openEditDialog(tag)}>
                            <Pencil className="h-4 w-4 mr-2" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => deleteTag.mutate(tag.id)}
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

        {/* Edit Dialog */}
        <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Tag</DialogTitle>
              <DialogDescription>Update tag details</DialogDescription>
            </DialogHeader>
            <TagForm isEdit />
            <DialogFooter>
              <Button variant="outline" onClick={() => { setIsEditOpen(false); resetForm(); }}>
                Cancel
              </Button>
              <Button
                onClick={() => selectedTag && updateTag.mutate({ id: selectedTag.id, data: formData })}
                disabled={!formData.name || updateTag.isPending}
              >
                {updateTag.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Save Changes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
