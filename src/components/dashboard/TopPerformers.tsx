import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";

interface Performer {
  id: string;
  name: string;
  sales: number;
  target: number;
  revenue: string;
}

const mockPerformers: Performer[] = [
  { id: "1", name: "Rahul Kumar", sales: 45, target: 50, revenue: "₹2,25,000" },
  { id: "2", name: "Priya Singh", sales: 38, target: 40, revenue: "₹1,90,000" },
  { id: "3", name: "Amit Sharma", sales: 32, target: 35, revenue: "₹1,60,000" },
  { id: "4", name: "Neha Gupta", sales: 28, target: 30, revenue: "₹1,40,000" },
  { id: "5", name: "Vikash Yadav", sales: 25, target: 30, revenue: "₹1,25,000" },
];

export function TopPerformers() {
  return (
    <div className="bg-card rounded-xl border border-border">
      <div className="p-5 border-b border-border">
        <h3 className="font-semibold">Top Performers</h3>
        <p className="text-sm text-muted-foreground mt-0.5">Best performing resellers this month</p>
      </div>
      <div className="p-2">
        {mockPerformers.map((performer, index) => (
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
              <p className="text-sm font-semibold">{performer.revenue}</p>
              <p className="text-xs text-muted-foreground">{performer.sales} sales</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
