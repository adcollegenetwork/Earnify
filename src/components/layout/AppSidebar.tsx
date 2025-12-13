import { 
  LayoutDashboard, 
  Users, 
  GraduationCap, 
  ShoppingCart, 
  Wallet, 
  CreditCard,
  BarChart3,
  Megaphone,
  Bell,
  Settings,
  LogOut,
  ChevronDown,
  UserCog,
  Building2,
  Shield,
  FileCheck,
  ArrowLeftRight,
  HelpCircle,
  User,
  FolderOpen,
} from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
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

const adminNav = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { 
    title: "Users", 
    icon: Users,
    items: [
      { title: "Managers", url: "/users/managers", icon: UserCog },
      { title: "Resellers", url: "/users/resellers", icon: Users },
    ]
  },
  { 
    title: "Courses", 
    icon: GraduationCap,
    items: [
      { title: "All Courses", url: "/courses", icon: GraduationCap },
      { title: "Categories", url: "/categories", icon: FolderOpen },
    ]
  },
  { title: "Orders", url: "/orders", icon: ShoppingCart },
  { 
    title: "Commissions", 
    icon: Wallet,
    items: [
      { title: "All Commissions", url: "/commissions", icon: Wallet },
      { title: "Commission Rules", url: "/commission-rules", icon: Settings },
    ]
  },
  { 
    title: "Payouts", 
    icon: CreditCard,
    items: [
      { title: "Payout Requests", url: "/payouts", icon: CreditCard },
      { title: "Transactions", url: "/transactions", icon: ArrowLeftRight },
    ]
  },
  { 
    title: "KYC", 
    icon: Shield,
    items: [
      { title: "Verifications", url: "/kyc", icon: FileCheck },
      { title: "Bank Accounts", url: "/bank-accounts", icon: CreditCard },
    ]
  },
  { title: "Reports", url: "/reports", icon: BarChart3 },
  { title: "Marketing", url: "/marketing", icon: Megaphone },
  { title: "Notifications", url: "/notifications", icon: Bell },
  { title: "Support", url: "/support", icon: HelpCircle },
  { title: "Settings", url: "/settings", icon: Settings },
];

const managerNav = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "My Resellers", url: "/users/resellers", icon: Users },
  { title: "Orders", url: "/orders", icon: ShoppingCart },
  { title: "Commissions", url: "/commissions", icon: Wallet },
  { title: "Reports", url: "/reports", icon: BarChart3 },
];

const resellerNav = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Products", url: "/products", icon: GraduationCap },
  { title: "My Sales", url: "/my-sales", icon: ShoppingCart },
  { title: "Payouts", url: "/payouts", icon: CreditCard },
  { title: "KYC", url: "/kyc", icon: Shield },
  { title: "Bank Accounts", url: "/bank-accounts", icon: CreditCard },
  { title: "Marketing", url: "/marketing", icon: Megaphone },
  { title: "Support", url: "/support", icon: HelpCircle },
];

const financeNav = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Orders", url: "/orders", icon: ShoppingCart },
  { title: "Commissions", url: "/commissions", icon: Wallet },
  { title: "Payouts", url: "/payouts", icon: CreditCard },
  { title: "Reports", url: "/reports", icon: BarChart3 },
];

export function AppSidebar() {
  const { profile, role, signOut, isAdmin, isManager, isReseller, isFinance } = useAuth();
  const location = useLocation();
  const { state } = useSidebar();
  const collapsed = state === "collapsed";

  // Get navigation based on role
  const getNavItems = () => {
    if (isAdmin) return adminNav;
    if (isManager) return managerNav;
    if (isFinance) return financeNav;
    return resellerNav;
  };

  const navItems = getNavItems();

  const getRoleBadge = () => {
    switch (role) {
      case "super_admin": return "Super Admin";
      case "manager": return "Manager";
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

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader className="border-b border-sidebar-border p-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-sidebar-primary flex items-center justify-center">
            <Building2 className="w-5 h-5 text-sidebar-primary-foreground" />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="font-semibold text-sidebar-foreground">Technosters</span>
              <span className="text-xs text-sidebar-foreground/60">Partner Portal</span>
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2 py-4">
        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/50 text-xs uppercase tracking-wider mb-2">
            {!collapsed && "Navigation"}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                item.items ? (
                  <Collapsible key={item.title} defaultOpen className="group/collapsible">
                    <SidebarMenuItem>
                      <CollapsibleTrigger asChild>
                        <SidebarMenuButton
                          className={cn(
                            "w-full justify-between hover:bg-sidebar-accent transition-colors",
                          )}
                        >
                          <div className="flex items-center gap-3">
                            <item.icon className="h-4 w-4" />
                            {!collapsed && <span>{item.title}</span>}
                          </div>
                          {!collapsed && (
                            <ChevronDown className="h-4 w-4 transition-transform group-data-[state=open]/collapsible:rotate-180" />
                          )}
                        </SidebarMenuButton>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <SidebarMenuSub>
                          {item.items.map((subItem) => (
                            <SidebarMenuSubItem key={subItem.title}>
                              <SidebarMenuSubButton
                                asChild
                                className={cn(
                                  location.pathname === subItem.url && "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                                )}
                              >
                                <NavLink to={subItem.url}>
                                  <subItem.icon className="h-4 w-4" />
                                  <span>{subItem.title}</span>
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
                        "hover:bg-sidebar-accent transition-colors",
                        location.pathname === item.url && "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                      )}
                    >
                      <NavLink to={item.url}>
                        <item.icon className="h-4 w-4" />
                        {!collapsed && <span>{item.title}</span>}
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-3 w-full p-2 rounded-lg hover:bg-sidebar-accent transition-colors">
              <Avatar className="h-9 w-9">
                <AvatarImage src={profile?.avatar_url || ""} />
                <AvatarFallback className="bg-sidebar-primary text-sidebar-primary-foreground text-sm">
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
