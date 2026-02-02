import { Badge } from "@/components/ui/badge";
import { 
  Wallet,
  IndianRupee,
  Calendar,
  Percent,
  CheckCircle,
  Clock,
  Ban,
  DollarSign,
  AlertCircle,
} from "lucide-react";
import { format, differenceInDays } from "date-fns";

interface Commission {
  id: string;
  order_id: string;
  gross_amount: number;
  commission_type: string;
  commission_rate: number;
  commission_amount: number;
  status: string;
  hold_until: string | null;
  created_at: string;
  order: { order_number: string; customer_name: string } | null;
  reseller: { full_name: string; email: string } | null;
}

interface CommissionCardProps {
  commission: Commission;
  showReseller?: boolean;
}

const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline"; icon: React.ElementType }> = {
  pending: { label: "Pending", variant: "secondary", icon: Clock },
  approved: { label: "Approved", variant: "default", icon: CheckCircle },
  paid: { label: "Paid", variant: "outline", icon: DollarSign },
  adjusted: { label: "Adjusted", variant: "outline", icon: AlertCircle },
  cancelled: { label: "Cancelled", variant: "destructive", icon: Ban },
};

export function CommissionCard({ commission, showReseller = true }: CommissionCardProps) {
  const config = statusConfig[commission.status] || statusConfig.pending;
  const StatusIcon = config.icon;
  const daysRemaining = commission.hold_until 
    ? differenceInDays(new Date(commission.hold_until), new Date())
    : 0;

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <Wallet className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="font-medium font-mono text-sm">{commission.order?.order_number || "—"}</p>
            <p className="text-sm text-muted-foreground">{commission.order?.customer_name}</p>
          </div>
        </div>
        <Badge variant={config.variant} className="gap-1 shrink-0">
          <StatusIcon className="h-3 w-3" />
          {config.label}
        </Badge>
      </div>

      {/* Reseller */}
      {showReseller && commission.reseller && (
        <div className="text-sm">
          <span className="text-muted-foreground">Reseller:</span>{" "}
          <span className="font-medium">{commission.reseller.full_name}</span>
        </div>
      )}

      {/* Amounts */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-xs text-muted-foreground">Sale Amount</p>
          <p className="font-medium flex items-center">
            <IndianRupee className="h-3 w-3" />
            {Number(commission.gross_amount).toLocaleString()}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Commission</p>
          <p className="font-semibold text-success flex items-center">
            <IndianRupee className="h-3 w-3" />
            {Number(commission.commission_amount).toLocaleString()}
          </p>
        </div>
      </div>

      {/* Rate and Date */}
      <div className="flex items-center justify-between pt-2 border-t border-border">
        <Badge variant="outline" className="gap-1">
          {commission.commission_type === "percentage" ? (
            <><Percent className="h-3 w-3" />{commission.commission_rate}%</>
          ) : (
            <>₹{commission.commission_rate}</>
          )}
        </Badge>
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <Calendar className="h-3.5 w-3.5" />
          {format(new Date(commission.created_at), "MMM d, yyyy")}
        </div>
      </div>

      {/* Hold period */}
      {commission.status === "pending" && (
        <div className="text-sm">
          {daysRemaining > 0 ? (
            <span className="text-warning">{daysRemaining} days hold remaining</span>
          ) : (
            <span className="text-success">Ready to approve</span>
          )}
        </div>
      )}
    </div>
  );
}
