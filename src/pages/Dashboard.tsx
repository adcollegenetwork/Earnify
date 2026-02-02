import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { AppLayout } from "@/components/layout/AppLayout";
import { KPICard } from "@/components/dashboard/KPICard";
import { RevenueChartWithFilter } from "@/components/dashboard/RevenueChartWithFilter";
import { RecentActivity } from "@/components/dashboard/RecentActivity";
import { TopPerformers } from "@/components/dashboard/TopPerformers";
import { QuickActions } from "@/components/dashboard/QuickActions";
import { CommissionCalculator } from "@/components/dashboard/CommissionCalculator";
import { ResellerLeaderboard } from "@/components/dashboard/ResellerLeaderboard";
import { TopReferrersLeaderboard } from "@/components/dashboard/TopReferrersLeaderboard";
import { DashboardCustomizer, useDashboardWidgets, DashboardWidget } from "@/components/dashboard/DashboardCustomizer";
import { KPISkeleton } from "@/components/ui/data-skeleton";
import { 
  IndianRupee, 
  ShoppingCart, 
  Users, 
  Wallet,
  CreditCard
} from "lucide-react";

const DEFAULT_WIDGETS: DashboardWidget[] = [
  { id: "kpi-cards", title: "KPI Cards", description: "Revenue, Sales, Resellers, Commissions", visible: true, order: 0 },
  { id: "quick-actions", title: "Quick Actions", description: "Quick action buttons for common tasks", visible: true, order: 1 },
  { id: "calculator-leaderboard", title: "Calculator & Leaderboard", description: "Commission calculator and leaderboard (Resellers)", visible: true, order: 2 },
  { id: "top-referrers", title: "Top Referrers", description: "Monthly referral leaderboard with prizes", visible: true, order: 3 },
  { id: "revenue-chart", title: "Revenue Chart", description: "Revenue trends with date filter", visible: true, order: 4 },
  { id: "performers", title: "Top Performers / Leaderboard", description: "Top performers or reseller leaderboard", visible: true, order: 5 },
  { id: "recent-activity", title: "Recent Activity", description: "Latest orders and transactions", visible: true, order: 6 },
];

export default function Dashboard() {
  const { profile, user, isAdmin, isReseller } = useAuth();
  const [widgets, setWidgets] = useDashboardWidgets(DEFAULT_WIDGETS);

  const { data: stats, isLoading } = useQuery({
    queryKey: ["dashboard-stats", user?.id],
    queryFn: async () => {
      // Get total revenue from completed orders
      const { data: orders } = await supabase
        .from("orders")
        .select("final_amount, payment_status")
        .eq("payment_status", "completed");

      const totalRevenue = orders?.reduce((sum, o) => sum + Number(o.final_amount), 0) || 0;
      const totalSales = orders?.length || 0;

      // Get active resellers count
      const { data: resellerRoles } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("role", "reseller");

      let activeResellers = 0;
      if (resellerRoles && resellerRoles.length > 0) {
        const { data: activeProfiles } = await supabase
          .from("profiles")
          .select("user_id")
          .in("user_id", resellerRoles.map(r => r.user_id))
          .eq("is_active", true);
        activeResellers = activeProfiles?.length || 0;
      }

      // Get total commissions
      const { data: commissions } = await supabase
        .from("commissions")
        .select("commission_amount, status");

      const totalCommissions = commissions?.reduce((sum, c) => sum + Number(c.commission_amount), 0) || 0;

      // Get wallet balance for reseller
      let walletBalance = 0;
      let myCommission = 0;
      if (isReseller && user?.id) {
        const { data: resellerDetail } = await supabase
          .from("reseller_details")
          .select("wallet_balance, total_earnings")
          .eq("user_id", user.id)
          .maybeSingle();

        walletBalance = Number(resellerDetail?.wallet_balance) || 0;
        myCommission = Number(resellerDetail?.total_earnings) || 0;
      }

      return {
        totalRevenue,
        totalSales,
        activeResellers,
        totalCommissions,
        walletBalance,
        myCommission,
      };
    },
    enabled: !!user,
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const isWidgetVisible = (id: string) => {
    const widget = widgets.find(w => w.id === id);
    return widget?.visible ?? true;
  };

  const getWidgetOrder = (id: string) => {
    const widget = widgets.find(w => w.id === id);
    return widget?.order ?? 0;
  };

  // Sort widgets by order for rendering
  const sortedWidgetIds = widgets
    .filter(w => w.visible)
    .sort((a, b) => a.order - b.order)
    .map(w => w.id);

  const renderWidget = (widgetId: string) => {
    switch (widgetId) {
      case "kpi-cards":
        return (
          <div key="kpi-cards">
            {isLoading ? (
              <KPISkeleton count={4} />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <KPICard
                  title="Total Revenue"
                  value={formatCurrency(stats?.totalRevenue || 0)}
                  icon={<IndianRupee className="h-5 w-5 text-primary" />}
                  iconBg="bg-primary/10"
                  animationDelay={0}
                />
                <KPICard
                  title="Total Sales"
                  value={(stats?.totalSales || 0).toLocaleString("en-IN")}
                  icon={<ShoppingCart className="h-5 w-5 text-success" />}
                  iconBg="bg-success/10"
                  animationDelay={0.1}
                />
                {isAdmin && (
                  <KPICard
                    title="Active Resellers"
                    value={(stats?.activeResellers || 0).toLocaleString("en-IN")}
                    icon={<Users className="h-5 w-5 text-info" />}
                    iconBg="bg-info/10"
                    animationDelay={0.2}
                  />
                )}
                {isReseller && (
                  <KPICard
                    title="My Wallet"
                    value={formatCurrency(stats?.walletBalance || 0)}
                    icon={<Wallet className="h-5 w-5 text-info" />}
                    iconBg="bg-info/10"
                    animationDelay={0.2}
                  />
                )}
                <KPICard
                  title={isReseller ? "My Earnings" : "Commission Paid"}
                  value={formatCurrency(isReseller ? (stats?.myCommission || 0) : (stats?.totalCommissions || 0))}
                  icon={<CreditCard className="h-5 w-5 text-warning" />}
                  iconBg="bg-warning/10"
                  animationDelay={0.3}
                />
              </div>
            )}
          </div>
        );

      case "quick-actions":
        return <QuickActions key="quick-actions" />;

      case "calculator-leaderboard":
        if (!isReseller) return null;
        return (
          <div key="calculator-leaderboard" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <CommissionCalculator />
            <ResellerLeaderboard />
          </div>
        );

      case "top-referrers":
        return <TopReferrersLeaderboard key="top-referrers" />;

      case "revenue-chart":
        return (
          <div key="revenue-chart" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <RevenueChartWithFilter />
            </div>
            {isWidgetVisible("performers") && (
              <div className="lg:col-span-1">
                {isAdmin ? <ResellerLeaderboard /> : <TopPerformers />}
              </div>
            )}
          </div>
        );

      case "performers":
        // Rendered together with revenue-chart for layout purposes
        if (isWidgetVisible("revenue-chart")) return null;
        return (
          <div key="performers">
            {isAdmin ? <ResellerLeaderboard /> : <TopPerformers />}
          </div>
        );

      case "recent-activity":
        return <RecentActivity key="recent-activity" />;

      default:
        return null;
    }
  };

  return (
    <AppLayout 
      title={`Welcome back, ${profile?.full_name?.split(" ")[0] || "User"}!`}
      description="Here's what's happening with your partner network today."
      headerActions={
        <DashboardCustomizer 
          widgets={widgets} 
          onWidgetsChange={setWidgets} 
        />
      }
    >
      <div className="space-y-6 animate-fade-in">
        {sortedWidgetIds.map(widgetId => renderWidget(widgetId))}
      </div>
    </AppLayout>
  );
}
