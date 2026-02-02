import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { DateRangePicker } from "./DateRangePicker";
import { format, subMonths, startOfMonth, endOfMonth, eachMonthOfInterval, eachWeekOfInterval, eachDayOfInterval, differenceInDays } from "date-fns";
import { DateRange } from "react-day-picker";

interface ChartDataPoint {
  label: string;
  revenue: number;
  commission: number;
}

export function RevenueChartWithFilter() {
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: subMonths(new Date(), 12),
    to: new Date(),
  });

  const { data: chartData = [], isLoading } = useQuery({
    queryKey: ["revenue-chart-data-filtered", dateRange?.from?.toISOString(), dateRange?.to?.toISOString()],
    queryFn: async () => {
      if (!dateRange?.from || !dateRange?.to) return [];

      const daysDiff = differenceInDays(dateRange.to, dateRange.from);
      let intervals: Date[];
      let formatStr: string;

      // Determine granularity based on date range
      if (daysDiff <= 14) {
        // Daily for 2 weeks or less
        intervals = eachDayOfInterval({ start: dateRange.from, end: dateRange.to });
        formatStr = "MMM d";
      } else if (daysDiff <= 90) {
        // Weekly for 3 months or less
        intervals = eachWeekOfInterval({ start: dateRange.from, end: dateRange.to });
        formatStr = "MMM d";
      } else {
        // Monthly for longer periods
        intervals = eachMonthOfInterval({ start: dateRange.from, end: dateRange.to });
        formatStr = "MMM yyyy";
      }

      const dataPoints: ChartDataPoint[] = [];

      for (let i = 0; i < intervals.length; i++) {
        const periodStart = intervals[i];
        const periodEnd = i < intervals.length - 1 
          ? intervals[i + 1] 
          : dateRange.to;

        // Get orders for this period
        const { data: orders } = await supabase
          .from("orders")
          .select("final_amount")
          .eq("payment_status", "completed")
          .gte("created_at", periodStart.toISOString())
          .lt("created_at", periodEnd.toISOString());

        // Get commissions for this period
        const { data: commissions } = await supabase
          .from("commissions")
          .select("commission_amount")
          .gte("created_at", periodStart.toISOString())
          .lt("created_at", periodEnd.toISOString());

        const revenue = orders?.reduce((sum, o) => sum + Number(o.final_amount), 0) || 0;
        const commission = commissions?.reduce((sum, c) => sum + Number(c.commission_amount), 0) || 0;

        dataPoints.push({
          label: format(periodStart, formatStr),
          revenue,
          commission,
        });
      }

      return dataPoints;
    },
    enabled: !!dateRange?.from && !!dateRange?.to,
  });

  // Calculate totals
  const totalRevenue = chartData.reduce((sum, d) => sum + d.revenue, 0);
  const totalCommission = chartData.reduce((sum, d) => sum + d.commission, 0);

  if (isLoading) {
    return (
      <Card className="border-border card-hover">
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base font-semibold">Revenue Overview</CardTitle>
            <p className="text-sm text-muted-foreground">Monthly revenue and commission trends</p>
          </div>
          <Skeleton className="h-10 w-48" />
        </CardHeader>
        <CardContent className="pt-0">
          <Skeleton className="h-[300px] w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border card-hover">
      <CardHeader className="pb-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <CardTitle className="text-base font-semibold">Revenue Overview</CardTitle>
          <p className="text-sm text-muted-foreground">
            {dateRange?.from && dateRange?.to 
              ? `${format(dateRange.from, "MMM d, yyyy")} - ${format(dateRange.to, "MMM d, yyyy")}`
              : "Select a date range"}
          </p>
        </div>
        <DateRangePicker
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
          className="w-auto"
        />
      </CardHeader>
      <CardContent className="pt-0">
        {/* Summary Stats */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="p-3 rounded-lg bg-primary/5 border border-primary/10">
            <p className="text-xs text-muted-foreground">Total Revenue</p>
            <p className="text-lg font-bold text-primary">
              ₹{totalRevenue.toLocaleString("en-IN")}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-success/5 border border-success/10">
            <p className="text-xs text-muted-foreground">Total Commission</p>
            <p className="text-lg font-bold text-success">
              ₹{totalCommission.toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorRevenueFiltered" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorCommissionFiltered" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--success))" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(var(--success))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis 
                dataKey="label" 
                axisLine={false} 
                tickLine={false}
                tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false}
                tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}k`}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: "hsl(var(--card))", 
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)"
                }}
                formatter={(value: number) => [`₹${value.toLocaleString("en-IN")}`, ""]}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                fill="url(#colorRevenueFiltered)"
                name="Revenue"
              />
              <Area
                type="monotone"
                dataKey="commission"
                stroke="hsl(var(--success))"
                strokeWidth={2}
                fill="url(#colorCommissionFiltered)"
                name="Commission"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="flex items-center justify-center gap-6 mt-4">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-primary" />
            <span className="text-sm text-muted-foreground">Revenue</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-success" />
            <span className="text-sm text-muted-foreground">Commission</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
