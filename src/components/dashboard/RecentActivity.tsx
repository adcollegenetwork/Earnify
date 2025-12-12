import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface Activity {
  id: string;
  type: "sale" | "payout" | "commission" | "refund";
  description: string;
  amount?: string;
  user?: string;
  time: string;
}

const mockActivities: Activity[] = [
  {
    id: "1",
    type: "sale",
    description: "New course sale",
    amount: "₹4,999",
    user: "Rahul Kumar",
    time: "2 min ago",
  },
  {
    id: "2",
    type: "commission",
    description: "Commission approved",
    amount: "₹500",
    user: "Priya Singh",
    time: "15 min ago",
  },
  {
    id: "3",
    type: "payout",
    description: "Payout processed",
    amount: "₹12,500",
    user: "Amit Sharma",
    time: "1 hour ago",
  },
  {
    id: "4",
    type: "sale",
    description: "New course sale",
    amount: "₹2,999",
    user: "Neha Gupta",
    time: "2 hours ago",
  },
  {
    id: "5",
    type: "refund",
    description: "Refund processed",
    amount: "₹1,499",
    user: "Vikash Yadav",
    time: "3 hours ago",
  },
];

const typeStyles = {
  sale: "badge-success",
  commission: "badge-info",
  payout: "badge-warning",
  refund: "badge-destructive",
};

export function RecentActivity() {
  return (
    <div className="bg-card rounded-xl border border-border">
      <div className="p-5 border-b border-border">
        <h3 className="font-semibold">Recent Activity</h3>
        <p className="text-sm text-muted-foreground mt-0.5">Latest transactions and events</p>
      </div>
      <div className="divide-y divide-border">
        {mockActivities.map((activity) => (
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
        ))}
      </div>
    </div>
  );
}
