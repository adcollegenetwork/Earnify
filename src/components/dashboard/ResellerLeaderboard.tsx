import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Trophy, Medal, Award, TrendingUp, Crown } from "lucide-react";

interface LeaderboardEntry {
  id: string;
  name: string;
  avatarUrl: string | null;
  salesCount: number;
  totalSales: number;
  rank: number;
}

export function ResellerLeaderboard() {
  const { data: leaderboard = [], isLoading } = useQuery({
    queryKey: ["reseller-leaderboard"],
    queryFn: async () => {
      // Get reseller details with sales data
      const { data: resellerDetails, error } = await supabase
        .from("reseller_details")
        .select("user_id, sales_count, total_sales")
        .order("total_sales", { ascending: false })
        .limit(10);

      if (error) throw error;
      if (!resellerDetails || resellerDetails.length === 0) return [];

      // Get profile names and avatars
      const userIds = resellerDetails.map((r) => r.user_id);
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, full_name, avatar_url")
        .in("user_id", userIds);

      const profileMap: Record<string, { name: string; avatar: string | null }> = {};
      profiles?.forEach((p) => {
        profileMap[p.user_id] = { name: p.full_name, avatar: p.avatar_url };
      });

      // Map to LeaderboardEntry
      const result: LeaderboardEntry[] = resellerDetails.map((r, index) => ({
        id: r.user_id,
        name: profileMap[r.user_id]?.name || "Unknown",
        avatarUrl: profileMap[r.user_id]?.avatar || null,
        salesCount: r.sales_count || 0,
        totalSales: Number(r.total_sales) || 0,
        rank: index + 1,
      }));

      return result;
    },
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Crown className="h-5 w-5 text-yellow-500" />;
      case 2:
        return <Medal className="h-5 w-5 text-gray-400" />;
      case 3:
        return <Award className="h-5 w-5 text-amber-600" />;
      default:
        return null;
    }
  };

  const getRankBadge = (rank: number) => {
    switch (rank) {
      case 1:
        return (
          <Badge className="bg-gradient-to-r from-yellow-400 to-yellow-600 text-white border-0 text-xs">
            🥇 Gold
          </Badge>
        );
      case 2:
        return (
          <Badge className="bg-gradient-to-r from-gray-300 to-gray-500 text-white border-0 text-xs">
            🥈 Silver
          </Badge>
        );
      case 3:
        return (
          <Badge className="bg-gradient-to-r from-amber-500 to-amber-700 text-white border-0 text-xs">
            🥉 Bronze
          </Badge>
        );
      default:
        return null;
    }
  };

  const getAvatarGradient = (rank: number) => {
    switch (rank) {
      case 1:
        return "bg-gradient-to-br from-yellow-400 to-yellow-600 text-white";
      case 2:
        return "bg-gradient-to-br from-gray-300 to-gray-500 text-white";
      case 3:
        return "bg-gradient-to-br from-amber-500 to-amber-700 text-white";
      default:
        return "bg-primary/10 text-primary";
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Trophy className="h-5 w-5 text-yellow-500" />
            Leaderboard
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-16" />
              </div>
              <Skeleton className="h-4 w-20" />
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  if (leaderboard.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Trophy className="h-5 w-5 text-yellow-500" />
            Leaderboard
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <Trophy className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No rankings yet</p>
            <p className="text-xs mt-1">Start selling to appear on the leaderboard!</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Trophy className="h-5 w-5 text-yellow-500" />
          Leaderboard
          <Badge variant="secondary" className="ml-auto text-xs">
            This Month
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-1 p-2">
        {leaderboard.map((entry) => (
          <div
            key={entry.id}
            className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
              entry.rank <= 3 
                ? "bg-gradient-to-r from-muted/50 to-transparent" 
                : "hover:bg-muted/50"
            }`}
          >
            {/* Rank */}
            <div className="w-6 text-center">
              {getRankIcon(entry.rank) || (
                <span className="text-sm font-medium text-muted-foreground">
                  {entry.rank}
                </span>
              )}
            </div>

            {/* Avatar */}
            <Avatar className={`h-10 w-10 ${getAvatarGradient(entry.rank)}`}>
              <AvatarImage src={entry.avatarUrl || ""} alt={entry.name} />
              <AvatarFallback className={getAvatarGradient(entry.rank)}>
                {entry.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .toUpperCase()
                  .slice(0, 2)}
              </AvatarFallback>
            </Avatar>

            {/* Name and Stats */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium truncate">{entry.name}</p>
                {getRankBadge(entry.rank)}
              </div>
              <p className="text-xs text-muted-foreground">
                {entry.salesCount} sales
              </p>
            </div>

            {/* Revenue */}
            <div className="text-right">
              <p className="text-sm font-semibold">{formatCurrency(entry.totalSales)}</p>
              <div className="flex items-center justify-end gap-1 text-success text-xs">
                <TrendingUp className="h-3 w-3" />
                <span>+12%</span>
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
