import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { TrendingUp, TrendingDown } from "lucide-react";

interface KPICardProps {
  title: string;
  value: string | number;
  change?: number;
  changeLabel?: string;
  icon?: ReactNode;
  iconBg?: string;
  className?: string;
}

export function KPICard({ 
  title, 
  value, 
  change, 
  changeLabel = "vs last month",
  icon,
  iconBg = "bg-primary/10",
  className 
}: KPICardProps) {
  const isPositive = change !== undefined && change >= 0;

  return (
    <div className={cn("kpi-card", className)}>
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <p className="text-2xl font-bold tracking-tight">{value}</p>
          {change !== undefined && (
            <div className={cn("flex items-center gap-1 text-sm", isPositive ? "text-success" : "text-destructive")}>
              {isPositive ? (
                <TrendingUp className="h-4 w-4" />
              ) : (
                <TrendingDown className="h-4 w-4" />
              )}
              <span className="font-medium">{isPositive ? "+" : ""}{change}%</span>
              <span className="text-muted-foreground">{changeLabel}</span>
            </div>
          )}
        </div>
        {icon && (
          <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center", iconBg)}>
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}
