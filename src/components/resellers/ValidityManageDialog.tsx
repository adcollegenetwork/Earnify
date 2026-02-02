import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Calendar, Plus, Minus, Loader2, CalendarDays } from "lucide-react";
import { toast } from "sonner";
import { format, addDays, addMonths, addYears } from "date-fns";
import { logAuditEvent } from "@/hooks/useAuditLog";

interface ValidityManageDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reseller: {
    user_id: string;
    full_name: string;
    validity_expires_at: string | null;
  };
}

type AdjustmentType = "add" | "subtract" | "set";
type TimeUnit = "days" | "months" | "years";

export function ValidityManageDialog({ open, onOpenChange, reseller }: ValidityManageDialogProps) {
  const queryClient = useQueryClient();
  const [adjustmentType, setAdjustmentType] = useState<AdjustmentType>("add");
  const [amount, setAmount] = useState("30");
  const [unit, setUnit] = useState<TimeUnit>("days");
  const [specificDate, setSpecificDate] = useState("");

  const currentExpiry = reseller.validity_expires_at 
    ? new Date(reseller.validity_expires_at)
    : new Date();

  const calculateNewDate = (): Date => {
    const baseDate = reseller.validity_expires_at 
      ? new Date(reseller.validity_expires_at)
      : new Date();
    const amountNum = parseInt(amount) || 0;

    if (adjustmentType === "set" && specificDate) {
      return new Date(specificDate);
    }

    switch (unit) {
      case "days":
        return adjustmentType === "add" 
          ? addDays(baseDate, amountNum)
          : addDays(baseDate, -amountNum);
      case "months":
        return adjustmentType === "add"
          ? addMonths(baseDate, amountNum)
          : addMonths(baseDate, -amountNum);
      case "years":
        return adjustmentType === "add"
          ? addYears(baseDate, amountNum)
          : addYears(baseDate, -amountNum);
      default:
        return baseDate;
    }
  };

  const newExpiryDate = calculateNewDate();

  const updateValidityMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("reseller_details")
        .update({ validity_expires_at: newExpiryDate.toISOString() })
        .eq("user_id", reseller.user_id);
      
      if (error) throw error;

      // Log audit event
      await logAuditEvent({
        actionType: "validity_update",
        entityType: "reseller",
        entityId: reseller.user_id,
        details: {
          old_expiry: reseller.validity_expires_at,
          new_expiry: newExpiryDate.toISOString(),
          adjustment_type: adjustmentType,
          amount: adjustmentType === "set" ? specificDate : `${amount} ${unit}`,
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resellers-list"] });
      toast.success(`Validity updated for ${reseller.full_name}`);
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to update validity");
    },
  });

  const handleQuickAction = (days: number) => {
    setAdjustmentType("add");
    setAmount(days.toString());
    setUnit("days");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-primary" />
            Manage Validity
          </DialogTitle>
          <DialogDescription>
            Adjust validity period for <strong>{reseller.full_name}</strong>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Current Status */}
          <div className="bg-muted/50 rounded-lg p-4 space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Current Expiry:</span>
              <span className="font-medium">
                {reseller.validity_expires_at 
                  ? format(new Date(reseller.validity_expires_at), "dd MMM yyyy")
                  : "Not set"
                }
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">New Expiry:</span>
              <span className="font-semibold text-primary">
                {format(newExpiryDate, "dd MMM yyyy")}
              </span>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">Quick Actions</Label>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleQuickAction(30)}
                className="text-xs"
              >
                +30 Days
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleQuickAction(90)}
                className="text-xs"
              >
                +3 Months
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleQuickAction(180)}
                className="text-xs"
              >
                +6 Months
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleQuickAction(365)}
                className="text-xs"
              >
                +1 Year
              </Button>
            </div>
          </div>

          {/* Adjustment Type */}
          <div className="space-y-3">
            <Label>Adjustment Type</Label>
            <Select value={adjustmentType} onValueChange={(v) => setAdjustmentType(v as AdjustmentType)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="add">
                  <div className="flex items-center gap-2">
                    <Plus className="h-4 w-4 text-success" />
                    Add Time
                  </div>
                </SelectItem>
                <SelectItem value="subtract">
                  <div className="flex items-center gap-2">
                    <Minus className="h-4 w-4 text-destructive" />
                    Subtract Time
                  </div>
                </SelectItem>
                <SelectItem value="set">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-primary" />
                    Set Specific Date
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Amount & Unit OR Specific Date */}
          {adjustmentType === "set" ? (
            <div className="space-y-2">
              <Label>Expiry Date</Label>
              <Input
                type="date"
                value={specificDate}
                onChange={(e) => setSpecificDate(e.target.value)}
                min={format(new Date(), "yyyy-MM-dd")}
              />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Amount</Label>
                <Input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  min="1"
                  max="1000"
                />
              </div>
              <div className="space-y-2">
                <Label>Unit</Label>
                <Select value={unit} onValueChange={(v) => setUnit(v as TimeUnit)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="days">Days</SelectItem>
                    <SelectItem value="months">Months</SelectItem>
                    <SelectItem value="years">Years</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button 
            onClick={() => updateValidityMutation.mutate()}
            disabled={updateValidityMutation.isPending}
          >
            {updateValidityMutation.isPending && (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            )}
            Update Validity
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
