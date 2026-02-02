import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Calendar, Clock, AlertTriangle } from "lucide-react";
import { differenceInDays, format } from "date-fns";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export function ValidityBadge() {
  const { user, isReseller } = useAuth();

  const { data: validityData } = useQuery({
    queryKey: ["reseller-validity", user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      
      const { data, error } = await supabase
        .from("reseller_details")
        .select("validity_expires_at, kyc_status")
        .eq("user_id", user.id)
        .maybeSingle();
      
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id && isReseller,
    refetchInterval: 60000, // Refresh every minute
  });

  // Only show for resellers with verified KYC
  if (!isReseller || !validityData?.validity_expires_at) {
    return null;
  }

  const expiryDate = new Date(validityData.validity_expires_at);
  const today = new Date();
  const remainingDays = differenceInDays(expiryDate, today);
  const isExpired = remainingDays < 0;
  const isExpiringSoon = remainingDays <= 30 && remainingDays >= 0;
  
  // Calculate progress (365 days = 100%)
  const totalDays = 365;
  const progressPercentage = Math.max(0, Math.min(100, (remainingDays / totalDays) * 100));

  const getStatusColor = () => {
    if (isExpired) return "destructive";
    if (remainingDays <= 7) return "destructive";
    if (remainingDays <= 30) return "warning";
    return "success";
  };

  const statusColor = getStatusColor();

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex items-center gap-2">
            <div
              className={cn(
                "flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium cursor-help transition-colors",
                isExpired && "bg-destructive/10 border-destructive/30 text-destructive",
                isExpiringSoon && !isExpired && "bg-warning/10 border-warning/30 text-warning",
                !isExpired && !isExpiringSoon && "bg-success/10 border-success/30 text-success"
              )}
            >
              {isExpired ? (
                <>
                  <AlertTriangle className="h-3 w-3" />
                  <span>Expired</span>
                </>
              ) : isExpiringSoon ? (
                <>
                  <Clock className="h-3 w-3" />
                  <span>{remainingDays} days left</span>
                </>
              ) : (
                <>
                  <Calendar className="h-3 w-3" />
                  <span>{remainingDays} days</span>
                </>
              )}
            </div>
          </div>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="w-64 p-3">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Account Validity</span>
              <Badge 
                variant="outline" 
                className={cn(
                  "text-xs",
                  statusColor === "destructive" && "badge-destructive",
                  statusColor === "warning" && "badge-warning",
                  statusColor === "success" && "badge-success"
                )}
              >
                {isExpired ? "Expired" : "Active"}
              </Badge>
            </div>
            
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Remaining</span>
                <span className="font-medium text-foreground">
                  {isExpired ? "0" : remainingDays} / 365 days
                </span>
              </div>
              <Progress 
                value={progressPercentage} 
                className={cn(
                  "h-2",
                  statusColor === "destructive" && "[&>div]:bg-destructive",
                  statusColor === "warning" && "[&>div]:bg-warning",
                  statusColor === "success" && "[&>div]:bg-success"
                )}
              />
            </div>
            
            <div className="pt-2 border-t border-border">
              <div className="flex items-center gap-2 text-xs">
                <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-muted-foreground">Expires on:</span>
                <span className="font-medium">
                  {format(expiryDate, "dd MMM yyyy")}
                </span>
              </div>
            </div>
            
            {isExpired && (
              <p className="text-xs text-destructive">
                Your account has expired. Please contact support to renew.
              </p>
            )}
            {isExpiringSoon && !isExpired && (
              <p className="text-xs text-warning">
                Your account will expire soon. Contact support for renewal.
              </p>
            )}
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
