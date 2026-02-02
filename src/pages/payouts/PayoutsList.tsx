import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Search,
  MoreHorizontal,
  CheckCircle2,
  XCircle,
  Clock,
  IndianRupee,
  Wallet,
  TrendingUp,
  Download,
} from "lucide-react";
import { exportToCSV, formatCurrencyForExport, formatDateForExport } from "@/lib/exportUtils";
import { format } from "date-fns";
import { toast } from "sonner";
import { useNotifications } from "@/hooks/useNotifications";
import { useIsMobile } from "@/hooks/use-mobile";
import { PayoutCard } from "@/components/mobile/PayoutCard";
import { TableSkeleton, CardSkeleton } from "@/components/ui/data-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ResellerPayoutView } from "@/components/payouts/ResellerPayoutView";

const statusStyles: Record<string, string> = {
  pending: "bg-warning/10 text-warning border-warning/20",
  approved: "bg-info/10 text-info border-info/20",
  completed: "bg-success/10 text-success border-success/20",
  rejected: "bg-destructive/10 text-destructive border-destructive/20",
};

const statusIcons: Record<string, React.ReactNode> = {
  pending: <Clock className="h-3 w-3" />,
  approved: <CheckCircle2 className="h-3 w-3" />,
  completed: <CheckCircle2 className="h-3 w-3" />,
  rejected: <XCircle className="h-3 w-3" />,
};

export default function PayoutsList() {
  const { isReseller, isAdmin } = useAuth();
  const queryClient = useQueryClient();
  const { notifyPayoutApproved, notifyPayoutRejected } = useNotifications();
  const isMobile = useIsMobile();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [processDialogOpen, setProcessDialogOpen] = useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [selectedPayout, setSelectedPayout] = useState<any>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [transactionRef, setTransactionRef] = useState("");

  const { data: payouts = [], isLoading } = useQuery({
    queryKey: ["payouts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payout_requests")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      
      // Fetch reseller profiles separately
      const resellerIds = [...new Set(data.map(p => p.reseller_id))];
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, full_name, email")
        .in("user_id", resellerIds);
      
      const profileMap = new Map(profiles?.map(p => [p.user_id, p]) || []);
      
      return data.map(p => ({
        ...p,
        reseller: profileMap.get(p.reseller_id) || null
      }));
    },
    enabled: !isReseller, // Only fetch for admin
  });

  const approveMutation = useMutation({
    mutationFn: async ({ id, transactionRef }: { id: string; transactionRef: string }) => {
      const { error } = await supabase
        .from("payout_requests")
        .update({ 
          status: "approved",
          transaction_reference: transactionRef 
        })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: async (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["payouts"] });
      toast.success("Payout approved successfully");
      setProcessDialogOpen(false);
      
      // Send email notification
      if (selectedPayout?.reseller) {
        await notifyPayoutApproved(
          selectedPayout.reseller.email,
          selectedPayout.reseller.full_name,
          selectedPayout.amount,
          selectedPayout.payment_method
        );
      }
      
      setTransactionRef("");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to approve payout");
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const { error } = await supabase
        .from("payout_requests")
        .update({ 
          status: "rejected",
          rejection_reason: reason 
        })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ["payouts"] });
      toast.success("Payout rejected");
      setRejectDialogOpen(false);
      
      // Send email notification
      if (selectedPayout?.reseller) {
        await notifyPayoutRejected(
          selectedPayout.reseller.email,
          selectedPayout.reseller.full_name,
          selectedPayout.amount,
          rejectionReason
        );
      }
      
      setRejectionReason("");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to reject payout");
    },
  });

  // If reseller, show the reseller-specific view
  if (isReseller) {
    return (
      <AppLayout
        title="My Payouts"
        description="Request and track your payout requests"
      >
        <ResellerPayoutView />
      </AppLayout>
    );
  }


  const filteredPayouts = payouts.filter((payout) => {
    const matchesSearch = 
      payout.bank_account_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      payout.transaction_reference?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || payout.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const stats = {
    pending: payouts.filter((p) => p.status === "pending").reduce((sum, p) => sum + Number(p.amount), 0),
    approved: payouts.filter((p) => p.status === "approved").reduce((sum, p) => sum + Number(p.amount), 0),
    completed: payouts.filter((p) => p.status === "completed").reduce((sum, p) => sum + Number(p.amount), 0),
    total: payouts.reduce((sum, p) => sum + Number(p.amount), 0),
  };

  const handleExportCSV = () => {
    if (!filteredPayouts.length) {
      toast.error("No data to export");
      return;
    }
    const headers = ["Reseller", "Email", "Amount", "Payment Method", "Account Details", "Status", "Transaction Reference", "Rejection Reason", "Date", "Processed At"];
    const rows = filteredPayouts.map(p => [
      p.reseller?.full_name || "",
      p.reseller?.email || "",
      formatCurrencyForExport(Number(p.amount)),
      p.payment_method,
      p.payment_method === "upi" ? p.upi_id : `${p.bank_account_name} - ${p.bank_account_number}`,
      p.status,
      p.transaction_reference || "",
      p.rejection_reason || "",
      formatDateForExport(p.created_at),
      p.processed_at ? formatDateForExport(p.processed_at) : "",
    ]);
    
    exportToCSV(headers, rows, "payouts");
    toast.success("Payouts exported to CSV");
  };

  const handleApprove = (payout: any) => {
    setSelectedPayout(payout);
    setProcessDialogOpen(true);
  };

  const handleReject = (payout: any) => {
    setSelectedPayout(payout);
    setRejectDialogOpen(true);
  };

  return (
    <AppLayout
      title="Payout Management"
      description="Process and manage reseller payout requests"
    >
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Payouts</CardTitle>
              <Clock className="h-4 w-4 text-warning" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold flex items-center">
                <IndianRupee className="h-5 w-5" />
                {stats.pending.toLocaleString()}
              </div>
              <p className="text-xs text-muted-foreground">
                {payouts.filter((p) => p.status === "pending").length} requests
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Approved</CardTitle>
              <CheckCircle2 className="h-4 w-4 text-info" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold flex items-center">
                <IndianRupee className="h-5 w-5" />
                {stats.approved.toLocaleString()}
              </div>
              <p className="text-xs text-muted-foreground">
                {payouts.filter((p) => p.status === "approved").length} requests
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Completed</CardTitle>
              <Wallet className="h-4 w-4 text-success" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold flex items-center">
                <IndianRupee className="h-5 w-5" />
                {stats.completed.toLocaleString()}
              </div>
              <p className="text-xs text-muted-foreground">
                {payouts.filter((p) => p.status === "completed").length} requests
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Requested</CardTitle>
              <TrendingUp className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold flex items-center">
                <IndianRupee className="h-5 w-5" />
                {stats.total.toLocaleString()}
              </div>
              <p className="text-xs text-muted-foreground">
                {payouts.length} total requests
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by account name or reference..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={handleExportCSV}>
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>

        {/* Payouts - Mobile Cards / Desktop Table */}
        {isLoading ? (
          isMobile ? (
            <CardSkeleton count={4} />
          ) : (
            <Card>
              <CardContent className="p-0">
                <TableSkeleton rows={6} columns={6} />
              </CardContent>
            </Card>
          )
        ) : filteredPayouts.length === 0 ? (
          <Card>
            <CardContent className="p-0">
              <EmptyState
                type="wallet"
                title={searchQuery ? "No payouts found" : "No payout requests yet"}
                description={searchQuery ? "Try adjusting your search or filters" : "Payout requests will appear here when resellers request withdrawals."}
              />
            </CardContent>
          </Card>
        ) : isMobile ? (
          // Mobile: Card View
          <div className="space-y-3">
            {filteredPayouts.map((payout) => (
              <Card key={payout.id} className="overflow-hidden">
                <CardContent className="p-4">
                  <PayoutCard 
                    payout={payout}
                    onApprove={handleApprove}
                    onReject={handleReject}
                    showReseller={true}
                  />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          // Desktop: Table View
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Payment Method</TableHead>
                    <TableHead>Account Details</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPayouts.map((payout) => (
                    <TableRow key={payout.id}>
                      <TableCell>
                        {format(new Date(payout.created_at), "dd MMM yyyy")}
                      </TableCell>
                      <TableCell className="font-medium">
                        <div className="flex items-center">
                          <IndianRupee className="h-3 w-3" />
                          {Number(payout.amount).toLocaleString()}
                        </div>
                      </TableCell>
                      <TableCell className="capitalize">
                        {payout.payment_method?.replace("_", " ")}
                      </TableCell>
                      <TableCell>
                        {payout.payment_method === "upi" ? (
                          <span>{payout.upi_id}</span>
                        ) : (
                          <div className="text-sm">
                            <div>{payout.bank_account_name}</div>
                            <div className="text-muted-foreground">
                              {payout.bank_account_number}
                            </div>
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={`${statusStyles[payout.status]} flex items-center gap-1 w-fit`}
                        >
                          {statusIcons[payout.status]}
                          <span className="capitalize">{payout.status}</span>
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {payout.transaction_reference || "-"}
                      </TableCell>
                      <TableCell className="text-right">
                        {payout.status === "pending" && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => handleApprove(payout)}>
                                <CheckCircle2 className="h-4 w-4 mr-2 text-success" />
                                Approve
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleReject(payout)}>
                                <XCircle className="h-4 w-4 mr-2 text-destructive" />
                                Reject
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Approve Dialog */}
      <Dialog open={processDialogOpen} onOpenChange={setProcessDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve Payout</DialogTitle>
            <DialogDescription>
              Approve this payout request of ₹{selectedPayout?.amount?.toLocaleString()}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Transaction Reference</Label>
              <Input
                placeholder="Enter bank transaction reference"
                value={transactionRef}
                onChange={(e) => setTransactionRef(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setProcessDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={() => approveMutation.mutate({ 
                id: selectedPayout?.id, 
                transactionRef 
              })}
              disabled={approveMutation.isPending}
            >
              {approveMutation.isPending ? "Processing..." : "Approve Payout"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Payout</DialogTitle>
            <DialogDescription>
              Please provide a reason for rejecting this payout request.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Rejection Reason</Label>
              <Textarea
                placeholder="Enter reason for rejection..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              variant="destructive"
              onClick={() => rejectMutation.mutate({ 
                id: selectedPayout?.id, 
                reason: rejectionReason 
              })}
              disabled={rejectMutation.isPending || !rejectionReason}
            >
              {rejectMutation.isPending ? "Rejecting..." : "Reject Payout"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
