import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, TrendingUp, Award, Search, IndianRupee } from "lucide-react";
import { format } from "date-fns";

interface ReferralStats {
  referral_code: string;
  referrer_name: string;
  referrer_email: string;
  total_referrals: number;
  total_earnings_from_referrals: number;
  referred_users: {
    user_id: string;
    full_name: string;
    email: string;
    joined_at: string;
    total_sales: number;
  }[];
}

const ReferralTrackingPage = () => {
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch all reseller details with referral info
  const { data: referralData, isLoading } = useQuery({
    queryKey: ["referral-tracking"],
    queryFn: async () => {
      // Get all resellers with their referral codes and who referred them
      const { data: resellers, error } = await supabase
        .from("reseller_details")
        .select(`
          user_id,
          referral_code,
          referred_by_code,
          total_sales,
          total_earnings,
          created_at
        `);

      if (error) throw error;

      // Get profiles for names
      const { data: profiles, error: profileError } = await supabase
        .from("profiles")
        .select("user_id, full_name, email");

      if (profileError) throw profileError;

      // Create a map of user_id to profile
      const profileMap = new Map(profiles?.map(p => [p.user_id, p]) || []);

      // Group by referral_code to get stats
      const referralMap = new Map<string, ReferralStats>();

      // First, initialize all referrers
      resellers?.forEach(reseller => {
        if (reseller.referral_code && !referralMap.has(reseller.referral_code)) {
          const profile = profileMap.get(reseller.user_id);
          referralMap.set(reseller.referral_code, {
            referral_code: reseller.referral_code,
            referrer_name: profile?.full_name || "Unknown",
            referrer_email: profile?.email || "",
            total_referrals: 0,
            total_earnings_from_referrals: 0,
            referred_users: [],
          });
        }
      });

      // Then, count referrals
      resellers?.forEach(reseller => {
        if (reseller.referred_by_code) {
          const stats = referralMap.get(reseller.referred_by_code);
          if (stats) {
            const profile = profileMap.get(reseller.user_id);
            stats.total_referrals += 1;
            stats.total_earnings_from_referrals += Number(reseller.total_sales) || 0;
            stats.referred_users.push({
              user_id: reseller.user_id,
              full_name: profile?.full_name || "Unknown",
              email: profile?.email || "",
              joined_at: reseller.created_at,
              total_sales: Number(reseller.total_sales) || 0,
            });
          }
        }
      });

      // Convert to array and sort by total referrals
      return Array.from(referralMap.values())
        .filter(r => r.total_referrals > 0)
        .sort((a, b) => b.total_referrals - a.total_referrals);
    },
  });

  // Calculate summary stats
  const totalReferrals = referralData?.reduce((sum, r) => sum + r.total_referrals, 0) || 0;
  const totalEarnings = referralData?.reduce((sum, r) => sum + r.total_earnings_from_referrals, 0) || 0;
  const topReferrer = referralData?.[0];
  const activeReferrers = referralData?.length || 0;

  // Filter data based on search
  const filteredData = referralData?.filter(r => 
    r.referral_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.referrer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.referrer_email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) {
    return (
      <AppLayout>
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold">Referral Tracking</h1>
            <p className="text-muted-foreground">Track which referral codes brought in the most signups</p>
          </div>
          <div className="grid gap-4 md:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i}>
                <CardHeader className="pb-2">
                  <Skeleton className="h-4 w-24" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-8 w-16" />
                </CardContent>
              </Card>
            ))}
          </div>
          <Skeleton className="h-64 w-full" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Referral Tracking</h1>
        <p className="text-muted-foreground">Track which referral codes brought in the most signups</p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Referrals</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalReferrals}</div>
            <p className="text-xs text-muted-foreground">Users joined via referral</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Referral Revenue</CardTitle>
            <IndianRupee className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹{totalEarnings.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">From referred users</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Referrers</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeReferrers}</div>
            <p className="text-xs text-muted-foreground">Users with referrals</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Top Referrer</CardTitle>
            <Award className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold truncate">{topReferrer?.referrer_name || "N/A"}</div>
            <p className="text-xs text-muted-foreground">
              {topReferrer ? `${topReferrer.total_referrals} referrals` : "No referrals yet"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search by code, name, or email..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Referral Leaderboard */}
      <Card>
        <CardHeader>
          <CardTitle>Referral Leaderboard</CardTitle>
          <CardDescription>Top performing referral codes ranked by signups</CardDescription>
        </CardHeader>
        <CardContent>
          {filteredData && filteredData.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">#</TableHead>
                  <TableHead>Referrer</TableHead>
                  <TableHead>Referral Code</TableHead>
                  <TableHead className="text-center">Total Referrals</TableHead>
                  <TableHead className="text-right">Referral Revenue</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredData.map((item, index) => (
                  <TableRow key={item.referral_code}>
                    <TableCell>
                      {index < 3 ? (
                        <Badge variant={index === 0 ? "default" : "secondary"} className={
                          index === 0 ? "bg-yellow-500 hover:bg-yellow-600" :
                          index === 1 ? "bg-gray-400 hover:bg-gray-500" :
                          "bg-amber-600 hover:bg-amber-700"
                        }>
                          {index + 1}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">{index + 1}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{item.referrer_name}</p>
                        <p className="text-sm text-muted-foreground">{item.referrer_email}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-mono">
                        {item.referral_code}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <span className="font-semibold">{item.total_referrals}</span>
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      ₹{item.total_earnings_from_referrals.toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Users className="h-12 w-12 text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-semibold">No Referrals Yet</h3>
              <p className="text-muted-foreground">
                When users sign up using referral codes, they'll appear here.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Referrals */}
      {referralData && referralData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Referral Signups</CardTitle>
            <CardDescription>Latest users who joined via referral codes</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Referred By</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="text-right">Total Sales</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {referralData
                  .flatMap(r => r.referred_users.map(u => ({ ...u, referred_by: r.referrer_name, referral_code: r.referral_code })))
                  .sort((a, b) => new Date(b.joined_at).getTime() - new Date(a.joined_at).getTime())
                  .slice(0, 10)
                  .map((user) => (
                    <TableRow key={user.user_id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{user.full_name}</p>
                          <p className="text-sm text-muted-foreground">{user.email}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="text-sm">{user.referred_by}</p>
                          <Badge variant="outline" className="font-mono text-xs">
                            {user.referral_code}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {format(new Date(user.joined_at), "dd MMM yyyy")}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        ₹{user.total_sales.toLocaleString()}
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
    </AppLayout>
  );
};

export default ReferralTrackingPage;
