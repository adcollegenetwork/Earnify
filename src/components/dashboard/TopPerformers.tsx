import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";

interface Performer {
  id: string;
  name: string;
  sales: number;
  target: number;
  revenue: number;
}

export function TopPerformers() {
  const { data: performers = [], isLoading } = useQuery({
    queryKey: ["top-performers"],
    queryFn: async () => {
      // Get reseller details with sales count
      const { data: resellerDetails, error } = await supabase
        .from("reseller_details")
        .select("user_id, sales_count, total_sales")
        .order("total_sales", { ascending: false })
        .limit(5);

      if (error) throw error;
      if (!resellerDetails || resellerDetails.length === 0) return [];

      // Get profile names
      const userIds = resellerDetails.map((r) => r.user_id);
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, full_name")
        .in("user_id", userIds);

      const profileMap: Record<string, string> = {};
      profiles?.forEach((p) => {
        profileMap[p.user_id] = p.full_name;
      });

      // Map to Performer
      const result: Performer[] = resellerDetails.map((r) => ({
        id: r.user_id,
        name: profileMap[r.user_id] || "Unknown",
        sales: r.sales_count || 0,
        target: Math.max((r.sales_count || 0) + 10, 50), // Dynamic target
        revenue: Number(r.total_sales) || 0,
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

  if (isLoading) {
    return (
      <div className="bg-card rounded-xl border border-border">
        <div className="p-5 border-b border-border">
          <h3 className="font-semibold">Top Performers</h3>
          <p className="text-sm text-muted-foreground mt-0.5">Best performing resellers this month</p>
        </div>
        <div className="p-2 space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-center gap-4 p-3">
              <Skeleton className="h-9 w-9 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-1.5 w-full" />
              </div>
              <Skeleton className="h-4 w-16" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card rounded-xl border border-border">
      <div className="p-5 border-b border-border">
        <h3 className="font-semibold">Top Performers</h3>
        <p className="text-sm text-muted-foreground mt-0.5">Best performing resellers this month</p>
      </div>
      <div className="p-2">
        {performers.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            No performers data available
          </div>
        ) : (
          performers.map((performer, index) => (
            <div 
              key={performer.id} 
              className="flex items-center gap-4 p-3 rounded-lg hover:bg-muted/50 transition-colors"
            >
              <span className="text-sm font-medium text-muted-foreground w-5">
                #{index + 1}
              </span>
              <Avatar className="h-9 w-9">
                <AvatarFallback className="bg-primary/10 text-primary text-xs">
                  {performer.name.split(" ").map((n) => n[0]).join("").toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{performer.name}</p>
                <div className="flex items-center gap-2 mt-1">
                  <Progress 
                    value={(performer.sales / performer.target) * 100} 
                    className="h-1.5 flex-1" 
                  />
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {performer.sales}/{performer.target}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold">{formatCurrency(performer.revenue)}</p>
                <p className="text-xs text-muted-foreground">{performer.sales} sales</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
