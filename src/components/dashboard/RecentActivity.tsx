import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";

interface Activity {
  id: string;
  type: "sale" | "payout" | "commission";
  description: string;
  amount: string;
  user: string;
  time: string;
}

const typeStyles = {
  sale: "badge-success",
  commission: "badge-info",
  payout: "badge-warning",
};

export function RecentActivity() {
  const { data: activities = [], isLoading } = useQuery({
    queryKey: ["recent-activity"],
    queryFn: async () => {
      const result: Activity[] = [];

      // Get recent orders
      const { data: orders } = await supabase
        .from("orders")
        .select("id, customer_name, final_amount, created_at, payment_status")
        .eq("payment_status", "completed")
        .order("created_at", { ascending: false })
        .limit(5);

      orders?.forEach((order) => {
        result.push({
          id: `order-${order.id}`,
          type: "sale",
          description: "New course sale",
          amount: `₹${Number(order.final_amount).toLocaleString("en-IN")}`,
          user: order.customer_name,
          time: formatDistanceToNow(new Date(order.created_at), { addSuffix: true }),
        });
      });

      // Get recent commissions
      const { data: commissions } = await supabase
        .from("commissions")
        .select("id, reseller_id, commission_amount, created_at, status")
        .order("created_at", { ascending: false })
        .limit(5);

      if (commissions && commissions.length > 0) {
        const resellerIds = commissions.map((c) => c.reseller_id);
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id, full_name")
          .in("user_id", resellerIds);

        const profileMap: Record<string, string> = {};
        profiles?.forEach((p) => {
          profileMap[p.user_id] = p.full_name;
        });

        commissions.forEach((commission) => {
          result.push({
            id: `commission-${commission.id}`,
            type: "commission",
            description: `Commission ${commission.status}`,
            amount: `₹${Number(commission.commission_amount).toLocaleString("en-IN")}`,
            user: profileMap[commission.reseller_id] || "Unknown",
            time: formatDistanceToNow(new Date(commission.created_at), { addSuffix: true }),
          });
        });
      }

      // Get recent payouts
      const { data: payouts } = await supabase
        .from("payout_requests")
        .select("id, reseller_id, amount, created_at, status")
        .order("created_at", { ascending: false })
        .limit(5);

      if (payouts && payouts.length > 0) {
        const resellerIds = payouts.map((p) => p.reseller_id);
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id, full_name")
          .in("user_id", resellerIds);

        const profileMap: Record<string, string> = {};
        profiles?.forEach((p) => {
          profileMap[p.user_id] = p.full_name;
        });

        payouts.forEach((payout) => {
          result.push({
            id: `payout-${payout.id}`,
            type: "payout",
            description: `Payout ${payout.status}`,
            amount: `₹${Number(payout.amount).toLocaleString("en-IN")}`,
            user: profileMap[payout.reseller_id] || "Unknown",
            time: formatDistanceToNow(new Date(payout.created_at), { addSuffix: true }),
          });
        });
      }

      // Sort by time and return top 5
      return result.slice(0, 5);
    },
  });

  if (isLoading) {
    return (
      <div className="bg-card rounded-xl border border-border">
        <div className="p-5 border-b border-border">
          <h3 className="font-semibold">Recent Activity</h3>
          <p className="text-sm text-muted-foreground mt-0.5">Latest transactions and events</p>
        </div>
        <div className="p-4 space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-32" />
              </div>
              <Skeleton className="h-6 w-16" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card rounded-xl border border-border">
      <div className="p-5 border-b border-border">
        <h3 className="font-semibold">Recent Activity</h3>
        <p className="text-sm text-muted-foreground mt-0.5">Latest transactions and events</p>
      </div>
      <div className="divide-y divide-border">
        {activities.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            No recent activity
          </div>
        ) : (
          activities.map((activity) => (
            <div key={activity.id} className="flex items-center gap-4 p-4 hover:bg-muted/50 transition-colors">
              <Avatar className="h-10 w-10">
                <AvatarFallback className="bg-primary/10 text-primary text-sm">
                  {activity.user?.split(" ").map((n) => n[0]).join("").toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{activity.user}</p>
                <p className="text-xs text-muted-foreground">{activity.description}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold">{activity.amount}</p>
                <p className="text-xs text-muted-foreground">{activity.time}</p>
              </div>
              <Badge variant="outline" className={cn("capitalize", typeStyles[activity.type])}>
                {activity.type}
              </Badge>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
