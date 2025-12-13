import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { 
  Plus, 
  Settings,
  GraduationCap,
  Users,
  Globe,
  Percent,
  IndianRupee,
  Pencil,
  Trash2,
  CheckCircle,
  XCircle
} from "lucide-react";
import { format } from "date-fns";

interface CommissionRule {
  id: string;
  rule_type: string;
  first_sale_value: number;
  recurring_value: number;
  is_global: boolean;
  is_active: boolean;
  course_id: string | null;
  reseller_id: string | null;
  created_at: string;
  course?: { name: string } | null;
  reseller?: { full_name: string; email: string } | null;
}

interface Course {
  id: string;
  name: string;
}

interface Reseller {
  user_id: string;
  full_name: string;
  email: string;
}

export default function CommissionRulesPage() {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedRule, setSelectedRule] = useState<CommissionRule | null>(null);
  const [ruleType, setRuleType] = useState<"global" | "course" | "reseller">("global");
  
  const [formData, setFormData] = useState({
    rule_type: "percentage",
    first_sale_value: "",
    recurring_value: "",
    course_id: "",
    reseller_id: "",
    is_active: true,
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { isAdmin } = useAuth();

  // Fetch all commission rules
  const { data: rules, isLoading } = useQuery({
    queryKey: ["commission-rules"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("commission_rules")
        .select(`
          *,
          course:courses(name),
          reseller:profiles!commission_rules_reseller_id_fkey(full_name, email)
        `)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as unknown as CommissionRule[];
    },
  });

  // Fetch courses for dropdown
  const { data: courses } = useQuery({
    queryKey: ["courses-list"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("courses")
        .select("id, name")
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      return data as Course[];
    },
  });

  // Fetch resellers for dropdown
  const { data: resellers } = useQuery({
    queryKey: ["resellers-dropdown"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("user_id, full_name, email")
        .eq("is_active", true)
        .order("full_name");
      if (error) throw error;
      return data as Reseller[];
    },
  });

  const createRule = useMutation({
    mutationFn: async (data: typeof formData) => {
      const { error } = await supabase.from("commission_rules").insert({
        rule_type: data.rule_type,
        first_sale_value: parseFloat(data.first_sale_value),
        recurring_value: parseFloat(data.recurring_value),
        is_active: data.is_active,
        is_global: ruleType === "global",
        course_id: ruleType === "course" ? data.course_id : null,
        reseller_id: ruleType === "reseller" ? data.reseller_id : null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["commission-rules"] });
      setIsAddOpen(false);
      resetForm();
      toast({ title: "Commission rule created successfully" });
    },
    onError: (error) => {
      toast({ title: "Error creating rule", description: error.message, variant: "destructive" });
    },
  });

  const updateRule = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: typeof formData }) => {
      const { error } = await supabase
        .from("commission_rules")
        .update({
          rule_type: data.rule_type,
          first_sale_value: parseFloat(data.first_sale_value),
          recurring_value: parseFloat(data.recurring_value),
          is_active: data.is_active,
        })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["commission-rules"] });
      setIsEditOpen(false);
      setSelectedRule(null);
      resetForm();
      toast({ title: "Commission rule updated successfully" });
    },
    onError: (error) => {
      toast({ title: "Error updating rule", description: error.message, variant: "destructive" });
    },
  });

  const deleteRule = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("commission_rules").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["commission-rules"] });
      toast({ title: "Commission rule deleted" });
    },
    onError: (error) => {
      toast({ title: "Error deleting rule", description: error.message, variant: "destructive" });
    },
  });

  const toggleRuleStatus = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from("commission_rules")
        .update({ is_active })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["commission-rules"] });
      toast({ title: "Rule status updated" });
    },
  });

  const resetForm = () => {
    setFormData({
      rule_type: "percentage",
      first_sale_value: "",
      recurring_value: "",
      course_id: "",
      reseller_id: "",
      is_active: true,
    });
  };

  const openEditDialog = (rule: CommissionRule) => {
    setSelectedRule(rule);
    setFormData({
      rule_type: rule.rule_type,
      first_sale_value: rule.first_sale_value.toString(),
      recurring_value: rule.recurring_value.toString(),
      course_id: rule.course_id || "",
      reseller_id: rule.reseller_id || "",
      is_active: rule.is_active,
    });
    setIsEditOpen(true);
  };

  // Filter rules by type
  const globalRules = rules?.filter(r => r.is_global && !r.course_id && !r.reseller_id);
  const courseRules = rules?.filter(r => r.course_id);
  const resellerRules = rules?.filter(r => r.reseller_id);

  // Stats
  const stats = {
    total: rules?.length || 0,
    global: globalRules?.length || 0,
    course: courseRules?.length || 0,
    reseller: resellerRules?.length || 0,
    active: rules?.filter(r => r.is_active).length || 0,
  };

  const RulesTable = ({ data }: { data: CommissionRule[] | undefined }) => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Rule Type</TableHead>
          <TableHead>Target</TableHead>
          <TableHead>First Sale</TableHead>
          <TableHead>Recurring</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Created</TableHead>
          {isAdmin && <TableHead className="w-[100px]"></TableHead>}
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={7} className="text-center py-10">
              <div className="flex items-center justify-center">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
              </div>
            </TableCell>
          </TableRow>
        ) : !data?.length ? (
          <TableRow>
            <TableCell colSpan={7} className="text-center py-10 text-muted-foreground">
              No rules found
            </TableCell>
          </TableRow>
        ) : (
          data.map((rule) => (
            <TableRow key={rule.id}>
              <TableCell>
                <Badge variant="outline" className="gap-1">
                  {rule.rule_type === "percentage" ? (
                    <><Percent className="h-3 w-3" /> Percentage</>
                  ) : (
                    <><IndianRupee className="h-3 w-3" /> Fixed</>
                  )}
                </Badge>
              </TableCell>
              <TableCell>
                {rule.is_global && !rule.course_id && !rule.reseller_id && (
                  <div className="flex items-center gap-2">
                    <Globe className="h-4 w-4 text-primary" />
                    <span className="font-medium">Global Default</span>
                  </div>
                )}
                {rule.course_id && (
                  <div className="flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 text-info" />
                    <span>{rule.course?.name || "Unknown Course"}</span>
                  </div>
                )}
                {rule.reseller_id && (
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-success" />
                    <div>
                      <p className="font-medium">{rule.reseller?.full_name || "Unknown"}</p>
                      <p className="text-xs text-muted-foreground">{rule.reseller?.email}</p>
                    </div>
                  </div>
                )}
              </TableCell>
              <TableCell>
                <span className="font-semibold text-success">
                  {rule.rule_type === "percentage" ? `${rule.first_sale_value}%` : `₹${rule.first_sale_value}`}
                </span>
              </TableCell>
              <TableCell>
                <span className="font-medium">
                  {rule.rule_type === "percentage" ? `${rule.recurring_value}%` : `₹${rule.recurring_value}`}
                </span>
              </TableCell>
              <TableCell>
                <Badge variant={rule.is_active ? "default" : "secondary"}>
                  {rule.is_active ? (
                    <><CheckCircle className="h-3 w-3 mr-1" /> Active</>
                  ) : (
                    <><XCircle className="h-3 w-3 mr-1" /> Inactive</>
                  )}
                </Badge>
              </TableCell>
              <TableCell className="text-muted-foreground text-sm">
                {format(new Date(rule.created_at), "MMM d, yyyy")}
              </TableCell>
              {isAdmin && (
                <TableCell>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEditDialog(rule)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => toggleRuleStatus.mutate({ id: rule.id, is_active: !rule.is_active })}
                    >
                      {rule.is_active ? <XCircle className="h-4 w-4 text-warning" /> : <CheckCircle className="h-4 w-4 text-success" />}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteRule.mutate(rule.id)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              )}
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Commission Rules</h1>
            <p className="text-muted-foreground">Manage global, per-course, and per-reseller commission rates</p>
          </div>
          {isAdmin && (
            <Button onClick={() => setIsAddOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Rule
            </Button>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Settings className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.total}</p>
                  <p className="text-sm text-muted-foreground">Total Rules</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                  <Globe className="h-5 w-5 text-blue-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.global}</p>
                  <p className="text-sm text-muted-foreground">Global</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
                  <GraduationCap className="h-5 w-5 text-purple-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.course}</p>
                  <p className="text-sm text-muted-foreground">Per-Course</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                  <Users className="h-5 w-5 text-green-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.reseller}</p>
                  <p className="text-sm text-muted-foreground">Per-Reseller</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-success/10 flex items-center justify-center">
                  <CheckCircle className="h-5 w-5 text-success" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.active}</p>
                  <p className="text-sm text-muted-foreground">Active</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Priority Info */}
        <Card className="border-info/30 bg-info/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Commission Priority Order
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Commission rules are applied in the following priority: <span className="font-semibold text-foreground">Per-Reseller + Per-Course</span> → <span className="font-semibold text-foreground">Per-Course Only</span> → <span className="font-semibold text-foreground">Per-Reseller Only</span> → <span className="font-semibold text-foreground">Global Default</span>
            </p>
          </CardContent>
        </Card>

        {/* Tabs for different rule types */}
        <Tabs defaultValue="all" className="space-y-4">
          <TabsList>
            <TabsTrigger value="all">All Rules ({stats.total})</TabsTrigger>
            <TabsTrigger value="global">Global ({stats.global})</TabsTrigger>
            <TabsTrigger value="course">Per-Course ({stats.course})</TabsTrigger>
            <TabsTrigger value="reseller">Per-Reseller ({stats.reseller})</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="bg-card rounded-xl border border-border overflow-hidden">
            <RulesTable data={rules} />
          </TabsContent>

          <TabsContent value="global" className="bg-card rounded-xl border border-border overflow-hidden">
            <RulesTable data={globalRules} />
          </TabsContent>

          <TabsContent value="course" className="bg-card rounded-xl border border-border overflow-hidden">
            <RulesTable data={courseRules} />
          </TabsContent>

          <TabsContent value="reseller" className="bg-card rounded-xl border border-border overflow-hidden">
            <RulesTable data={resellerRules} />
          </TabsContent>
        </Tabs>

        {/* Add Rule Dialog */}
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Add Commission Rule</DialogTitle>
              <DialogDescription>
                Create a new commission rule for resellers
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Rule Scope</Label>
                <Select value={ruleType} onValueChange={(v) => setRuleType(v as "global" | "course" | "reseller")}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="global">
                      <div className="flex items-center gap-2">
                        <Globe className="h-4 w-4" />
                        Global Default
                      </div>
                    </SelectItem>
                    <SelectItem value="course">
                      <div className="flex items-center gap-2">
                        <GraduationCap className="h-4 w-4" />
                        Per-Course
                      </div>
                    </SelectItem>
                    <SelectItem value="reseller">
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        Per-Reseller
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {ruleType === "course" && (
                <div className="space-y-2">
                  <Label>Select Course</Label>
                  <Select
                    value={formData.course_id}
                    onValueChange={(value) => setFormData({ ...formData, course_id: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a course" />
                    </SelectTrigger>
                    <SelectContent>
                      {courses?.map((course) => (
                        <SelectItem key={course.id} value={course.id}>
                          {course.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {ruleType === "reseller" && (
                <div className="space-y-2">
                  <Label>Select Reseller</Label>
                  <Select
                    value={formData.reseller_id}
                    onValueChange={(value) => setFormData({ ...formData, reseller_id: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a reseller" />
                    </SelectTrigger>
                    <SelectContent>
                      {resellers?.map((reseller) => (
                        <SelectItem key={reseller.user_id} value={reseller.user_id}>
                          {reseller.full_name} ({reseller.email})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-2">
                <Label>Commission Type</Label>
                <Select
                  value={formData.rule_type}
                  onValueChange={(value) => setFormData({ ...formData, rule_type: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percentage">Percentage (%)</SelectItem>
                    <SelectItem value="fixed">Fixed Amount (₹)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>First Sale {formData.rule_type === "percentage" ? "%" : "₹"}</Label>
                  <Input
                    type="number"
                    value={formData.first_sale_value}
                    onChange={(e) => setFormData({ ...formData, first_sale_value: e.target.value })}
                    placeholder={formData.rule_type === "percentage" ? "15" : "500"}
                  />
                  <p className="text-xs text-muted-foreground">Higher rate for first sale</p>
                </div>
                <div className="space-y-2">
                  <Label>Recurring {formData.rule_type === "percentage" ? "%" : "₹"}</Label>
                  <Input
                    type="number"
                    value={formData.recurring_value}
                    onChange={(e) => setFormData({ ...formData, recurring_value: e.target.value })}
                    placeholder={formData.rule_type === "percentage" ? "10" : "300"}
                  />
                  <p className="text-xs text-muted-foreground">Rate for repeat sales</p>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <Label>Active</Label>
                <Switch
                  checked={formData.is_active}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setIsAddOpen(false); resetForm(); }}>
                Cancel
              </Button>
              <Button
                onClick={() => createRule.mutate(formData)}
                disabled={
                  !formData.first_sale_value ||
                  !formData.recurring_value ||
                  (ruleType === "course" && !formData.course_id) ||
                  (ruleType === "reseller" && !formData.reseller_id)
                }
              >
                Create Rule
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Rule Dialog */}
        <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Edit Commission Rule</DialogTitle>
              <DialogDescription>
                Update the commission rule settings
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Commission Type</Label>
                <Select
                  value={formData.rule_type}
                  onValueChange={(value) => setFormData({ ...formData, rule_type: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percentage">Percentage (%)</SelectItem>
                    <SelectItem value="fixed">Fixed Amount (₹)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>First Sale {formData.rule_type === "percentage" ? "%" : "₹"}</Label>
                  <Input
                    type="number"
                    value={formData.first_sale_value}
                    onChange={(e) => setFormData({ ...formData, first_sale_value: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Recurring {formData.rule_type === "percentage" ? "%" : "₹"}</Label>
                  <Input
                    type="number"
                    value={formData.recurring_value}
                    onChange={(e) => setFormData({ ...formData, recurring_value: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between">
                <Label>Active</Label>
                <Switch
                  checked={formData.is_active}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setIsEditOpen(false); setSelectedRule(null); resetForm(); }}>
                Cancel
              </Button>
              <Button
                onClick={() => selectedRule && updateRule.mutate({ id: selectedRule.id, data: formData })}
                disabled={!formData.first_sale_value || !formData.recurring_value}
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
