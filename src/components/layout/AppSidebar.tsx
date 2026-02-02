import { 
  LayoutDashboard, 
  Users, 
  Package, 
  ShoppingCart, 
  Wallet, 
  CreditCard,
  BarChart3,
  Bell,
  Settings,
  LogOut,
  ChevronDown,
  Building2,
  ShieldCheck,
  ArrowLeftRight,
  HelpCircle,
  User,
  FolderOpen,
  History,
  Tag,
  MapPin,
  Globe,
  ExternalLink,
  Link2,
} from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import { useAdminBadges } from "@/hooks/useAdminBadges";
import { useBranding } from "@/hooks/useBranding";
import { motion } from "framer-motion";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";

// Abstract gradient background component
const AbstractBackground = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
    {/* Gradient Orb 1 - Top Left */}
    <div 
      className="absolute -top-20 -left-16 w-48 h-48 rounded-full animate-float-orb"
      style={{
        background: 'radial-gradient(circle, hsl(0 72% 51% / 0.2) 0%, hsl(0 72% 51% / 0.05) 50%, transparent 70%)',
      }}
    />
    
    {/* Gradient Orb 2 - Bottom Right */}
    <div 
      className="absolute -bottom-24 -right-24 w-64 h-64 rounded-full animate-float-orb"
      style={{
        background: 'radial-gradient(circle, hsl(0 72% 51% / 0.15) 0%, hsl(0 72% 51% / 0.03) 50%, transparent 70%)',
        animationDelay: '-4s',
      }}
    />
    
    {/* Gradient Orb 3 - Middle */}
    <div 
      className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 rounded-full animate-float-orb"
      style={{
        background: 'radial-gradient(circle, hsl(0 72% 51% / 0.08) 0%, transparent 60%)',
        animationDelay: '-2s',
      }}
    />
    
    {/* Subtle line pattern */}
    <div 
      className="absolute inset-0 opacity-[0.015]" 
      style={{
        backgroundImage: 'repeating-linear-gradient(45deg, currentColor 0, currentColor 1px, transparent 0, transparent 50%)',
        backgroundSize: '16px 16px'
      }} 
    />
  </div>
);

// Badge types for navigation items
type BadgeType = "orders" | "resellers" | "kyc" | "payouts" | "support" | "notifications";

interface NavSubItem {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: BadgeType;
}

interface NavItem {
  title: string;
  url?: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: BadgeType;
  items?: NavSubItem[];
}

const adminNav: NavItem[] = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { 
    title: "Users", 
    icon: Users,
    items: [
      { title: "Resellers", url: "/users/resellers", icon: Users, badge: "resellers" },
      { title: "KYC Verification", url: "/kyc-verification", icon: ShieldCheck, badge: "kyc" },
    ]
  },
  { 
    title: "Products", 
    icon: Package,
    items: [
      { title: "All Products", url: "/courses", icon: Package },
      { title: "Categories", url: "/categories", icon: FolderOpen },
      { title: "Tags", url: "/tags", icon: Tag },
    ]
  },
  { title: "Orders", url: "/orders", icon: ShoppingCart, badge: "orders" },
  { title: "Commissions", url: "/commissions", icon: Wallet },
  { 
    title: "Payouts", 
    icon: CreditCard,
    items: [
      { title: "Payout Requests", url: "/payouts", icon: CreditCard, badge: "payouts" },
      { title: "Transactions", url: "/transactions", icon: ArrowLeftRight },
    ]
  },
  { 
    title: "Analytics", 
    icon: BarChart3,
    items: [
      { title: "Reports", url: "/reports", icon: BarChart3 },
      { title: "Sales Geography", url: "/analytics/geography", icon: MapPin },
      { title: "Referral Tracking", url: "/analytics/referrals", icon: Link2 },
    ]
  },
  { 
    title: "Website", 
    icon: Globe,
    items: [
      { title: "View Website", url: "/website", icon: ExternalLink },
      { title: "Edit Content", url: "/settings?tab=website", icon: Settings },
    ]
  },
  { title: "Notifications", url: "/notifications", icon: Bell, badge: "notifications" as BadgeType },
  { title: "Support", url: "/support", icon: HelpCircle, badge: "support" as BadgeType },
  {
    title: "Settings", 
    icon: Settings,
    items: [
      { title: "General", url: "/settings", icon: Settings },
      { title: "Audit Logs", url: "/audit-logs", icon: History },
    ]
  },
];

const resellerNav: NavItem[] = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Products", url: "/products", icon: Package },
  { title: "My Sales", url: "/my-sales", icon: ShoppingCart },
  { title: "My Commissions", url: "/commissions", icon: Wallet },
  { title: "My Referrals", url: "/profile?tab=referrals", icon: Link2 },
  { title: "Payouts", url: "/payouts", icon: CreditCard },
  { title: "Support", url: "/support", icon: HelpCircle },
];

const financeNav: NavItem[] = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Orders", url: "/orders", icon: ShoppingCart },
  { title: "Commissions", url: "/commissions", icon: Wallet },
  { title: "Payouts", url: "/payouts", icon: CreditCard },
  { title: "Reports", url: "/reports", icon: BarChart3 },
];

// Badge component for sidebar items
function SidebarBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  
  return (
    <Badge 
      variant="destructive" 
      className="h-5 min-w-[20px] px-1.5 text-xs relative z-10 animate-pulse"
    >
      {count > 99 ? "99+" : count}
    </Badge>
  );
}

export function AppSidebar() {
  const { profile, role, signOut, isAdmin, isReseller, isFinance } = useAuth();
  const location = useLocation();
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const { badges } = useAdminBadges();
  const { data: branding } = useBranding();

  // Get navigation based on role
  const getNavItems = (): NavItem[] => {
    if (isAdmin) return adminNav;
    if (isFinance) return financeNav;
    return resellerNav;
  };

  const navItems = getNavItems();

  // Get badge count for a specific badge type
  const getBadgeCount = (badgeType?: BadgeType): number => {
    if (!badgeType || !isAdmin) return 0;
    return badges[badgeType] || 0;
  };

  // Check if any sub-items have badges
  const getParentBadgeCount = (items?: NavSubItem[]): number => {
    if (!items || !isAdmin) return 0;
    return items.reduce((total, item) => total + getBadgeCount(item.badge), 0);
  };

  const getRoleBadge = () => {
    switch (role) {
      case "super_admin": return "Super Admin";
      case "finance": return "Finance";
      case "support": return "Support";
      default: return "Reseller";
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const isActive = (url: string) => location.pathname === url;
  const hasActiveChild = (items: NavSubItem[]) => items.some(item => isActive(item.url));

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      {/* Abstract gradient background */}
      <AbstractBackground />
      
      <SidebarHeader className="border-b border-sidebar-border p-4 relative z-10">
        <div className="flex items-center gap-3">
          {branding?.logoUrl ? (
            <img 
              src={branding.logoUrl} 
              alt={branding.businessName} 
              className="w-9 h-9 rounded-lg object-cover"
            />
          ) : (
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-glow-sm">
              <Building2 className="w-5 h-5 text-sidebar-primary-foreground" />
            </div>
          )}
          {!collapsed && (
            <div className="flex flex-col">
              <span className="font-semibold text-sidebar-foreground">{branding?.businessName || "Technosters"}</span>
              <span className="text-xs text-sidebar-foreground/60">{branding?.tagline || "Partner Portal"}</span>
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2 py-4 relative z-10">
        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/50 text-xs uppercase tracking-wider mb-3">
            {!collapsed && "Navigation"}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1.5">
              {navItems.map((item) => (
                item.items ? (
                  <Collapsible 
                    key={item.title} 
                    defaultOpen={hasActiveChild(item.items)}
                    className="group/collapsible"
                  >
                    <SidebarMenuItem>
                      <CollapsibleTrigger asChild>
                        <SidebarMenuButton
                          className={cn(
                            "group/item w-full justify-between py-2.5 px-3 rounded-lg",
                            "transition-all duration-300 ease-out",
                            "hover:bg-sidebar-accent/80 hover:scale-[1.02]",
                            "hover:shadow-[0_0_20px_hsl(0_72%_51%/0.15)]",
                            "relative overflow-hidden",
                            hasActiveChild(item.items) && "bg-gradient-to-r from-primary/15 to-transparent"
                          )}
                        >
                          {/* Hover gradient overlay */}
                          <div className="absolute inset-0 bg-gradient-to-r from-primary/10 to-transparent opacity-0 group-hover/item:opacity-100 transition-opacity duration-300 pointer-events-none" />
                          
                          <div className="flex items-center gap-3 relative z-10">
                            <item.icon className={cn(
                              "h-4 w-4 transition-all duration-300",
                              "group-hover/item:scale-110 group-hover/item:rotate-3",
                              "group-hover/item:text-primary",
                              hasActiveChild(item.items) && "text-primary"
                            )} />
                            {!collapsed && <span>{item.title}</span>}
                          </div>
                          <div className="flex items-center gap-2 relative z-10">
                            {!collapsed && <SidebarBadge count={getParentBadgeCount(item.items)} />}
                            {!collapsed && (
                              <ChevronDown className="h-4 w-4 transition-transform duration-300 group-data-[state=open]/collapsible:rotate-180" />
                            )}
                          </div>
                        </SidebarMenuButton>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <SidebarMenuSub className="mt-1.5 space-y-1">
                          {item.items.map((subItem) => (
                            <SidebarMenuSubItem key={subItem.title}>
                              <SidebarMenuSubButton
                                asChild
                                className={cn(
                                  "group/subitem py-2 px-3 rounded-md transition-all duration-300",
                                  "hover:bg-sidebar-accent/70 hover:scale-[1.01]",
                                  "relative overflow-hidden",
                                  isActive(subItem.url) && "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                                )}
                              >
                                <NavLink to={subItem.url} className="relative flex items-center justify-between w-full">
                                  <div className="flex items-center gap-2">
                                    {/* Active indicator */}
                                    {isActive(subItem.url) && (
                                      <motion.div 
                                        className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-primary rounded-r-full"
                                        animate={{ 
                                          boxShadow: [
                                            "0 0 6px hsl(0 72% 51% / 0.4)",
                                            "0 0 12px hsl(0 72% 51% / 0.7)",
                                            "0 0 6px hsl(0 72% 51% / 0.4)"
                                          ]
                                        }}
                                        transition={{ duration: 2, repeat: Infinity }}
                                      />
                                    )}
                                    <subItem.icon className={cn(
                                      "h-4 w-4 transition-all duration-300",
                                      "group-hover/subitem:scale-105 group-hover/subitem:text-primary",
                                      isActive(subItem.url) && "text-primary"
                                    )} />
                                    <span>{subItem.title}</span>
                                  </div>
                                  <SidebarBadge count={getBadgeCount(subItem.badge)} />
                                </NavLink>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          ))}
                        </SidebarMenuSub>
                      </CollapsibleContent>
                    </SidebarMenuItem>
                  </Collapsible>
                ) : (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      className={cn(
                        "group/item py-2.5 px-3 rounded-lg",
                        "transition-all duration-300 ease-out",
                        "hover:bg-sidebar-accent/80 hover:scale-[1.02]",
                        "hover:shadow-[0_0_20px_hsl(0_72%_51%/0.15)]",
                        "relative overflow-hidden",
                        isActive(item.url!) && "bg-gradient-to-r from-primary/20 to-transparent shadow-glow-sm"
                      )}
                    >
                      <NavLink to={item.url!} className="flex items-center justify-between w-full relative">
                        {/* Hover gradient overlay */}
                        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 to-transparent opacity-0 group-hover/item:opacity-100 transition-opacity duration-300 pointer-events-none" />
                        
                        {/* Active pulsing indicator */}
                        {isActive(item.url!) && (
                          <motion.div 
                            className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-primary rounded-r-full"
                            animate={{ 
                              boxShadow: [
                                "0 0 8px hsl(0 72% 51% / 0.5)",
                                "0 0 15px hsl(0 72% 51% / 0.8)",
                                "0 0 8px hsl(0 72% 51% / 0.5)"
                              ]
                            }}
                            transition={{ duration: 2, repeat: Infinity }}
                          />
                        )}
                        
                        <div className="flex items-center gap-3 relative z-10">
                          <item.icon className={cn(
                            "h-4 w-4 transition-all duration-300",
                            "group-hover/item:scale-110 group-hover/item:rotate-3",
                            "group-hover/item:text-primary",
                            isActive(item.url!) && "text-primary"
                          )} />
                          {!collapsed && <span>{item.title}</span>}
                        </div>
                        {!collapsed && <SidebarBadge count={getBadgeCount(item.badge)} />}
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-3 relative z-10">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className={cn(
              "group/user flex items-center gap-3 w-full p-2.5 rounded-lg",
              "transition-all duration-300",
              "hover:bg-sidebar-accent/80 hover:scale-[1.01]",
              "hover:shadow-[0_0_15px_hsl(0_72%_51%/0.1)]"
            )}>
              <Avatar className="h-9 w-9 ring-2 ring-primary/20 group-hover/user:ring-primary/40 transition-all duration-300">
                <AvatarImage src={profile?.avatar_url || ""} />
                <AvatarFallback className="bg-gradient-to-br from-primary to-primary/80 text-sidebar-primary-foreground text-sm">
                  {profile?.full_name ? getInitials(profile.full_name) : "U"}
                </AvatarFallback>
              </Avatar>
              {!collapsed && (
                <div className="flex-1 text-left">
                  <p className="text-sm font-medium text-sidebar-foreground truncate">
                    {profile?.full_name || "User"}
                  </p>
                  <p className="text-xs text-sidebar-foreground/60">{getRoleBadge()}</p>
                </div>
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <div className="px-2 py-1.5">
              <p className="text-sm font-medium">{profile?.full_name}</p>
              <p className="text-xs text-muted-foreground">{profile?.email}</p>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <NavLink to="/profile" className="cursor-pointer">
                <User className="mr-2 h-4 w-4" />
                My Profile
              </NavLink>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <NavLink to="/settings" className="cursor-pointer">
                <Settings className="mr-2 h-4 w-4" />
                Settings
              </NavLink>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={signOut} className="cursor-pointer text-destructive focus:text-destructive">
              <LogOut className="mr-2 h-4 w-4" />
              Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
