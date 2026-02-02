import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  IndianRupee,
  Wallet,
  Clock,
  Calendar,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Plus,
  CreditCard,
  Info,
} from "lucide-react";
import { format, addDays } from "date-fns";
import { toast } from "sonner";
import { useIsMobile } from "@/hooks/use-mobile";
import { PayoutCard } from "@/components/mobile/PayoutCard";
import { TableSkeleton, CardSkeleton } from "@/components/ui/data-skeleton";
import { EmptyState } from "@/components/ui/empty-state";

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

export function ResellerPayoutView() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();
  const [isRequestOpen, setIsRequestOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<string>("");
  const [amount, setAmount] = useState("");
  const [upiId, setUpiId] = useState("");
  const [selectedBankId, setSelectedBankId] = useState("");

  // Fetch payout settings
  const { data: settings } = useQuery({
    queryKey: ["payout-settings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("app_settings")
        .select("key, value")
        .in("key", ["minimum_payout_amount", "payout_hold_days"]);

      if (error) throw error;

      const settingsMap: Record<string, number> = {};
      data?.forEach((s) => {
        const val = typeof s.value === "string" ? s.value.replace(/"/g, "") : s.value;
        settingsMap[s.key] = Number(val) || 0;
      });

      return {
        minimumPayout: settingsMap.minimum_payout_amount || 500,
        holdDays: settingsMap.payout_hold_days || 7,
      };
    },
  });

  // Fetch reseller wallet balance
  const { data: resellerData } = useQuery({
    queryKey: ["reseller-wallet", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reseller_details")
        .select("wallet_balance, total_earnings")
        .eq("user_id", user?.id)
        .maybeSingle();

      if (error) throw error;
      return {
        walletBalance: Number(data?.wallet_balance) || 0,
        totalEarnings: Number(data?.total_earnings) || 0,
      };
    },
    enabled: !!user?.id,
  });

  // Fetch bank accounts
  const { data: bankAccounts = [] } = useQuery({
    queryKey: ["bank-accounts", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bank_accounts")
        .select("*")
        .eq("user_id", user?.id)
        .eq("is_verified", true)
        .order("is_primary", { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });

  // Fetch payout requests
  const { data: payouts = [], isLoading } = useQuery({
    queryKey: ["my-payouts", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payout_requests")
        .select("*")
        .eq("reseller_id", user?.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });

  // Create payout request
  const createPayoutMutation = useMutation({
    mutationFn: async () => {
      const selectedBank = bankAccounts.find((b) => b.id === selectedBankId);

      const { error } = await supabase.from("payout_requests").insert({
        reseller_id: user?.id,
        amount: parseFloat(amount),
        payment_method: paymentMethod,
        upi_id: paymentMethod === "upi" ? upiId : null,
        bank_account_name: paymentMethod === "bank" ? selectedBank?.account_holder_name : null,
        bank_account_number: paymentMethod === "bank" ? selectedBank?.account_number : null,
        bank_ifsc: paymentMethod === "bank" ? selectedBank?.ifsc_code : null,
        status: "pending",
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-payouts"] });
      toast.success("Payout request submitted successfully");
      setIsRequestOpen(false);
      setAmount("");
      setPaymentMethod("");
      setUpiId("");
      setSelectedBankId("");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to submit payout request");
    },
  });

  const walletBalance = resellerData?.walletBalance || 0;
  const minimumPayout = settings?.minimumPayout || 500;
  const holdDays = settings?.holdDays || 7;
  const canRequestPayout = walletBalance >= minimumPayout;

  const getExpectedCreditDate = (createdAt: string) => {
    return addDays(new Date(createdAt), holdDays);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const pendingPayouts = payouts.filter((p) => p.status === "pending");
  const pendingAmount = pendingPayouts.reduce((sum, p) => sum + Number(p.amount), 0);

  return (
    <div className="space-y-6">
      {/* Wallet Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Available Balance</CardTitle>
            <Wallet className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold flex items-center">
              <IndianRupee className="h-5 w-5" />
              {walletBalance.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Minimum ₹{minimumPayout.toLocaleString()} required for payout
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Requests</CardTitle>
            <Clock className="h-4 w-4 text-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold flex items-center text-warning">
              <IndianRupee className="h-5 w-5" />
              {pendingAmount.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              {pendingPayouts.length} pending request(s)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Hold Period</CardTitle>
            <Calendar className="h-4 w-4 text-info" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{holdDays} Days</div>
            <p className="text-xs text-muted-foreground">
              Payouts are processed after hold period
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Info Card */}
      <Card className="border-blue-200 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-950/20">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-medium">Payout Information</p>
              <p className="text-sm text-muted-foreground">
                Minimum balance of <span className="font-semibold">₹{minimumPayout.toLocaleString()}</span> is required to request a payout.
                After approval, your payment will be credited within <span className="font-semibold">{holdDays} days</span>.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Request Payout Button */}
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">My Payout Requests</h3>
        <Dialog open={isRequestOpen} onOpenChange={setIsRequestOpen}>
          <DialogTrigger asChild>
            <Button disabled={!canRequestPayout}>
              <Plus className="h-4 w-4 mr-2" />
              Request Payout
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Request Payout</DialogTitle>
              <DialogDescription>
                Withdraw funds from your wallet. Minimum amount: ₹{minimumPayout.toLocaleString()}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              {/* Expected Credit Date */}
              <div className="p-3 rounded-lg bg-muted/50 border border-border">
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Expected Credit Date:</span>
                  <span className="font-semibold">
                    {format(addDays(new Date(), holdDays), "dd MMM yyyy")}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Amount (₹)</Label>
                <Input
                  type="number"
                  placeholder={`Min ₹${minimumPayout.toLocaleString()}`}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  min={minimumPayout}
                  max={walletBalance}
                />
                <p className="text-xs text-muted-foreground">
                  Available: ₹{walletBalance.toLocaleString()}
                </p>
              </div>

              <div className="space-y-2">
                <Label>Payment Method</Label>
                <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select payment method" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bank">Bank Transfer</SelectItem>
                    <SelectItem value="upi">UPI</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {paymentMethod === "upi" && (
                <div className="space-y-2">
                  <Label>UPI ID</Label>
                  <Input
                    placeholder="yourname@upi"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                  />
                </div>
              )}

              {paymentMethod === "bank" && (
                <div className="space-y-2">
                  <Label>Select Bank Account</Label>
                  {bankAccounts.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No verified bank accounts found. Please add and verify a bank account first.
                    </p>
                  ) : (
                    <Select value={selectedBankId} onValueChange={setSelectedBankId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select bank account" />
                      </SelectTrigger>
                      <SelectContent>
                        {bankAccounts.map((bank) => (
                          <SelectItem key={bank.id} value={bank.id}>
                            {bank.account_holder_name} - {bank.bank_name || bank.ifsc_code}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsRequestOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => createPayoutMutation.mutate()}
                disabled={
                  !amount ||
                  parseFloat(amount) < minimumPayout ||
                  parseFloat(amount) > walletBalance ||
                  !paymentMethod ||
                  (paymentMethod === "upi" && !upiId) ||
                  (paymentMethod === "bank" && !selectedBankId) ||
                  createPayoutMutation.isPending
                }
              >
                {createPayoutMutation.isPending ? "Submitting..." : "Submit Request"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Payout Requests List */}
      {isLoading ? (
        isMobile ? (
          <CardSkeleton count={3} />
        ) : (
          <Card>
            <CardContent className="p-0">
              <TableSkeleton rows={5} columns={6} />
            </CardContent>
          </Card>
        )
      ) : payouts.length === 0 ? (
        <Card>
          <CardContent className="p-0">
            <EmptyState
              type="wallet"
              title="No payout requests yet"
              description="Request a payout when your wallet balance reaches the minimum threshold."
            />
          </CardContent>
        </Card>
      ) : isMobile ? (
        <div className="space-y-3">
          {payouts.map((payout) => (
            <Card key={payout.id} className="overflow-hidden">
              <CardContent className="p-4">
                <PayoutCard payout={payout} showReseller={false} />
                {/* Expected Credit Date for pending */}
                {payout.status === "pending" && (
                  <div className="mt-3 pt-3 border-t border-border">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>Expected Credit:</span>
                      <span className="font-medium text-foreground">
                        {format(getExpectedCreditDate(payout.created_at), "dd MMM yyyy")}
                      </span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Expected Credit</TableHead>
                  <TableHead>Reference</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payouts.map((payout) => (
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
                      <Badge
                        variant="outline"
                        className={`${statusStyles[payout.status]} flex items-center gap-1 w-fit`}
                      >
                        {statusIcons[payout.status]}
                        <span className="capitalize">{payout.status}</span>
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {payout.status === "pending" ? (
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <Calendar className="h-3.5 w-3.5" />
                          {format(getExpectedCreditDate(payout.created_at), "dd MMM yyyy")}
                        </div>
                      ) : payout.status === "completed" ? (
                        <span className="text-success">Credited</span>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell>
                      {payout.transaction_reference || "-"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
