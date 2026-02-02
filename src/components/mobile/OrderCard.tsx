import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  ShoppingCart,
  IndianRupee,
  Calendar,
  Eye,
  CheckCircle,
  XCircle,
  Clock,
  RefreshCcw,
} from "lucide-react";
import { format } from "date-fns";

interface Order {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  final_amount: number;
  discount_amount: number;
  payment_status: string;
  order_status: string;
  is_first_sale: boolean;
  created_at: string;
  course: { name: string } | null;
  reseller_name?: string | null;
}

interface OrderCardProps {
  order: Order;
  onViewDetail?: (order: Order) => void;
  showReseller?: boolean;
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

export function OrderCard({ order, onViewDetail, showReseller = false }: OrderCardProps) {
  const paymentConfig = paymentStatusConfig[order.payment_status] || paymentStatusConfig.pending;
  const orderConfig = orderStatusConfig[order.order_status] || orderStatusConfig.pending;
  const PaymentIcon = paymentConfig.icon;

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <ShoppingCart className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="font-medium font-mono text-sm">{order.order_number}</p>
            <p className="text-sm text-muted-foreground">{order.customer_name}</p>
          </div>
        </div>
        {order.is_first_sale && (
          <Badge variant="outline" className="text-xs badge-success shrink-0">First Sale</Badge>
        )}
      </div>

      {/* Course */}
      <div className="text-sm">
        <span className="text-muted-foreground">Course:</span>{" "}
        <span className="font-medium">{order.course?.name || "—"}</span>
      </div>

      {/* Amount */}
      <div className="flex items-center justify-between">
        <div>
          <span className="font-semibold text-lg flex items-center">
            <IndianRupee className="h-4 w-4" />
            {Number(order.final_amount).toLocaleString()}
          </span>
          {Number(order.discount_amount) > 0 && (
            <span className="text-xs text-success">
              -₹{Number(order.discount_amount).toLocaleString()} discount
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <Calendar className="h-3.5 w-3.5" />
          {format(new Date(order.created_at), "MMM d, yyyy")}
        </div>
      </div>

      {/* Status badges and action */}
      <div className="flex items-center justify-between pt-2 border-t border-border">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant={paymentConfig.variant} className="gap-1">
            <PaymentIcon className="h-3 w-3" />
            {paymentConfig.label}
          </Badge>
          <Badge variant={orderConfig.variant}>{orderConfig.label}</Badge>
        </div>
        {onViewDetail && (
          <Button variant="ghost" size="sm" onClick={() => onViewDetail(order)}>
            <Eye className="h-4 w-4 mr-1" />
            View
          </Button>
        )}
      </div>

      {/* Reseller info (for admin view) */}
      {showReseller && order.reseller_name && (
        <div className="text-xs text-muted-foreground">
          Reseller: <span className="font-medium">{order.reseller_name}</span>
        </div>
      )}
    </div>
  );
}
