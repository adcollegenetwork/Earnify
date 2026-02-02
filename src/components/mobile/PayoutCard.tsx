import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  CreditCard,
  IndianRupee,
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  MoreHorizontal,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { format } from "date-fns";

interface Payout {
  id: string;
  amount: number;
  payment_method: string;
  status: string;
  bank_account_name: string | null;
  bank_account_number: string | null;
  upi_id: string | null;
  transaction_reference: string | null;
  rejection_reason: string | null;
  created_at: string;
  reseller?: { full_name: string; email: string } | null;
}

interface PayoutCardProps {
  payout: Payout;
  onApprove?: (payout: Payout) => void;
  onReject?: (payout: Payout) => void;
  showReseller?: boolean;
}

const statusConfig: Record<string, { label: string; className: string; icon: React.ElementType }> = {
  pending: { label: "Pending", className: "bg-warning/10 text-warning border-warning/20", icon: Clock },
  approved: { label: "Approved", className: "bg-info/10 text-info border-info/20", icon: CheckCircle2 },
  completed: { label: "Completed", className: "bg-success/10 text-success border-success/20", icon: CheckCircle2 },
  rejected: { label: "Rejected", className: "bg-destructive/10 text-destructive border-destructive/20", icon: XCircle },
};

export function PayoutCard({ payout, onApprove, onReject, showReseller = true }: PayoutCardProps) {
  const config = statusConfig[payout.status] || statusConfig.pending;
  const StatusIcon = config.icon;

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <CreditCard className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="font-semibold text-lg flex items-center">
              <IndianRupee className="h-4 w-4" />
              {Number(payout.amount).toLocaleString()}
            </p>
            <p className="text-sm text-muted-foreground capitalize">
              {payout.payment_method?.replace("_", " ")}
            </p>
          </div>
        </div>
        <Badge variant="outline" className={`gap-1 shrink-0 ${config.className}`}>
          <StatusIcon className="h-3 w-3" />
          {config.label}
        </Badge>
      </div>

      {/* Reseller */}
      {showReseller && payout.reseller && (
        <div className="text-sm">
          <span className="text-muted-foreground">Reseller:</span>{" "}
          <span className="font-medium">{payout.reseller.full_name}</span>
        </div>
      )}

      {/* Account Details */}
      <div className="text-sm">
        {payout.payment_method === "upi" ? (
          <div>
            <span className="text-muted-foreground">UPI ID:</span>{" "}
            <span className="font-mono">{payout.upi_id}</span>
          </div>
        ) : (
          <div>
            <div>
              <span className="text-muted-foreground">Account:</span>{" "}
              <span className="font-medium">{payout.bank_account_name}</span>
            </div>
            <div className="font-mono text-muted-foreground text-xs">
              {payout.bank_account_number}
            </div>
          </div>
        )}
      </div>

      {/* Reference and Date */}
      <div className="flex items-center justify-between pt-2 border-t border-border">
        <div className="text-sm">
          {payout.transaction_reference ? (
            <span className="font-mono text-xs">{payout.transaction_reference}</span>
          ) : (
            <span className="text-muted-foreground">No reference</span>
          )}
        </div>
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <Calendar className="h-3.5 w-3.5" />
          {format(new Date(payout.created_at), "MMM d, yyyy")}
        </div>
      </div>

      {/* Rejection reason */}
      {payout.status === "rejected" && payout.rejection_reason && (
        <div className="text-sm text-destructive bg-destructive/5 p-2 rounded">
          <span className="font-medium">Reason:</span> {payout.rejection_reason}
        </div>
      )}

      {/* Actions */}
      {payout.status === "pending" && (onApprove || onReject) && (
        <div className="flex justify-end pt-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <MoreHorizontal className="h-4 w-4 mr-1" />
                Actions
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {onApprove && (
                <DropdownMenuItem onClick={() => onApprove(payout)}>
                  <CheckCircle2 className="h-4 w-4 mr-2 text-success" />
                  Approve
                </DropdownMenuItem>
              )}
              {onReject && (
                <DropdownMenuItem onClick={() => onReject(payout)}>
                  <XCircle className="h-4 w-4 mr-2 text-destructive" />
                  Reject
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
    </div>
  );
}
