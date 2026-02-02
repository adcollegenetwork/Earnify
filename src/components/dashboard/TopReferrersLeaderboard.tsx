import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Trophy, Medal, Award, Gift, Users } from "lucide-react";

interface ReferrerData {
  referral_code: string;
  user_id: string;
  full_name: string;
  referral_count: number;
  total_sales: number;
}

const PRIZES = [
  { rank: 1, prize: "₹5,000 Bonus", icon: Trophy, color: "text-yellow-500", bg: "bg-yellow-500/10" },
  { rank: 2, prize: "₹3,000 Bonus", icon: Medal, color: "text-gray-400", bg: "bg-gray-400/10" },
  { rank: 3, prize: "₹1,500 Bonus", icon: Award, color: "text-amber-600", bg: "bg-amber-600/10" },
];

export function TopReferrersLeaderboard() {
  const { data: topReferrers, isLoading } = useQuery({
    queryKey: ["top-referrers-month"],
    queryFn: async () => {
      // Get first day of current month
      const now = new Date();
      const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

      // Get all reseller details with referral codes
      const { data: resellers, error: resellersError } = await supabase
        .from("reseller_details")
        .select("user_id, referral_code, total_sales");

      if (resellersError) throw resellersError;

      // Get profiles for names
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("user_id, full_name");

      if (profilesError) throw profilesError;

      // Get referrals made this month
      const { data: referrals, error: referralsError } = await supabase
        .from("reseller_details")
        .select("referred_by_code, created_at")
        .not("referred_by_code", "is", null)
        .gte("created_at", firstDayOfMonth);

      if (referralsError) throw referralsError;

      // Count referrals per code this month
      const referralCounts: Record<string, number> = {};
      referrals?.forEach((r) => {
        if (r.referred_by_code) {
          referralCounts[r.referred_by_code] = (referralCounts[r.referred_by_code] || 0) + 1;
        }
      });

      // Build leaderboard data
      const profileMap = new Map(profiles?.map((p) => [p.user_id, p.full_name]) || []);

      const leaderboard: ReferrerData[] = (resellers || [])
        .filter((r) => referralCounts[r.referral_code] > 0)
        .map((r) => ({
          referral_code: r.referral_code,
          user_id: r.user_id,
          full_name: profileMap.get(r.user_id) || "Unknown",
          referral_count: referralCounts[r.referral_code] || 0,
          total_sales: Number(r.total_sales) || 0,
        }))
        .sort((a, b) => b.referral_count - a.referral_count)
        .slice(0, 5);

      return leaderboard;
    },
  });

  const currentMonth = new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric" });

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Gift className="h-5 w-5 text-primary" />
            Top Referrers - {currentMonth}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="h-8 w-8 rounded-full" />
              <div className="flex-1">
                <Skeleton className="h-4 w-24 mb-1" />
                <Skeleton className="h-3 w-16" />
              </div>
              <Skeleton className="h-6 w-20" />
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Gift className="h-5 w-5 text-primary" />
          Top Referrers - {currentMonth}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {topReferrers && topReferrers.length > 0 ? (
          <div className="space-y-3">
            {topReferrers.map((referrer, index) => {
              const prizeInfo = PRIZES.find((p) => p.rank === index + 1);
              const RankIcon = prizeInfo?.icon || Users;

              return (
                <div
                  key={referrer.user_id}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div
                    className={`flex items-center justify-center h-8 w-8 rounded-full ${
                      prizeInfo?.bg || "bg-muted"
                    }`}
                  >
                    <RankIcon
                      className={`h-4 w-4 ${prizeInfo?.color || "text-muted-foreground"}`}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{referrer.full_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {referrer.referral_count} referral{referrer.referral_count !== 1 ? "s" : ""}
                    </p>
                  </div>
                  {prizeInfo && (
                    <Badge variant="outline" className="text-xs shrink-0">
                      {prizeInfo.prize}
                    </Badge>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-6 text-muted-foreground">
            <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No referrals this month yet</p>
            <p className="text-xs mt-1">Be the first to refer and win prizes!</p>
          </div>
        )}

        {/* Prize info footer */}
        <div className="mt-4 pt-3 border-t">
          <p className="text-xs text-muted-foreground text-center">
            🏆 Top 3 referrers win bonus rewards every month!
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
