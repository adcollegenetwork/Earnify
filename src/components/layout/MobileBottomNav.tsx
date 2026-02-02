import { NavLink, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import { useIsMobile } from "@/hooks/use-mobile";
import { motion } from "framer-motion";
import { 
  LayoutDashboard, 
  GraduationCap, 
  ShoppingCart, 
  Wallet,
  User,
  BarChart3,
  Settings,
} from "lucide-react";

const resellerTabs = [
  { title: "Home", url: "/", icon: LayoutDashboard },
  { title: "Products", url: "/products", icon: GraduationCap },
  { title: "Sales", url: "/my-sales", icon: ShoppingCart },
  { title: "Wallet", url: "/payouts", icon: Wallet },
  { title: "Profile", url: "/profile", icon: User },
];

const adminTabs = [
  { title: "Home", url: "/", icon: LayoutDashboard },
  { title: "Orders", url: "/orders", icon: ShoppingCart },
  { title: "Reports", url: "/reports", icon: BarChart3 },
  { title: "Settings", url: "/settings", icon: Settings },
  { title: "Profile", url: "/profile", icon: User },
];

export function MobileBottomNav() {
  const location = useLocation();
  const isMobile = useIsMobile();
  const { isAdmin, isFinance, isReseller } = useAuth();

  // Only show on mobile
  if (!isMobile) return null;

  const tabs = isAdmin || isFinance ? adminTabs : resellerTabs;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-lg border-t border-border safe-area-bottom shadow-lg">
      <div className="flex items-center justify-around h-16 px-1">
        {tabs.map((tab) => {
          const isActive = location.pathname === tab.url || 
            (tab.url !== "/" && location.pathname.startsWith(tab.url));
          
          return (
            <NavLink
              key={tab.url}
              to={tab.url}
              className={cn(
                "relative flex flex-col items-center justify-center flex-1 h-full gap-0.5 transition-all duration-200",
                isActive 
                  ? "text-primary" 
                  : "text-muted-foreground active:text-foreground"
              )}
            >
              {/* Active Indicator */}
              {isActive && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-8 h-1 rounded-full bg-primary"
                  initial={false}
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                />
              )}
              
              {/* Icon Container */}
              <motion.div
                className={cn(
                  "flex items-center justify-center w-10 h-8 rounded-xl transition-colors",
                  isActive ? "bg-primary/10" : "bg-transparent"
                )}
                whileTap={{ scale: 0.9 }}
              >
                <tab.icon className={cn(
                  "h-5 w-5 transition-all",
                  isActive && "text-primary"
                )} />
              </motion.div>
              
              {/* Label */}
              <span className={cn(
                "text-[10px] font-medium transition-all",
                isActive ? "text-primary font-semibold" : "text-muted-foreground"
              )}>
                {tab.title}
              </span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
