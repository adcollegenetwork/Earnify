import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { AppLayout } from "@/components/layout/AppLayout";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
} from "@/components/ui/dialog";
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
  TrendingUp,
} from "lucide-react";
import { format } from "date-fns";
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
  course: { name: string } | null;
}

interface Commission {
  id: string;
  order_id: string;
  commission_amount: number;
  status: string;
}

const commissionStatusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline"; icon: React.ElementType }> = {
  pending: { label: "Pending", variant: "secondary", icon: Clock },
  approved: { label: "Approved", variant: "default", icon: CheckCircle },
  paid: { label: "Paid", variant: "outline", icon: CheckCircle },
  cancelled: { label: "Cancelled", variant: "destructive", icon: XCircle },
};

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

export default function MySalesPage() {
  const { user } = useAuth();
  const isMobile = useIsMobile();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const { data: orders, isLoading } = useQuery({
    queryKey: ["my-sales", user?.id, statusFilter],
    queryFn: async () => {
      if (!user?.id) return [];
      
      let query = supabase
        .from("orders")
        .select(`
          *,
          course:courses(name)
        `)
        .eq("reseller_id", user.id)
        .order("created_at", { ascending: false });

      if (statusFilter !== "all") {
        query = query.eq("order_status", statusFilter);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as unknown as Order[];
    },
    enabled: !!user?.id,
  });

  // Fetch commissions for the orders
  const { data: commissions } = useQuery({
    queryKey: ["my-commissions", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from("commissions")
        .select("id, order_id, commission_amount, status")
        .eq("reseller_id", user.id);
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });

  const getCommissionForOrder = (orderId: string) => {
    return commissions?.find(c => c.order_id === orderId);
  };

  const filteredOrders = orders?.filter((order) =>
    order.order_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
    order.customer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    order.customer_email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const openDetail = (order: Order) => {
    setSelectedOrder(order);
    setIsDetailOpen(true);
  };

  // Calculate stats
  const stats = {
    total: orders?.length || 0,
    confirmed: orders?.filter(o => o.order_status === "confirmed").length || 0,
    pending: orders?.filter(o => o.order_status === "pending").length || 0,
    totalSales: orders?.filter(o => o.payment_status === "completed").reduce((sum, o) => sum + Number(o.final_amount), 0) || 0,
    pendingCommissions: commissions?.filter(c => c.status === "pending").reduce((sum, c) => sum + Number(c.commission_amount), 0) || 0,
    approvedCommissions: commissions?.filter(c => c.status === "approved" || c.status === "paid").reduce((sum, c) => sum + Number(c.commission_amount), 0) || 0,
  };

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-foreground">My Sales</h1>
          <p className="text-muted-foreground">Track your sales history and earnings</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
          <div className="kpi-card">
            <p className="text-sm text-muted-foreground">Total Sales</p>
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
            <p className="text-sm text-muted-foreground">Sales Value</p>
            <p className="text-2xl font-bold flex items-center">
              <IndianRupee className="h-5 w-5" />
              {stats.totalSales.toLocaleString()}
            </p>
          </div>
          <div className="kpi-card">
            <p className="text-sm text-muted-foreground">Pending Earnings</p>
            <p className="text-2xl font-bold flex items-center text-warning">
              <IndianRupee className="h-5 w-5" />
              {stats.pendingCommissions.toLocaleString()}
            </p>
          </div>
          <div className="kpi-card">
            <p className="text-sm text-muted-foreground">Approved Earnings</p>
            <p className="text-2xl font-bold flex items-center text-success">
              <IndianRupee className="h-5 w-5" />
              {stats.approvedCommissions.toLocaleString()}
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
        ) : filteredOrders?.length === 0 ? (
          <div className="bg-card rounded-xl border border-border">
            <EmptyState
              type="orders"
              title={searchQuery ? "No sales found" : "No sales yet"}
              description={searchQuery ? "Try adjusting your search or filters" : "Start selling products to see your orders here."}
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
                    showReseller={false}
                  />
                  {/* Commission info for reseller */}
                  {getCommissionForOrder(order.id) && (
                    <div className="mt-3 pt-3 border-t border-border">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Your Commission</span>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-primary flex items-center">
                            <TrendingUp className="h-3 w-3 mr-1" />
                            ₹{Number(getCommissionForOrder(order.id)?.commission_amount).toLocaleString()}
                          </span>
                          <Badge 
                            variant={commissionStatusConfig[getCommissionForOrder(order.id)?.status || "pending"]?.variant || "secondary"} 
                            className="text-xs"
                          >
                            {commissionStatusConfig[getCommissionForOrder(order.id)?.status || "pending"]?.label}
                          </Badge>
                        </div>
                      </div>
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
                  <TableHead>Customer</TableHead>
                  <TableHead>Course</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Commission</TableHead>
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
                  const commission = getCommissionForOrder(order.id);

                  return (
                    <TableRow key={order.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                            <ShoppingCart className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium font-mono text-sm">{order.order_number}</p>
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
                        {commission ? (
                          <div className="flex flex-col gap-1">
                            <span className="font-medium flex items-center text-primary">
                              <TrendingUp className="h-3 w-3 mr-1" />
                              ₹{Number(commission.commission_amount).toLocaleString()}
                            </span>
                            <Badge 
                              variant={commissionStatusConfig[commission.status]?.variant || "secondary"} 
                              className="text-xs w-fit"
                            >
                              {commissionStatusConfig[commission.status]?.label || commission.status}
                            </Badge>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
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
              <DialogTitle>Sale Details</DialogTitle>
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
                      <p className="text-sm text-muted-foreground">Date</p>
                      <p className="font-medium flex items-center gap-1">
                        <Calendar className="h-4 w-4" />
                        {format(new Date(selectedOrder.created_at), "PPP")}
                      </p>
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
                      <p className="text-sm text-muted-foreground">Your Commission</p>
                      <p className="font-bold text-lg flex items-center text-primary">
                        <IndianRupee className="h-4 w-4" />
                        {Number(getCommissionForOrder(selectedOrder.id)?.commission_amount || 0).toLocaleString()}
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
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
