import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/layout/AppLayout";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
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
  Loader2,
  Filter,
  History,
  LogIn,
  LogOut,
  UserCheck,
  UserX,
  ShieldCheck,
  ShieldX,
  CheckCircle,
  XCircle
} from "lucide-react";
import { format } from "date-fns";

interface AuditLog {
  id: string;
  user_id: string;
  user_name: string;
  action_type: string;
  entity_type: string;
  entity_id: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
}

const actionTypeLabels: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
  login: { label: "Login", icon: <LogIn className="h-4 w-4" />, color: "text-success" },
  logout: { label: "Logout", icon: <LogOut className="h-4 w-4" />, color: "text-muted-foreground" },
  impersonate_start: { label: "Started Impersonation", icon: <UserCheck className="h-4 w-4" />, color: "text-warning" },
  impersonate_end: { label: "Ended Impersonation", icon: <UserX className="h-4 w-4" />, color: "text-info" },
  reseller_activate: { label: "Activated Reseller", icon: <UserCheck className="h-4 w-4" />, color: "text-success" },
  reseller_deactivate: { label: "Deactivated Reseller", icon: <UserX className="h-4 w-4" />, color: "text-destructive" },
  reseller_create: { label: "Created Reseller", icon: <UserCheck className="h-4 w-4" />, color: "text-primary" },
  kyc_approve: { label: "Approved KYC", icon: <ShieldCheck className="h-4 w-4" />, color: "text-success" },
  kyc_reject: { label: "Rejected KYC", icon: <ShieldX className="h-4 w-4" />, color: "text-destructive" },
  order_confirm: { label: "Confirmed Order", icon: <CheckCircle className="h-4 w-4" />, color: "text-success" },
  order_cancel: { label: "Cancelled Order", icon: <XCircle className="h-4 w-4" />, color: "text-destructive" },
  payout_approve: { label: "Approved Payout", icon: <CheckCircle className="h-4 w-4" />, color: "text-success" },
  payout_reject: { label: "Rejected Payout", icon: <XCircle className="h-4 w-4" />, color: "text-destructive" },
  commission_approve: { label: "Approved Commission", icon: <CheckCircle className="h-4 w-4" />, color: "text-success" },
  settings_update: { label: "Updated Settings", icon: <History className="h-4 w-4" />, color: "text-info" },
};

export default function AuditLogsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [actionFilter, setActionFilter] = useState("all");

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ["audit-logs"],
    queryFn: async () => {
      const { data: auditLogs, error } = await supabase
        .from("audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500);

      if (error) throw error;

      // Get user names
      const userIds = [...new Set(auditLogs?.map(l => l.user_id) || [])];
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, full_name")
        .in("user_id", userIds);

      const profileMap: Record<string, string> = {};
      profiles?.forEach(p => {
        profileMap[p.user_id] = p.full_name;
      });

      return (auditLogs || []).map(log => ({
        ...log,
        user_name: profileMap[log.user_id] || "Unknown User",
      })) as AuditLog[];
    },
  });

  const filteredLogs = logs.filter((log) => {
    const matchesSearch =
      log.user_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.action_type.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.entity_type.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesAction =
      actionFilter === "all" || log.action_type === actionFilter;
    return matchesSearch && matchesAction;
  });

  const uniqueActions = [...new Set(logs.map(l => l.action_type))];

  return (
    <AppLayout title="Audit Logs" description="Track all admin actions and system events">
      <div className="space-y-6 animate-fade-in">
        {/* Filters */}
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search logs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={actionFilter} onValueChange={setActionFilter}>
            <SelectTrigger className="w-[200px]">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Filter Action" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Actions</SelectItem>
              {uniqueActions.map(action => (
                <SelectItem key={action} value={action}>
                  {actionTypeLabels[action]?.label || action}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>Time</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
                  </TableCell>
                </TableRow>
              ) : filteredLogs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    No audit logs found
                  </TableCell>
                </TableRow>
              ) : (
                filteredLogs.map((log) => {
                  const actionInfo = actionTypeLabels[log.action_type] || {
                    label: log.action_type,
                    icon: <History className="h-4 w-4" />,
                    color: "text-foreground",
                  };
                  return (
                    <TableRow key={log.id}>
                      <TableCell className="whitespace-nowrap">
                        <div className="text-sm">
                          {format(new Date(log.created_at), "dd MMM yyyy")}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {format(new Date(log.created_at), "HH:mm:ss")}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="font-medium">{log.user_name}</span>
                      </TableCell>
                      <TableCell>
                        <div className={`flex items-center gap-2 ${actionInfo.color}`}>
                          {actionInfo.icon}
                          <span>{actionInfo.label}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {log.entity_type}
                        </Badge>
                        {log.entity_id && (
                          <span className="text-xs text-muted-foreground ml-2">
                            #{log.entity_id.slice(0, 8)}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="max-w-xs truncate">
                        {log.details ? (
                          <code className="text-xs bg-muted px-2 py-1 rounded">
                            {JSON.stringify(log.details)}
                          </code>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </AppLayout>
  );
}
