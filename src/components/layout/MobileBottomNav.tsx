import { NavLink, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import { useIsMobile } from "@/hooks/use-mobile";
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
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-background border-t border-border safe-area-bottom">
      <div className="flex items-center justify-around h-16">
        {tabs.map((tab) => {
          const isActive = location.pathname === tab.url;
          return (
            <NavLink
              key={tab.url}
              to={tab.url}
              className={cn(
                "flex flex-col items-center justify-center flex-1 h-full gap-1 transition-colors",
                isActive 
                  ? "text-primary" 
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <tab.icon className={cn(
                "h-5 w-5 transition-transform",
                isActive && "scale-110"
              )} />
              <span className={cn(
                "text-xs font-medium",
                isActive && "font-semibold"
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
