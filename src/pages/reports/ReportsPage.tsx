import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  TrendingUp,
  IndianRupee,
  ShoppingCart,
  Award,
  Download,
  FileSpreadsheet,
} from "lucide-react";
import { format, subDays } from "date-fns";
import { toast } from "sonner";

const COLORS = ["hsl(var(--primary))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];

export default function ReportsPage() {
  const [dateRange, setDateRange] = useState("30days");

  // Calculate date range filter
  const getDateRange = () => {
    const now = new Date();
    switch (dateRange) {
      case "7days":
        return subDays(now, 7);
      case "30days":
        return subDays(now, 30);
      case "thisMonth":
        return new Date(now.getFullYear(), now.getMonth(), 1);
      case "lastMonth":
        return new Date(now.getFullYear(), now.getMonth() - 1, 1);
      default:
        return subDays(now, 30);
    }
  };

  const getDateRangeEnd = () => {
    const now = new Date();
    if (dateRange === "lastMonth") {
      return new Date(now.getFullYear(), now.getMonth(), 0); // Last day of previous month
    }
    return now;
  };

  const startDate = getDateRange();
  const endDate = getDateRangeEnd();

  const { data: ordersData = [] } = useQuery({
    queryKey: ["orders-report", dateRange],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .gte("created_at", startDate.toISOString())
        .lte("created_at", endDate.toISOString())
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: commissionsData = [] } = useQuery({
    queryKey: ["commissions-report", dateRange],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("commissions")
        .select("*")
        .gte("created_at", startDate.toISOString())
        .lte("created_at", endDate.toISOString())
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: coursesData = [] } = useQuery({
    queryKey: ["courses-report"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("courses")
        .select("*")
        .eq("is_active", true);
      if (error) throw error;
      return data;
    },
  });

  // Calculate stats
  const totalRevenue = ordersData
    .filter((o) => o.payment_status === "completed")
    .reduce((sum, o) => sum + Number(o.final_amount), 0);
  
  const totalCommissions = commissionsData.reduce(
    (sum, c) => sum + Number(c.commission_amount),
    0
  );

  const totalOrders = ordersData.length;
  const completedOrders = ordersData.filter((o) => o.payment_status === "completed").length;

  // Sales by day chart data
  const salesByDay = Array.from({ length: 7 }, (_, i) => {
    const date = subDays(new Date(), 6 - i);
    const dayOrders = ordersData.filter(
      (o) =>
        format(new Date(o.created_at), "yyyy-MM-dd") === format(date, "yyyy-MM-dd")
    );
    return {
      name: format(date, "EEE"),
      sales: dayOrders.reduce((sum, o) => sum + Number(o.final_amount), 0),
      orders: dayOrders.length,
    };
  });

  // Commission status chart data
  const commissionByStatus = [
    { name: "Pending", value: commissionsData.filter((c) => c.status === "pending").length },
    { name: "Approved", value: commissionsData.filter((c) => c.status === "approved").length },
    { name: "Paid", value: commissionsData.filter((c) => c.status === "paid").length },
  ].filter((d) => d.value > 0);

  // Course sales data
  const courseSales = coursesData.map((course) => {
    const courseOrders = ordersData.filter((o) => o.course_id === course.id);
    return {
      name: course.name.length > 15 ? course.name.substring(0, 15) + "..." : course.name,
      sales: courseOrders.reduce((sum, o) => sum + Number(o.final_amount), 0),
      orders: courseOrders.length,
    };
  }).sort((a, b) => b.sales - a.sales).slice(0, 5);

  // Export functions
  const exportToCSV = (data: any[], filename: string) => {
    if (data.length === 0) {
      toast.error("No data to export");
      return;
    }

    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(","),
      ...data.map(row => 
        headers.map(header => {
          const value = row[header];
          // Handle values that might contain commas or quotes
          if (typeof value === "string" && (value.includes(",") || value.includes('"'))) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          return value ?? "";
        }).join(",")
      )
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `${filename}_${format(new Date(), "yyyy-MM-dd")}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`${filename} exported successfully`);
  };

  const exportOrders = () => {
    const exportData = ordersData.map(o => ({
      order_number: o.order_number,
      customer_name: o.customer_name,
      customer_email: o.customer_email,
      amount: o.final_amount,
      payment_status: o.payment_status,
      order_status: o.order_status,
      created_at: format(new Date(o.created_at), "yyyy-MM-dd HH:mm"),
    }));
    exportToCSV(exportData, "orders_report");
  };

  const exportCommissions = () => {
    const exportData = commissionsData.map(c => ({
      order_id: c.order_id,
      gross_amount: c.gross_amount,
      commission_rate: c.commission_rate,
      commission_amount: c.commission_amount,
      commission_type: c.commission_type,
      status: c.status,
      created_at: format(new Date(c.created_at), "yyyy-MM-dd HH:mm"),
    }));
    exportToCSV(exportData, "commissions_report");
  };

  return (
    <AppLayout
      title="Reports & Analytics"
      description="View sales, commissions, and performance reports"
    >
      <div className="space-y-6">
        {/* Date Range Filter & Export Buttons */}
        <div className="flex flex-col sm:flex-row justify-between gap-4">
          <div className="flex gap-2">
            <Button variant="outline" onClick={exportOrders}>
              <FileSpreadsheet className="h-4 w-4 mr-2" />
              Export Orders
            </Button>
            <Button variant="outline" onClick={exportCommissions}>
              <Download className="h-4 w-4 mr-2" />
              Export Commissions
            </Button>
          </div>
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7days">Last 7 Days</SelectItem>
              <SelectItem value="30days">Last 30 Days</SelectItem>
              <SelectItem value="thisMonth">This Month</SelectItem>
              <SelectItem value="lastMonth">Last Month</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
              <IndianRupee className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold flex items-center">
                <IndianRupee className="h-5 w-5" />
                {totalRevenue.toLocaleString("en-IN")}
              </div>
              <p className="text-xs text-muted-foreground">
                From {completedOrders} completed orders
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Commissions</CardTitle>
              <Award className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold flex items-center">
                <IndianRupee className="h-5 w-5" />
                {totalCommissions.toLocaleString("en-IN")}
              </div>
              <p className="text-xs text-muted-foreground">
                {commissionsData.length} commission entries
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
              <ShoppingCart className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalOrders}</div>
              <p className="text-xs text-muted-foreground">
                {completedOrders} completed
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Courses</CardTitle>
              <TrendingUp className="h-4 w-4 text-purple-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{coursesData.length}</div>
              <p className="text-xs text-muted-foreground">
                Available for sale
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <Tabs defaultValue="sales" className="space-y-4">
          <TabsList>
            <TabsTrigger value="sales">Sales Trend</TabsTrigger>
            <TabsTrigger value="courses">Course Performance</TabsTrigger>
            <TabsTrigger value="commissions">Commission Status</TabsTrigger>
          </TabsList>

          <TabsContent value="sales">
            <Card>
              <CardHeader>
                <CardTitle>Sales Trend (Last 7 Days)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[350px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={salesByDay}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="name" className="text-xs" />
                      <YAxis className="text-xs" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--background))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "8px",
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="sales"
                        stroke="hsl(var(--primary))"
                        strokeWidth={2}
                        dot={{ fill: "hsl(var(--primary))" }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="courses">
            <Card>
              <CardHeader>
                <CardTitle>Top 5 Courses by Sales</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[350px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={courseSales} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis type="number" className="text-xs" />
                      <YAxis dataKey="name" type="category" width={120} className="text-xs" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--background))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "8px",
                        }}
                      />
                      <Bar dataKey="sales" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="commissions">
            <Card>
              <CardHeader>
                <CardTitle>Commission Status Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[350px] flex items-center justify-center">
                  {commissionByStatus.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={commissionByStatus}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={120}
                          paddingAngle={5}
                          dataKey="value"
                          label={({ name, value }) => `${name}: ${value}`}
                        >
                          {commissionByStatus.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-muted-foreground">No commission data available</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
