import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { AppLayout } from "@/components/layout/AppLayout";
import { KPICard } from "@/components/dashboard/KPICard";
import { RevenueChart } from "@/components/dashboard/RevenueChart";
import { RecentActivity } from "@/components/dashboard/RecentActivity";
import { TopPerformers } from "@/components/dashboard/TopPerformers";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  IndianRupee, 
  ShoppingCart, 
  Users, 
  Wallet,
  CreditCard
} from "lucide-react";

export default function Dashboard() {
  const { profile, user, isAdmin, isManager, isReseller } = useAuth();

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

  return (
    <AppLayout 
      title={`Welcome back, ${profile?.full_name?.split(" ")[0] || "User"}!`}
      description="Here's what's happening with your partner network today."
    >
      <div className="space-y-6 animate-fade-in">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {isLoading ? (
            <>
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="kpi-card">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-8 w-32" />
                      <Skeleton className="h-4 w-20" />
                    </div>
                    <Skeleton className="h-11 w-11 rounded-xl" />
                  </div>
                </div>
              ))}
            </>
          ) : (
            <>
              <KPICard
                title="Total Revenue"
                value={formatCurrency(stats?.totalRevenue || 0)}
                icon={<IndianRupee className="h-5 w-5 text-primary" />}
                iconBg="bg-primary/10"
              />
              <KPICard
                title="Total Sales"
                value={(stats?.totalSales || 0).toLocaleString("en-IN")}
                icon={<ShoppingCart className="h-5 w-5 text-success" />}
                iconBg="bg-success/10"
              />
              {(isAdmin || isManager) && (
                <KPICard
                  title="Active Resellers"
                  value={(stats?.activeResellers || 0).toLocaleString("en-IN")}
                  icon={<Users className="h-5 w-5 text-info" />}
                  iconBg="bg-info/10"
                />
              )}
              {isReseller && (
                <KPICard
                  title="My Wallet"
                  value={formatCurrency(stats?.walletBalance || 0)}
                  icon={<Wallet className="h-5 w-5 text-info" />}
                  iconBg="bg-info/10"
                />
              )}
              <KPICard
                title={isReseller ? "My Earnings" : "Commission Paid"}
                value={formatCurrency(isReseller ? (stats?.myCommission || 0) : (stats?.totalCommissions || 0))}
                icon={<CreditCard className="h-5 w-5 text-warning" />}
                iconBg="bg-warning/10"
              />
            </>
          )}
        </div>

        {/* Charts and Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <RevenueChart />
          </div>
          <div className="lg:col-span-1">
            <TopPerformers />
          </div>
        </div>

        {/* Recent Activity */}
        <RecentActivity />
      </div>
    </AppLayout>
  );
}
