import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import {
  MapPin,
  TrendingUp,
  Users,
  IndianRupee,
  Search,
  Trophy,
  Medal,
  Award,
} from "lucide-react";
import { cn } from "@/lib/utils";

const INDIAN_STATES = [
  "All States",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

const CHART_COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--success))",
  "hsl(var(--info))",
  "hsl(var(--warning))",
  "hsl(var(--destructive))",
];

interface ResellerGeoData {
  user_id: string;
  full_name: string;
  avatar_url: string | null;
  email: string;
  state: string | null;
  pincode: string | null;
  total_sales: number;
  sales_count: number;
}

export default function SalesGeographyPage() {
  const [stateFilter, setStateFilter] = useState("All States");
  const [pincodeSearch, setPincodeSearch] = useState("");
  const [topFilter, setTopFilter] = useState("all");

  const { data: geographyData = [], isLoading } = useQuery({
    queryKey: ["sales-geography"],
    queryFn: async () => {
      // Get reseller details with state and pincode
      const { data: resellerDetails, error: detailsError } = await supabase
        .from("reseller_details")
        .select("user_id, state, pincode, total_sales, sales_count")
        .order("total_sales", { ascending: false });

      if (detailsError) throw detailsError;
      if (!resellerDetails || resellerDetails.length === 0) return [];

      // Get profiles for names and avatars
      const userIds = resellerDetails.map((r) => r.user_id);
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, full_name, avatar_url, email")
        .in("user_id", userIds);

      const profileMap: Record<string, any> = {};
      profiles?.forEach((p) => {
        profileMap[p.user_id] = p;
      });

      // Combine data
      const result: ResellerGeoData[] = resellerDetails.map((r) => ({
        user_id: r.user_id,
        full_name: profileMap[r.user_id]?.full_name || "Unknown",
        avatar_url: profileMap[r.user_id]?.avatar_url || null,
        email: profileMap[r.user_id]?.email || "",
        state: r.state,
        pincode: r.pincode,
        total_sales: Number(r.total_sales) || 0,
        sales_count: r.sales_count || 0,
      }));

      return result;
    },
  });

  // Filter data
  const filteredData = geographyData.filter((r) => {
    const matchesState = stateFilter === "All States" || r.state === stateFilter;
    const matchesPincode = !pincodeSearch || r.pincode?.includes(pincodeSearch);
    return matchesState && matchesPincode;
  });

  // Apply top filter
  const limitedData =
    topFilter === "top10"
      ? filteredData.slice(0, 10)
      : topFilter === "top100"
      ? filteredData.slice(0, 100)
      : filteredData;

  // Aggregate by state for chart
  const stateAggregation = geographyData.reduce((acc, r) => {
    const state = r.state || "Unknown";
    if (!acc[state]) {
      acc[state] = { state, total_sales: 0, reseller_count: 0 };
    }
    acc[state].total_sales += r.total_sales;
    acc[state].reseller_count += 1;
    return acc;
  }, {} as Record<string, { state: string; total_sales: number; reseller_count: number }>);

  const chartData = Object.values(stateAggregation)
    .sort((a, b) => b.total_sales - a.total_sales)
    .slice(0, 10);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getInitials = (name: string) =>
    name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);

  const getRankIcon = (index: number) => {
    switch (index) {
      case 0:
        return <Trophy className="h-5 w-5 text-yellow-500" />;
      case 1:
        return <Medal className="h-5 w-5 text-gray-400" />;
      case 2:
        return <Award className="h-5 w-5 text-amber-600" />;
      default:
        return null;
    }
  };

  // Stats
  const totalSalesAmount = filteredData.reduce((sum, r) => sum + r.total_sales, 0);
  const totalResellers = filteredData.length;
  const uniqueStates = new Set(filteredData.map((r) => r.state).filter(Boolean)).size;

  return (
    <AppLayout
      title="Sales Geography"
      description="Analyze sales performance by location and identify top-performing regions"
    >
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Sales</CardTitle>
              <IndianRupee className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(totalSalesAmount)}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Resellers</CardTitle>
              <Users className="h-4 w-4 text-info" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalResellers}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active States</CardTitle>
              <MapPin className="h-4 w-4 text-success" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{uniqueStates}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg per Reseller</CardTitle>
              <TrendingUp className="h-4 w-4 text-warning" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatCurrency(totalResellers > 0 ? totalSalesAmount / totalResellers : 0)}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-4">
          <Select value={stateFilter} onValueChange={setStateFilter}>
            <SelectTrigger className="w-[200px]">
              <MapPin className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Select State" />
            </SelectTrigger>
            <SelectContent>
              {INDIAN_STATES.map((state) => (
                <SelectItem key={state} value={state}>
                  {state}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by pincode..."
              value={pincodeSearch}
              onChange={(e) => setPincodeSearch(e.target.value)}
              className="pl-9 w-[180px]"
            />
          </div>

          <Select value={topFilter} onValueChange={setTopFilter}>
            <SelectTrigger className="w-[150px]">
              <Trophy className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Show" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Resellers</SelectItem>
              <SelectItem value="top10">Top 10</SelectItem>
              <SelectItem value="top100">Top 100</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Chart and Table */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* State-wise Sales Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Top 10 States by Sales</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                  <XAxis type="number" tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}K`} />
                  <YAxis
                    dataKey="state"
                    type="category"
                    width={100}
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip
                    formatter={(value: number) => [formatCurrency(value), "Sales"]}
                    labelFormatter={(label) => `State: ${label}`}
                  />
                  <Bar dataKey="total_sales" radius={[0, 4, 4, 0]}>
                    {chartData.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={CHART_COLORS[index % CHART_COLORS.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* State Stats */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">State-wise Breakdown</CardTitle>
            </CardHeader>
            <CardContent className="max-h-[300px] overflow-y-auto">
              <div className="space-y-3">
                {chartData.map((state, index) => (
                  <div
                    key={state.state}
                    className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }}
                      />
                      <div>
                        <p className="font-medium">{state.state}</p>
                        <p className="text-xs text-muted-foreground">
                          {state.reseller_count} reseller{state.reseller_count > 1 ? "s" : ""}
                        </p>
                      </div>
                    </div>
                    <p className="font-semibold">{formatCurrency(state.total_sales)}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Resellers Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="h-5 w-5" />
              Top Performing Resellers
              {topFilter !== "all" && (
                <Badge variant="secondary">{topFilter === "top10" ? "Top 10" : "Top 100"}</Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[60px]">Rank</TableHead>
                  <TableHead>Reseller</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead>Pincode</TableHead>
                  <TableHead className="text-center">Sales Count</TableHead>
                  <TableHead className="text-right">Total Sales</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      Loading...
                    </TableCell>
                  </TableRow>
                ) : limitedData.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      No resellers found
                    </TableCell>
                  </TableRow>
                ) : (
                  limitedData.map((reseller, index) => (
                    <TableRow key={reseller.user_id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getRankIcon(index) || (
                            <span className="text-muted-foreground font-medium">
                              #{index + 1}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={reseller.avatar_url || ""} />
                            <AvatarFallback className={cn(
                              "text-xs",
                              index === 0 && "bg-warning/20 text-warning",
                              index === 1 && "bg-muted text-muted-foreground",
                              index === 2 && "bg-primary/20 text-primary",
                            )}>
                              {getInitials(reseller.full_name)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-sm">{reseller.full_name}</p>
                            <p className="text-xs text-muted-foreground">{reseller.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {reseller.state || (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {reseller.pincode || (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-center">{reseller.sales_count}</TableCell>
                      <TableCell className="text-right font-semibold">
                        {formatCurrency(reseller.total_sales)}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
