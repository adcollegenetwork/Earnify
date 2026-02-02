import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { 
  Search, 
  Wallet,
  IndianRupee,
  Percent,
  MoreHorizontal,
  CheckCircle,
  Clock,
  Ban,
  DollarSign,
  AlertCircle,
  Settings,
  Download
} from "lucide-react";
import { format, differenceInDays } from "date-fns";
import { useIsMobile } from "@/hooks/use-mobile";
import { CommissionCard } from "@/components/mobile/CommissionCard";
import { TableSkeleton, CardSkeleton } from "@/components/ui/data-skeleton";
import { EmptyState } from "@/components/ui/empty-state";

interface Commission {
  id: string;
  order_id: string;
  reseller_id: string;
  gross_amount: number;
  commission_type: string;
  commission_rate: number;
  commission_amount: number;
  status: string;
  hold_until: string | null;
  approved_at: string | null;
  paid_at: string | null;
  adjustment_reason: string | null;
  created_at: string;
  order: { order_number: string; customer_name: string } | null;
  reseller: { full_name: string; email: string } | null;
}

const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline"; icon: React.ElementType; color: string }> = {
  pending: { label: "Pending", variant: "secondary", icon: Clock, color: "text-warning" },
  approved: { label: "Approved", variant: "default", icon: CheckCircle, color: "text-success" },
  paid: { label: "Paid", variant: "outline", icon: DollarSign, color: "text-primary" },
  adjusted: { label: "Adjusted", variant: "outline", icon: AlertCircle, color: "text-info" },
  cancelled: { label: "Cancelled", variant: "destructive", icon: Ban, color: "text-destructive" },
};

export default function CommissionsList() {
  const isMobile = useIsMobile();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isActionOpen, setIsActionOpen] = useState(false);
  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const [selectedCommission, setSelectedCommission] = useState<Commission | null>(null);
  const [actionType, setActionType] = useState<"approve" | "cancel" | "adjust">("approve");
  const [adjustmentReason, setAdjustmentReason] = useState("");
  const [newAmount, setNewAmount] = useState("");
  
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { isAdmin, isFinance, user } = useAuth();
  const canManage = isAdmin || isFinance;

  // Commission Rules Form
  const [ruleForm, setRuleForm] = useState({
    rule_type: "percentage",
    first_sale_value: "",
    recurring_value: "",
    is_global: true,
  });

  const { data: commissions, isLoading } = useQuery({
    queryKey: ["commissions", statusFilter],
    queryFn: async () => {
      // First fetch commissions with orders
      let query = supabase
        .from("commissions")
        .select(`
          *,
          order:orders(order_number, customer_name)
        `)
        .order("created_at", { ascending: false });

      if (statusFilter !== "all") {
        query = query.eq("status", statusFilter);
      }

      const { data, error } = await query;
      if (error) throw error;
      
      // Fetch reseller profiles separately
      const resellerIds = [...new Set(data?.map(c => c.reseller_id) || [])];
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, full_name, email")
        .in("user_id", resellerIds);
      
      const profileMap = new Map(profiles?.map(p => [p.user_id, p]) || []);
      
      return (data || []).map(c => ({
        ...c,
        reseller: profileMap.get(c.reseller_id) || null
      })) as unknown as Commission[];
    },
  });

  const { data: globalRule } = useQuery({
    queryKey: ["global-commission-rule"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("commission_rules")
        .select("*")
        .eq("is_global", true)
        .eq("is_active", true)
        .is("course_id", null)
        .is("reseller_id", null)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const approveCommission = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("commissions")
        .update({ 
          status: "approved", 
          approved_at: new Date().toISOString(),
          approved_by: user?.id 
        })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["commissions"] });
      setIsActionOpen(false);
      toast({ title: "Commission approved successfully" });
    },
  });

  const cancelCommission = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const { error } = await supabase
        .from("commissions")
        .update({ status: "cancelled", adjustment_reason: reason })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["commissions"] });
      setIsActionOpen(false);
      toast({ title: "Commission cancelled" });
    },
  });

  const adjustCommission = useMutation({
    mutationFn: async ({ id, amount, reason }: { id: string; amount: number; reason: string }) => {
      const { error } = await supabase
        .from("commissions")
        .update({ 
          status: "adjusted", 
          commission_amount: amount,
          adjustment_reason: reason 
        })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["commissions"] });
      setIsActionOpen(false);
      setNewAmount("");
      setAdjustmentReason("");
      toast({ title: "Commission adjusted successfully" });
    },
  });

  const saveGlobalRule = useMutation({
    mutationFn: async (data: typeof ruleForm) => {
      // Delete existing global rule
      await supabase
        .from("commission_rules")
        .delete()
        .eq("is_global", true)
        .is("course_id", null)
        .is("reseller_id", null);

      // Insert new rule
      const { error } = await supabase.from("commission_rules").insert({
        rule_type: data.rule_type,
        first_sale_value: parseFloat(data.first_sale_value),
        recurring_value: parseFloat(data.recurring_value),
        is_global: true,
        is_active: true,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["global-commission-rule"] });
      setIsRulesOpen(false);
      toast({ title: "Global commission rule saved" });
    },
    onError: (error) => {
      toast({ title: "Error saving rule", description: error.message, variant: "destructive" });
    },
  });

  const openAction = (commission: Commission, type: "approve" | "cancel" | "adjust") => {
    setSelectedCommission(commission);
    setActionType(type);
    setNewAmount(commission.commission_amount.toString());
    setIsActionOpen(true);
  };

  const openRulesDialog = () => {
    if (globalRule) {
      setRuleForm({
        rule_type: globalRule.rule_type,
        first_sale_value: globalRule.first_sale_value.toString(),
        recurring_value: globalRule.recurring_value.toString(),
        is_global: true,
      });
    }
    setIsRulesOpen(true);
  };

  const filteredCommissions = commissions?.filter((c) =>
    c.order?.order_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.reseller?.full_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleExportCSV = () => {
    if (!filteredCommissions?.length) {
      toast({ title: "No data to export", variant: "destructive" });
      return;
    }
    const headers = ["Order Number", "Customer", "Reseller", "Email", "Sale Amount", "Commission Rate", "Commission Type", "Commission Amount", "Status", "Date"];
    const rows = filteredCommissions.map(c => [
      c.order?.order_number || "",
      c.order?.customer_name || "",
      c.reseller?.full_name || "",
      c.reseller?.email || "",
      c.gross_amount.toString(),
      c.commission_rate.toString(),
      c.commission_type,
      c.commission_amount.toString(),
      c.status,
      format(new Date(c.created_at), "yyyy-MM-dd"),
    ]);
    
    const csv = [headers.join(","), ...rows.map(row => row.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `commissions-${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Commissions exported to CSV" });
  };

  // Calculate stats
  const stats = {
    total: commissions?.reduce((sum, c) => sum + Number(c.commission_amount), 0) || 0,
    pending: commissions?.filter(c => c.status === "pending").reduce((sum, c) => sum + Number(c.commission_amount), 0) || 0,
    approved: commissions?.filter(c => c.status === "approved").reduce((sum, c) => sum + Number(c.commission_amount), 0) || 0,
    paid: commissions?.filter(c => c.status === "paid").reduce((sum, c) => sum + Number(c.commission_amount), 0) || 0,
  };

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Commissions</h1>
            <p className="text-muted-foreground">Track and manage reseller commissions</p>
          </div>
          {canManage && (
            <Button onClick={openRulesDialog} variant="outline">
              <Settings className="h-4 w-4 mr-2" />
              Commission Rules
            </Button>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="kpi-card">
            <p className="text-sm text-muted-foreground">Total Commissions</p>
            <p className="text-2xl font-bold flex items-center">
              <IndianRupee className="h-5 w-5" />
              {stats.total.toLocaleString()}
            </p>
          </div>
          <div className="kpi-card">
            <p className="text-sm text-muted-foreground">Pending</p>
            <p className="text-2xl font-bold text-warning flex items-center">
              <IndianRupee className="h-5 w-5" />
              {stats.pending.toLocaleString()}
            </p>
          </div>
          <div className="kpi-card">
            <p className="text-sm text-muted-foreground">Approved</p>
            <p className="text-2xl font-bold text-success flex items-center">
              <IndianRupee className="h-5 w-5" />
              {stats.approved.toLocaleString()}
            </p>
          </div>
          <div className="kpi-card">
            <p className="text-sm text-muted-foreground">Paid Out</p>
            <p className="text-2xl font-bold text-primary flex items-center">
              <IndianRupee className="h-5 w-5" />
              {stats.paid.toLocaleString()}
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search commissions..."
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="adjusted">Adjusted</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={handleExportCSV}>
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>

        {/* Mobile Cards / Desktop Table */}
        {isLoading ? (
          isMobile ? (
            <CardSkeleton count={4} />
          ) : (
            <div className="bg-card rounded-xl border border-border overflow-hidden">
              <TableSkeleton rows={6} columns={7} />
            </div>
          )
        ) : filteredCommissions?.length === 0 ? (
          <div className="bg-card rounded-xl border border-border">
            <EmptyState
              type="wallet"
              title={searchQuery ? "No commissions found" : "No commissions yet"}
              description={searchQuery ? "Try adjusting your search or filters" : "Commissions will appear here when sales are made."}
            />
          </div>
        ) : isMobile ? (
          // Mobile: Card View
          <div className="space-y-3">
            {filteredCommissions?.map((commission) => (
              <Card key={commission.id} className="overflow-hidden">
                <CardContent className="p-4">
                  <CommissionCard 
                    commission={commission}
                    showReseller={canManage}
                  />
                  {/* Actions for admins */}
                  {canManage && commission.status === "pending" && (
                    <div className="flex justify-end gap-2 pt-3 border-t border-border mt-3">
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => openAction(commission, "approve")}
                      >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Approve
                      </Button>
                      <Button 
                        size="sm" 
                        variant="ghost"
                        onClick={() => openAction(commission, "adjust")}
                      >
                        Adjust
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          // Desktop: Table View
          <div className="bg-card rounded-xl border border-border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Reseller</TableHead>
                  <TableHead>Sale Amount</TableHead>
                  <TableHead>Commission</TableHead>
                  <TableHead>Rate</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Hold Period</TableHead>
                  <TableHead>Date</TableHead>
                  {canManage && <TableHead className="w-[50px]"></TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCommissions?.map((commission) => {
                  const config = statusConfig[commission.status] || statusConfig.pending;
                  const StatusIcon = config.icon;
                  const daysRemaining = commission.hold_until 
                    ? differenceInDays(new Date(commission.hold_until), new Date())
                    : 0;

                  return (
                    <TableRow key={commission.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                            <Wallet className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium font-mono">{commission.order?.order_number || "—"}</p>
                            <p className="text-sm text-muted-foreground">{commission.order?.customer_name}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{commission.reseller?.full_name}</p>
                          <p className="text-sm text-muted-foreground">{commission.reseller?.email}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="flex items-center">
                          <IndianRupee className="h-3 w-3" />
                          {Number(commission.gross_amount).toLocaleString()}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="font-semibold flex items-center text-success">
                          <IndianRupee className="h-3 w-3" />
                          {Number(commission.commission_amount).toLocaleString()}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="gap-1">
                          {commission.commission_type === "percentage" ? (
                            <><Percent className="h-3 w-3" />{commission.commission_rate}%</>
                          ) : (
                            <>₹{commission.commission_rate}</>
                          )}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={config.variant} className={`gap-1 ${config.color}`}>
                          <StatusIcon className="h-3 w-3" />
                          {config.label}
                        </Badge>
                        {commission.adjustment_reason && (
                          <p className="text-xs text-muted-foreground mt-1">{commission.adjustment_reason}</p>
                        )}
                      </TableCell>
                      <TableCell>
                        {commission.status === "pending" && daysRemaining > 0 ? (
                          <span className="text-warning text-sm">{daysRemaining} days left</span>
                        ) : commission.status === "pending" ? (
                          <span className="text-success text-sm">Ready to approve</span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {format(new Date(commission.created_at), "MMM d, yyyy")}
                      </TableCell>
                      {canManage && (
                        <TableCell>
                          {commission.status === "pending" && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => openAction(commission, "approve")}>
                                  <CheckCircle className="h-4 w-4 mr-2 text-success" />
                                  Approve
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => openAction(commission, "adjust")}>
                                  <AlertCircle className="h-4 w-4 mr-2 text-info" />
                                  Adjust Amount
                                </DropdownMenuItem>
                                <DropdownMenuItem 
                                  onClick={() => openAction(commission, "cancel")}
                                  className="text-destructive"
                                >
                                  <Ban className="h-4 w-4 mr-2" />
                                  Cancel
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Action Dialog */}
        <Dialog open={isActionOpen} onOpenChange={setIsActionOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {actionType === "approve" && "Approve Commission"}
                {actionType === "cancel" && "Cancel Commission"}
                {actionType === "adjust" && "Adjust Commission"}
              </DialogTitle>
              <DialogDescription>
                {selectedCommission?.order?.order_number} - ₹{Number(selectedCommission?.commission_amount).toLocaleString()}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              {actionType === "approve" && (
                <p>Are you sure you want to approve this commission? It will become available for payout.</p>
              )}
              {actionType === "adjust" && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>New Amount (₹)</Label>
                    <Input
                      type="number"
                      value={newAmount}
                      onChange={(e) => setNewAmount(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Reason for Adjustment *</Label>
                    <Textarea
                      value={adjustmentReason}
                      onChange={(e) => setAdjustmentReason(e.target.value)}
                      placeholder="Explain why the commission is being adjusted..."
                    />
                  </div>
                </div>
              )}
              {actionType === "cancel" && (
                <div className="space-y-2">
                  <Label>Reason for Cancellation *</Label>
                  <Textarea
                    value={adjustmentReason}
                    onChange={(e) => setAdjustmentReason(e.target.value)}
                    placeholder="Explain why the commission is being cancelled..."
                  />
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsActionOpen(false)}>Cancel</Button>
              {actionType === "approve" && (
                <Button onClick={() => selectedCommission && approveCommission.mutate(selectedCommission.id)}>
                  Approve Commission
                </Button>
              )}
              {actionType === "adjust" && (
                <Button 
                  onClick={() => selectedCommission && adjustCommission.mutate({
                    id: selectedCommission.id,
                    amount: parseFloat(newAmount),
                    reason: adjustmentReason,
                  })}
                  disabled={!adjustmentReason || !newAmount}
                >
                  Save Adjustment
                </Button>
              )}
              {actionType === "cancel" && (
                <Button 
                  variant="destructive"
                  onClick={() => selectedCommission && cancelCommission.mutate({
                    id: selectedCommission.id,
                    reason: adjustmentReason,
                  })}
                  disabled={!adjustmentReason}
                >
                  Cancel Commission
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Commission Rules Dialog */}
        <Dialog open={isRulesOpen} onOpenChange={setIsRulesOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Global Commission Rules</DialogTitle>
              <DialogDescription>
                Set the default commission rates for all resellers
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Commission Type</Label>
                <Select
                  value={ruleForm.rule_type}
                  onValueChange={(value) => setRuleForm({ ...ruleForm, rule_type: value })}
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
                  <Label>First Sale {ruleForm.rule_type === "percentage" ? "%" : "₹"}</Label>
                  <Input
                    type="number"
                    value={ruleForm.first_sale_value}
                    onChange={(e) => setRuleForm({ ...ruleForm, first_sale_value: e.target.value })}
                    placeholder={ruleForm.rule_type === "percentage" ? "15" : "500"}
                  />
                  <p className="text-xs text-muted-foreground">Commission for first sale of a course</p>
                </div>
                <div className="space-y-2">
                  <Label>Recurring {ruleForm.rule_type === "percentage" ? "%" : "₹"}</Label>
                  <Input
                    type="number"
                    value={ruleForm.recurring_value}
                    onChange={(e) => setRuleForm({ ...ruleForm, recurring_value: e.target.value })}
                    placeholder={ruleForm.rule_type === "percentage" ? "10" : "300"}
                  />
                  <p className="text-xs text-muted-foreground">Commission for repeat sales</p>
                </div>
              </div>
              {globalRule && (
                <div className="p-3 bg-muted rounded-lg">
                  <p className="text-sm text-muted-foreground">
                    Current: {globalRule.rule_type === "percentage" ? `${globalRule.first_sale_value}% first / ${globalRule.recurring_value}% recurring` : `₹${globalRule.first_sale_value} first / ₹${globalRule.recurring_value} recurring`}
                  </p>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsRulesOpen(false)}>Cancel</Button>
              <Button 
                onClick={() => saveGlobalRule.mutate(ruleForm)}
                disabled={!ruleForm.first_sale_value || !ruleForm.recurring_value}
              >
                Save Rules
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
