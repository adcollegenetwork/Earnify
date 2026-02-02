import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Copy, Gift, IndianRupee, TrendingUp, Check } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { useState } from "react";

interface ReferredUser {
  user_id: string;
  full_name: string;
  email: string;
  joined_at: string;
  total_sales: number;
  kyc_status: string;
}

export function MyReferrals() {
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);

  // Fetch current user's referral code
  const { data: myDetails, isLoading: loadingDetails } = useQuery({
    queryKey: ["my-referral-details", user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data, error } = await supabase
        .from("reseller_details")
        .select("referral_code, total_earnings, wallet_balance")
        .eq("user_id", user.id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });

  // Fetch users referred by current user
  const { data: referredUsers, isLoading: loadingReferrals } = useQuery({
    queryKey: ["my-referred-users", myDetails?.referral_code],
    queryFn: async () => {
      if (!myDetails?.referral_code) return [];

      // Get resellers who were referred by this user's code
      const { data: resellers, error } = await supabase
        .from("reseller_details")
        .select("user_id, created_at, total_sales, kyc_status")
        .eq("referred_by_code", myDetails.referral_code);

      if (error) throw error;
      if (!resellers || resellers.length === 0) return [];

      // Get profile info for these users
      const userIds = resellers.map((r) => r.user_id);
      const { data: profiles, error: profileError } = await supabase
        .from("profiles")
        .select("user_id, full_name, email")
        .in("user_id", userIds);

      if (profileError) throw profileError;

      // Combine the data
      const profileMap = new Map(profiles?.map((p) => [p.user_id, p]) || []);

      return resellers.map((r) => ({
        user_id: r.user_id,
        full_name: profileMap.get(r.user_id)?.full_name || "Unknown",
        email: profileMap.get(r.user_id)?.email || "",
        joined_at: r.created_at,
        total_sales: Number(r.total_sales) || 0,
        kyc_status: r.kyc_status || "pending",
      })) as ReferredUser[];
    },
    enabled: !!myDetails?.referral_code,
  });

  const copyReferralLink = () => {
    if (!myDetails?.referral_code) return;
    const link = `${window.location.origin}/website?ref=${myDetails.referral_code}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    toast.success("Referral link copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  const copyReferralCode = () => {
    if (!myDetails?.referral_code) return;
    navigator.clipboard.writeText(myDetails.referral_code);
    setCopied(true);
    toast.success("Referral code copied!");
    setTimeout(() => setCopied(false), 2000);
  };

  // Calculate stats
  const totalReferrals = referredUsers?.length || 0;
  const totalSalesFromReferrals = referredUsers?.reduce((sum, u) => sum + u.total_sales, 0) || 0;
  const verifiedReferrals = referredUsers?.filter((u) => u.kyc_status === "verified").length || 0;

  // Placeholder for referral bonus (could be calculated based on business rules)
  const referralBonus = totalReferrals * 100; // Example: ₹100 per referral

  if (loadingDetails) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-48" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-32 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Referral Code Card */}
      <Card className="overflow-hidden">
        <div className="bg-gradient-to-r from-primary/20 via-primary/10 to-transparent p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Gift className="h-5 w-5 text-primary" />
                Your Referral Code
              </h3>
              <p className="text-muted-foreground text-sm mt-1">
                Share this code with others to earn rewards
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="flex items-center gap-2 bg-background/80 backdrop-blur-sm border rounded-lg px-4 py-2">
                <code className="text-xl font-bold tracking-wider text-primary">
                  {myDetails?.referral_code || "---"}
                </code>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={copyReferralCode}
                  className="h-8 w-8"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-success" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
              <Button onClick={copyReferralLink} className="gap-2">
                <Copy className="h-4 w-4" />
                Copy Referral Link
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* Stats Cards */}
      <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{totalReferrals}</p>
                <p className="text-xs text-muted-foreground">Total Referrals</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-success/10">
                <Check className="h-5 w-5 text-success" />
              </div>
              <div>
                <p className="text-2xl font-bold">{verifiedReferrals}</p>
                <p className="text-xs text-muted-foreground">Verified Users</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-info/10">
                <TrendingUp className="h-5 w-5 text-info" />
              </div>
              <div>
                <p className="text-2xl font-bold">₹{totalSalesFromReferrals.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">Referral Sales</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-warning/10">
                <Gift className="h-5 w-5 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-bold">₹{referralBonus.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">Bonus Earned</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Referred Users Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Your Referred Users
          </CardTitle>
          <CardDescription>
            Users who joined using your referral code
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingReferrals ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : referredUsers && referredUsers.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Their Sales</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {referredUsers.map((user) => (
                  <TableRow key={user.user_id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{user.full_name}</p>
                        <p className="text-sm text-muted-foreground">{user.email}</p>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {format(new Date(user.joined_at), "dd MMM yyyy")}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={user.kyc_status === "verified" ? "default" : "secondary"}
                        className={
                          user.kyc_status === "verified"
                            ? "bg-success/10 text-success border-success/20"
                            : ""
                        }
                      >
                        {user.kyc_status === "verified" ? "Verified" : "Pending KYC"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      ₹{user.total_sales.toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="p-4 rounded-full bg-muted mb-4">
                <Users className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold">No Referrals Yet</h3>
              <p className="text-muted-foreground mt-1 max-w-sm">
                Share your referral code with friends and family. When they sign up and make sales,
                you'll earn bonus rewards!
              </p>
              <Button onClick={copyReferralLink} className="mt-4 gap-2">
                <Copy className="h-4 w-4" />
                Copy Your Referral Link
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
