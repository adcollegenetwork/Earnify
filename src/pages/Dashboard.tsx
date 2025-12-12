import { useAuth } from "@/lib/auth";
import { AppLayout } from "@/components/layout/AppLayout";
import { KPICard } from "@/components/dashboard/KPICard";
import { RevenueChart } from "@/components/dashboard/RevenueChart";
import { RecentActivity } from "@/components/dashboard/RecentActivity";
import { TopPerformers } from "@/components/dashboard/TopPerformers";
import { 
  IndianRupee, 
  ShoppingCart, 
  Users, 
  Wallet,
  TrendingUp,
  CreditCard
} from "lucide-react";

export default function Dashboard() {
  const { profile, role, isAdmin, isManager, isReseller } = useAuth();

  return (
    <AppLayout 
      title={`Welcome back, ${profile?.full_name?.split(" ")[0] || "User"}!`}
      description="Here's what's happening with your partner network today."
    >
      <div className="space-y-6 animate-fade-in">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard
            title="Total Revenue"
            value="₹52,45,000"
            change={12.5}
            icon={<IndianRupee className="h-5 w-5 text-primary" />}
            iconBg="bg-primary/10"
          />
          <KPICard
            title="Total Sales"
            value="1,284"
            change={8.2}
            icon={<ShoppingCart className="h-5 w-5 text-success" />}
            iconBg="bg-success/10"
          />
          {(isAdmin || isManager) && (
            <KPICard
              title="Active Resellers"
              value="156"
              change={5.1}
              icon={<Users className="h-5 w-5 text-info" />}
              iconBg="bg-info/10"
            />
          )}
          {isReseller && (
            <KPICard
              title="My Wallet"
              value="₹12,500"
              change={15.3}
              icon={<Wallet className="h-5 w-5 text-info" />}
              iconBg="bg-info/10"
            />
          )}
          <KPICard
            title={isReseller ? "My Commission" : "Commission Paid"}
            value="₹5,24,500"
            change={18.7}
            icon={<CreditCard className="h-5 w-5 text-warning" />}
            iconBg="bg-warning/10"
          />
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
