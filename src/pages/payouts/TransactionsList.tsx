import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  ArrowUpCircle,
  ArrowDownCircle,
  IndianRupee,
  Wallet,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { format } from "date-fns";

const typeStyles: Record<string, string> = {
  credit: "bg-green-500/10 text-green-600 border-green-500/20",
  debit: "bg-red-500/10 text-red-600 border-red-500/20",
  payout: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  commission: "bg-purple-500/10 text-purple-600 border-purple-500/20",
  adjustment: "bg-orange-500/10 text-orange-600 border-orange-500/20",
};

const typeIcons: Record<string, React.ReactNode> = {
  credit: <ArrowDownCircle className="h-3 w-3" />,
  debit: <ArrowUpCircle className="h-3 w-3" />,
  payout: <ArrowUpCircle className="h-3 w-3" />,
  commission: <ArrowDownCircle className="h-3 w-3" />,
  adjustment: <ArrowUpCircle className="h-3 w-3" />,
};

export default function TransactionsList() {
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");

  const { data: transactions = [], isLoading } = useQuery({
    queryKey: ["wallet-transactions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("wallet_transactions")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data;
    },
  });

  const filteredTransactions = transactions.filter((txn) => {
    const matchesSearch = 
      txn.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      txn.reference_type?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = typeFilter === "all" || txn.type === typeFilter;
    return matchesSearch && matchesType;
  });

  const stats = {
    totalCredits: transactions
      .filter((t) => t.type === "credit" || t.type === "commission")
      .reduce((sum, t) => sum + Number(t.amount), 0),
    totalDebits: transactions
      .filter((t) => t.type === "debit" || t.type === "payout")
      .reduce((sum, t) => sum + Number(t.amount), 0),
    transactionCount: transactions.length,
  };

  return (
    <AppLayout
      title="Transaction History"
      description="View all wallet transactions and financial activity"
    >
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Credits</CardTitle>
              <TrendingUp className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold flex items-center text-green-600">
                <IndianRupee className="h-5 w-5" />
                {stats.totalCredits.toLocaleString()}
              </div>
              <p className="text-xs text-muted-foreground">
                Commissions & earnings
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Debits</CardTitle>
              <TrendingDown className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold flex items-center text-red-600">
                <IndianRupee className="h-5 w-5" />
                {stats.totalDebits.toLocaleString()}
              </div>
              <p className="text-xs text-muted-foreground">
                Payouts & withdrawals
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Transactions</CardTitle>
              <Wallet className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.transactionCount}</div>
              <p className="text-xs text-muted-foreground">
                All time transactions
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search transactions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="credit">Credit</SelectItem>
              <SelectItem value="debit">Debit</SelectItem>
              <SelectItem value="commission">Commission</SelectItem>
              <SelectItem value="payout">Payout</SelectItem>
              <SelectItem value="adjustment">Adjustment</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Transactions Table */}
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date & Time</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Balance After</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      Loading transactions...
                    </TableCell>
                  </TableRow>
                ) : filteredTransactions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      No transactions found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredTransactions.map((txn) => (
                    <TableRow key={txn.id}>
                      <TableCell>
                        <div>
                          {format(new Date(txn.created_at), "dd MMM yyyy")}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {format(new Date(txn.created_at), "hh:mm a")}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={`${typeStyles[txn.type]} flex items-center gap-1 w-fit`}
                        >
                          {typeIcons[txn.type]}
                          <span className="capitalize">{txn.type}</span>
                        </Badge>
                      </TableCell>
                      <TableCell>{txn.description || "-"}</TableCell>
                      <TableCell>
                        {txn.reference_type && (
                          <span className="text-xs text-muted-foreground capitalize">
                            {txn.reference_type.replace("_", " ")}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <span
                          className={`font-medium flex items-center justify-end ${
                            txn.type === "credit" || txn.type === "commission"
                              ? "text-green-600"
                              : "text-red-600"
                          }`}
                        >
                          {txn.type === "credit" || txn.type === "commission" ? "+" : "-"}
                          <IndianRupee className="h-3 w-3" />
                          {Number(txn.amount).toLocaleString()}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end">
                          <IndianRupee className="h-3 w-3" />
                          {Number(txn.balance_after).toLocaleString()}
                        </div>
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
