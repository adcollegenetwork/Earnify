import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { TrendingUp, TrendingDown } from "lucide-react";
import { motion } from "framer-motion";

interface KPICardProps {
  title: string;
  value: string | number;
  change?: number;
  changeLabel?: string;
  icon?: ReactNode;
  iconBg?: string;
  className?: string;
  animationDelay?: number;
}

export function KPICard({ 
  title, 
  value, 
  change, 
  changeLabel = "vs last month",
  icon,
  iconBg = "bg-primary/10",
  className,
  animationDelay = 0,
}: KPICardProps) {
  const isPositive = change !== undefined && change >= 0;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ 
        delay: animationDelay, 
        duration: 0.4, 
        ease: "easeOut" 
      }}
      className={cn(
        "kpi-card relative overflow-hidden group",
        "transition-all duration-300 ease-out",
        "hover:scale-[1.02] hover:shadow-glow-sm",
        className
      )}
    >
      {/* Gradient accent line at top */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-primary/70 to-transparent" />
      
      {/* Hover gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
      
      <div className="flex items-start justify-between relative z-10">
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
          <div className={cn(
            "w-11 h-11 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110",
            iconBg
          )}>
            {icon}
          </div>
        )}
      </div>
    </motion.div>
  );
}
