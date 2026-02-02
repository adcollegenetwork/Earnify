import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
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
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { 
  Search, 
  ShoppingCart,
  IndianRupee,
  Calendar,
  User,
  Mail,
  Phone,
  CreditCard,
  CheckCircle,
  XCircle,
  Clock,
  RefreshCcw,
  Eye,
  Check,
  X,
  Download
} from "lucide-react";
import { exportToCSV, formatCurrencyForExport, formatDateForExport } from "@/lib/exportUtils";
import { format } from "date-fns";
import { toast } from "sonner";
import { useIsMobile } from "@/hooks/use-mobile";
import { OrderCard } from "@/components/mobile/OrderCard";
import { TableSkeleton, CardSkeleton } from "@/components/ui/data-skeleton";
import { EmptyState } from "@/components/ui/empty-state";

interface Order {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  amount: number;
  discount_amount: number;
  final_amount: number;
  payment_status: string;
  payment_method: string | null;
  payment_reference: string | null;
  order_status: string;
  is_first_sale: boolean;
  created_at: string;
  reseller_id: string | null;
  course: { name: string } | null;
  reseller_name?: string | null;
}

const paymentStatusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline"; icon: React.ElementType }> = {
  pending: { label: "Pending", variant: "secondary", icon: Clock },
  completed: { label: "Completed", variant: "default", icon: CheckCircle },
  failed: { label: "Failed", variant: "destructive", icon: XCircle },
  refunded: { label: "Refunded", variant: "outline", icon: RefreshCcw },
};

const orderStatusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  pending: { label: "Pending", variant: "secondary" },
  confirmed: { label: "Confirmed", variant: "default" },
  cancelled: { label: "Cancelled", variant: "destructive" },
  refunded: { label: "Refunded", variant: "outline" },
};

export default function OrdersList() {
  const isMobile = useIsMobile();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{ type: "confirm" | "cancel"; order: Order } | null>(null);
  
  const queryClient = useQueryClient();

  const { data: orders, isLoading } = useQuery({
    queryKey: ["orders", statusFilter, paymentFilter],
    queryFn: async () => {
      let query = supabase
        .from("orders")
        .select(`
          *,
          course:courses(name)
        `)
        .order("created_at", { ascending: false });

      if (statusFilter !== "all") {
        query = query.eq("order_status", statusFilter);
      }
      if (paymentFilter !== "all") {
        query = query.eq("payment_status", paymentFilter);
      }

      const { data, error } = await query;
      if (error) throw error;
      
      const ordersData = data as unknown as Order[];
      
      // Fetch reseller names separately since there's no FK relationship
      const resellerIds = [...new Set(ordersData.filter(o => o.reseller_id).map(o => o.reseller_id))] as string[];
      
      if (resellerIds.length > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id, full_name")
          .in("user_id", resellerIds);
        
        const profileMap = new Map(profiles?.map(p => [p.user_id, p.full_name]) || []);
        
        return ordersData.map(order => ({
          ...order,
          reseller_name: order.reseller_id ? profileMap.get(order.reseller_id) || null : null
        }));
      }
      
      return ordersData;
    },
  });

  const filteredOrders = orders?.filter((order) =>
    order.order_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
    order.customer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    order.customer_email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleExportCSV = () => {
    if (!filteredOrders?.length) {
      toast.error("No data to export");
      return;
    }
    const headers = ["Order Number", "Customer Name", "Customer Email", "Customer Phone", "Course", "Reseller", "Amount", "Discount", "Final Amount", "Payment Status", "Order Status", "First Sale", "Date"];
    const rows = filteredOrders.map(o => [
      o.order_number,
      o.customer_name,
      o.customer_email,
      o.customer_phone || "",
      o.course?.name || "",
      o.reseller_name || "Direct",
      formatCurrencyForExport(Number(o.amount)),
      formatCurrencyForExport(Number(o.discount_amount || 0)),
      formatCurrencyForExport(Number(o.final_amount)),
      o.payment_status,
      o.order_status,
      o.is_first_sale ? "Yes" : "No",
      formatDateForExport(o.created_at),
    ]);
    
    exportToCSV(headers, rows, "orders");
    toast.success("Orders exported to CSV");
  };

  const updateOrderMutation = useMutation({
    mutationFn: async ({ orderId, orderStatus, paymentStatus }: { orderId: string; orderStatus: string; paymentStatus?: string }) => {
      const updateData: { order_status: string; payment_status?: string } = { order_status: orderStatus };
      if (paymentStatus) updateData.payment_status = paymentStatus;
      
      const { error } = await supabase
        .from("orders")
        .update(updateData)
        .eq("id", orderId);
      
      if (error) throw error;

      // When order is confirmed, also approve the related commission
      if (orderStatus === "confirmed") {
        const { error: commissionError } = await supabase
          .from("commissions")
          .update({ 
            status: "approved", 
            approved_at: new Date().toISOString() 
          })
          .eq("order_id", orderId);
        
        if (commissionError) {
          console.error("Failed to approve commission:", commissionError);
        }
      }
      
      // When order is cancelled, also cancel the related commission
      if (orderStatus === "cancelled") {
        const { error: commissionError } = await supabase
          .from("commissions")
          .update({ 
            status: "cancelled", 
            adjustment_reason: "Order cancelled" 
          })
          .eq("order_id", orderId);
        
        if (commissionError) {
          console.error("Failed to cancel commission:", commissionError);
        }
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["commissions"] });
      toast.success(
        variables.orderStatus === "confirmed" 
          ? "Order confirmed and commission approved" 
          : "Order cancelled successfully"
      );
      setIsDetailOpen(false);
      setSelectedOrder(null);
    },
    onError: (error) => {
      toast.error("Failed to update order: " + error.message);
    },
  });

  const openDetail = (order: Order) => {
    setSelectedOrder(order);
    setIsDetailOpen(true);
  };

  const handleConfirmOrder = (order: Order) => {
    setConfirmAction({ type: "confirm", order });
  };

  const handleCancelOrder = (order: Order) => {
    setConfirmAction({ type: "cancel", order });
  };

  const executeAction = () => {
    if (!confirmAction) return;
    
    const { type, order } = confirmAction;
    updateOrderMutation.mutate({
      orderId: order.id,
      orderStatus: type === "confirm" ? "confirmed" : "cancelled",
      paymentStatus: type === "confirm" ? "completed" : undefined,
    });
    setConfirmAction(null);
  };

  // Calculate stats
  const stats = {
    total: orders?.length || 0,
    confirmed: orders?.filter(o => o.order_status === "confirmed").length || 0,
    pending: orders?.filter(o => o.order_status === "pending").length || 0,
    revenue: orders?.filter(o => o.payment_status === "completed").reduce((sum, o) => sum + Number(o.final_amount), 0) || 0,
  };

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-foreground">Orders</h1>
          <p className="text-muted-foreground">Track and manage all sales orders</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="kpi-card">
            <p className="text-sm text-muted-foreground">Total Orders</p>
            <p className="text-2xl font-bold">{stats.total}</p>
          </div>
          <div className="kpi-card">
            <p className="text-sm text-muted-foreground">Confirmed</p>
            <p className="text-2xl font-bold text-success">{stats.confirmed}</p>
          </div>
          <div className="kpi-card">
            <p className="text-sm text-muted-foreground">Pending</p>
            <p className="text-2xl font-bold text-warning">{stats.pending}</p>
          </div>
          <div className="kpi-card">
            <p className="text-sm text-muted-foreground">Total Revenue</p>
            <p className="text-2xl font-bold flex items-center">
              <IndianRupee className="h-5 w-5" />
              {stats.revenue.toLocaleString()}
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search orders..."
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Order Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="confirmed">Confirmed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
              <SelectItem value="refunded">Refunded</SelectItem>
            </SelectContent>
          </Select>
          <Select value={paymentFilter} onValueChange={setPaymentFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Payment Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Payments</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
              <SelectItem value="refunded">Refunded</SelectItem>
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
              <TableSkeleton rows={6} columns={8} />
            </div>
          )
        ) : filteredOrders?.length === 0 ? (
          <div className="bg-card rounded-xl border border-border">
            <EmptyState
              type="orders"
              title={searchQuery ? "No orders found" : "No orders yet"}
              description={searchQuery ? "Try adjusting your search or filters" : "Orders will appear here once customers make purchases."}
            />
          </div>
        ) : isMobile ? (
          // Mobile: Card View
          <div className="space-y-3">
            {filteredOrders?.map((order) => (
              <Card key={order.id} className="overflow-hidden">
                <CardContent className="p-4">
                  <OrderCard 
                    order={order} 
                    onViewDetail={openDetail}
                    showReseller={true}
                  />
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
                  <TableHead>Customer</TableHead>
                  <TableHead>Course</TableHead>
                  <TableHead>Reseller</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOrders?.map((order) => {
                  const paymentConfig = paymentStatusConfig[order.payment_status] || paymentStatusConfig.pending;
                  const orderConfig = orderStatusConfig[order.order_status] || orderStatusConfig.pending;
                  const PaymentIcon = paymentConfig.icon;

                  return (
                    <TableRow key={order.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                            <ShoppingCart className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium font-mono">{order.order_number}</p>
                            {order.is_first_sale && (
                              <Badge variant="outline" className="text-xs badge-success">First Sale</Badge>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{order.customer_name}</p>
                          <p className="text-sm text-muted-foreground">{order.customer_email}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="line-clamp-1">{order.course?.name || "—"}</span>
                      </TableCell>
                      <TableCell>
                        <span>{order.reseller_name || "Direct"}</span>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium flex items-center">
                            <IndianRupee className="h-3 w-3" />
                            {Number(order.final_amount).toLocaleString()}
                          </span>
                          {Number(order.discount_amount) > 0 && (
                            <span className="text-xs text-success">
                              -₹{Number(order.discount_amount).toLocaleString()} discount
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={paymentConfig.variant} className="gap-1">
                          <PaymentIcon className="h-3 w-3" />
                          {paymentConfig.label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={orderConfig.variant}>{orderConfig.label}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {format(new Date(order.created_at), "MMM d, yyyy")}
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" onClick={() => openDetail(order)}>
                          <Eye className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Order Detail Dialog */}
        <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Order Details</DialogTitle>
              <DialogDescription>
                {selectedOrder?.order_number}
              </DialogDescription>
            </DialogHeader>
            {selectedOrder && (
              <div className="space-y-6 py-4">
                {/* Customer Info */}
                <div className="space-y-3">
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">Customer</h4>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span>{selectedOrder.customer_name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <span>{selectedOrder.customer_email}</span>
                    </div>
                    {selectedOrder.customer_phone && (
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span>{selectedOrder.customer_phone}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Order Info */}
                <div className="space-y-3">
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">Order Info</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Course</p>
                      <p className="font-medium">{selectedOrder.course?.name || "—"}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Reseller</p>
                      <p className="font-medium">{selectedOrder.reseller_name || "Direct Sale"}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Amount</p>
                      <p className="font-medium flex items-center">
                        <IndianRupee className="h-4 w-4" />
                        {Number(selectedOrder.amount).toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Discount</p>
                      <p className="font-medium flex items-center text-success">
                        -₹{Number(selectedOrder.discount_amount).toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Final Amount</p>
                      <p className="font-bold text-lg flex items-center">
                        <IndianRupee className="h-4 w-4" />
                        {Number(selectedOrder.final_amount).toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Date</p>
                      <p className="font-medium flex items-center gap-1">
                        <Calendar className="h-4 w-4" />
                        {format(new Date(selectedOrder.created_at), "PPP")}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Payment Info */}
                <div className="space-y-3">
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">Payment</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Status</p>
                      <Badge variant={paymentStatusConfig[selectedOrder.payment_status]?.variant || "secondary"}>
                        {paymentStatusConfig[selectedOrder.payment_status]?.label || selectedOrder.payment_status}
                      </Badge>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Method</p>
                      <p className="font-medium flex items-center gap-1">
                        <CreditCard className="h-4 w-4" />
                        {selectedOrder.payment_method || "—"}
                      </p>
                    </div>
                    {selectedOrder.payment_reference && (
                      <div className="col-span-2">
                        <p className="text-sm text-muted-foreground">Reference</p>
                        <p className="font-mono text-sm">{selectedOrder.payment_reference}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Order Status */}
                <div className="space-y-3">
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">Order Status</h4>
                  <Badge variant={orderStatusConfig[selectedOrder.order_status]?.variant || "secondary"} className="text-sm">
                    {orderStatusConfig[selectedOrder.order_status]?.label || selectedOrder.order_status}
                  </Badge>
                </div>
              </div>
            )}
            {selectedOrder && selectedOrder.order_status === "pending" && (
              <DialogFooter className="gap-2 sm:gap-0">
                <Button
                  variant="destructive"
                  onClick={() => handleCancelOrder(selectedOrder)}
                  disabled={updateOrderMutation.isPending}
                >
                  <X className="h-4 w-4 mr-2" />
                  Cancel Order
                </Button>
                <Button
                  onClick={() => handleConfirmOrder(selectedOrder)}
                  disabled={updateOrderMutation.isPending}
                >
                  <Check className="h-4 w-4 mr-2" />
                  Confirm Order
                </Button>
              </DialogFooter>
            )}
          </DialogContent>
        </Dialog>

        {/* Confirmation Dialog */}
        <AlertDialog open={!!confirmAction} onOpenChange={() => setConfirmAction(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {confirmAction?.type === "confirm" ? "Confirm Order" : "Cancel Order"}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {confirmAction?.type === "confirm" 
                  ? "This will confirm the order and mark payment as completed. The reseller will receive their commission. This action cannot be undone."
                  : "This will cancel the order. No commission will be generated. This action cannot be undone."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={executeAction}
                className={confirmAction?.type === "cancel" ? "bg-destructive hover:bg-destructive/90" : ""}
              >
                {confirmAction?.type === "confirm" ? "Confirm Order" : "Cancel Order"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AppLayout>
  );
}
