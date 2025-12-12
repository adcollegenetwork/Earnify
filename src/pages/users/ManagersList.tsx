import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Search, 
  MoreHorizontal, 
  Eye, 
  Edit, 
  UserX, 
  UserCheck,
  Users,
  Filter,
  Loader2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { format } from "date-fns";

interface ManagerData {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
  assigned_resellers: number;
  total_sales: number;
}

export default function ManagersList() {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const { data: managers = [], isLoading } = useQuery({
    queryKey: ["managers-list"],
    queryFn: async () => {
      // Get all users with manager role
      const { data: managerRoles, error: rolesError } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("role", "manager");

      if (rolesError) throw rolesError;
      if (!managerRoles || managerRoles.length === 0) return [];

      const managerUserIds = managerRoles.map(r => r.user_id);

      // Get profiles for these managers
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("*")
        .in("user_id", managerUserIds);

      if (profilesError) throw profilesError;

      // Get assignments count for each manager
      const { data: assignments, error: assignmentsError } = await supabase
        .from("manager_reseller_assignments")
        .select("manager_id")
        .in("manager_id", managerUserIds)
        .eq("is_active", true);

      if (assignmentsError) throw assignmentsError;

      // Count assignments per manager
      const assignmentCounts: Record<string, number> = {};
      assignments?.forEach(a => {
        assignmentCounts[a.manager_id] = (assignmentCounts[a.manager_id] || 0) + 1;
      });

      // Get assigned reseller IDs
      const resellerIds = [...new Set(assignments?.map(a => a.manager_id) || [])];
      
      // Get total sales for assigned resellers grouped by manager
      let totalSalesByManager: Record<string, number> = {};
      
      if (assignments && assignments.length > 0) {
        // Get all resellers assigned to managers
        const { data: allAssignments } = await supabase
          .from("manager_reseller_assignments")
          .select("manager_id, reseller_id")
          .in("manager_id", managerUserIds)
          .eq("is_active", true);

        if (allAssignments) {
          // Get orders for these resellers
          const resellerIdsList = allAssignments.map(a => a.reseller_id);
          const { data: orders } = await supabase
            .from("orders")
            .select("reseller_id, final_amount")
            .in("reseller_id", resellerIdsList)
            .eq("payment_status", "completed");

          // Map reseller to manager
          const resellerToManager: Record<string, string> = {};
          allAssignments.forEach(a => {
            resellerToManager[a.reseller_id] = a.manager_id;
          });

          // Sum sales by manager
          orders?.forEach(o => {
            const managerId = resellerToManager[o.reseller_id];
            if (managerId) {
              totalSalesByManager[managerId] = (totalSalesByManager[managerId] || 0) + Number(o.final_amount);
            }
          });
        }
      }

      // Map to ManagerData
      const managersData: ManagerData[] = (profiles || []).map(p => ({
        id: p.id,
        user_id: p.user_id,
        full_name: p.full_name,
        email: p.email,
        phone: p.phone,
        avatar_url: p.avatar_url,
        is_active: p.is_active ?? true,
        created_at: p.created_at,
        assigned_resellers: assignmentCounts[p.user_id] || 0,
        total_sales: totalSalesByManager[p.user_id] || 0,
      }));

      return managersData;
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async ({ userId, isActive }: { userId: string; isActive: boolean }) => {
      const { error } = await supabase
        .from("profiles")
        .update({ is_active: isActive })
        .eq("user_id", userId);
      if (error) throw error;
    },
    onSuccess: (_, { isActive }) => {
      queryClient.invalidateQueries({ queryKey: ["managers-list"] });
      toast.success(`Manager ${isActive ? "activated" : "deactivated"} successfully`);
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to update status");
    },
  });

  const filteredManagers = managers.filter((manager) => {
    const matchesSearch =
      manager.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      manager.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && manager.is_active) ||
      (statusFilter === "inactive" && !manager.is_active);
    return matchesSearch && matchesStatus;
  });

  const getInitials = (name: string) =>
    name.split(" ").map((n) => n[0]).join("").toUpperCase();

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const stats = {
    total: managers.length,
    active: managers.filter(m => m.is_active).length,
    inactive: managers.filter(m => !m.is_active).length,
  };

  return (
    <AppLayout
      title="Managers"
      description="Manage your team of managers (TSE)"
    >
      <div className="space-y-6 animate-fade-in">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-card rounded-xl border border-border p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-sm text-muted-foreground">Total Managers</p>
              </div>
            </div>
          </div>
          <div className="bg-card rounded-xl border border-border p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
                <UserCheck className="h-5 w-5 text-success" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.active}</p>
                <p className="text-sm text-muted-foreground">Active</p>
              </div>
            </div>
          </div>
          <div className="bg-card rounded-xl border border-border p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center">
                <UserX className="h-5 w-5 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.inactive}</p>
                <p className="text-sm text-muted-foreground">Inactive</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 justify-between">
          <div className="flex flex-1 gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search managers..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[140px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Table */}
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>Manager</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead className="text-center">Resellers</TableHead>
                <TableHead className="text-right">Total Sales</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
                  </TableCell>
                </TableRow>
              ) : filteredManagers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No managers found
                  </TableCell>
                </TableRow>
              ) : (
                filteredManagers.map((manager) => (
                  <TableRow key={manager.id} className="hover:bg-muted/50">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          <AvatarImage src={manager.avatar_url || ""} />
                          <AvatarFallback className="bg-primary/10 text-primary text-sm">
                            {getInitials(manager.full_name)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{manager.full_name}</p>
                          <p className="text-xs text-muted-foreground">
                            Joined {format(new Date(manager.created_at), "dd MMM yyyy")}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="text-sm">{manager.email}</p>
                        <p className="text-xs text-muted-foreground">{manager.phone || "-"}</p>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <span className="font-medium">{manager.assigned_resellers}</span>
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(manager.total_sales)}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant="outline"
                        className={cn(
                          manager.is_active ? "badge-success" : "badge-destructive"
                        )}
                      >
                        {manager.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem>
                            <Eye className="h-4 w-4 mr-2" />
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            <Edit className="h-4 w-4 mr-2" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className={manager.is_active ? "text-destructive" : "text-success"}
                            onClick={() => toggleStatusMutation.mutate({ 
                              userId: manager.user_id, 
                              isActive: !manager.is_active 
                            })}
                          >
                            {manager.is_active ? (
                              <>
                                <UserX className="h-4 w-4 mr-2" />
                                Deactivate
                              </>
                            ) : (
                              <>
                                <UserCheck className="h-4 w-4 mr-2" />
                                Activate
                              </>
                            )}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </AppLayout>
  );
}
