import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import { Checkbox } from "@/components/ui/checkbox";
import { 
  Search, 
  MoreHorizontal, 
  Eye, 
  Edit, 
  UserX, 
  UserCheck,
  Users,
  Filter,
  ShieldCheck,
  ShieldAlert,
  Clock,
  Wallet,
  Copy,
  Loader2,
  UserPlus,
  MapPin,
  LogIn,
  Download,
  CalendarDays
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { format, differenceInDays } from "date-fns";
import { logAuditEvent } from "@/hooks/useAuditLog";
import { ValidityManageDialog } from "@/components/resellers/ValidityManageDialog";
import { ResellerDetailDialog } from "@/components/resellers/ResellerDetailDialog";

interface ResellerData {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  is_active: boolean;
  kyc_status: string;
  created_at: string;
  referral_code: string;
  region: string | null;
  state: string | null;
  pincode: string | null;
  wallet_balance: number;
  total_earnings: number;
  sales_count: number;
  validity_expires_at: string | null;
}

export default function ResellersList() {
  const queryClient = useQueryClient();
  const { isAdmin, impersonateUser } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [kycFilter, setKycFilter] = useState("all");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [impersonatingId, setImpersonatingId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkLoading, setIsBulkLoading] = useState(false);
  const [validityDialogReseller, setValidityDialogReseller] = useState<ResellerData | null>(null);
  const [detailDialogReseller, setDetailDialogReseller] = useState<ResellerData | null>(null);
  const [resellerForm, setResellerForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    region: "",
    password: "",
  });

  const { data: resellers = [], isLoading } = useQuery({
    queryKey: ["resellers-list"],
    queryFn: async () => {
      // Get all users with reseller role
      const { data: resellerRoles, error: rolesError } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("role", "reseller");

      if (rolesError) throw rolesError;
      if (!resellerRoles || resellerRoles.length === 0) return [];

      const resellerUserIds = resellerRoles.map(r => r.user_id);

      // Get profiles for these resellers
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("*")
        .in("user_id", resellerUserIds);

      if (profilesError) throw profilesError;

      // Get reseller details
      const { data: resellerDetails, error: detailsError } = await supabase
        .from("reseller_details")
        .select("*")
        .in("user_id", resellerUserIds);

      if (detailsError) throw detailsError;

      // Create details map
      const detailsMap: Record<string, any> = {};
      resellerDetails?.forEach(d => {
        detailsMap[d.user_id] = d;
      });

      // Map to ResellerData
      const resellersData: ResellerData[] = (profiles || []).map(p => {
        const details = detailsMap[p.user_id] || {};
        return {
          id: p.id,
          user_id: p.user_id,
          full_name: p.full_name,
          email: p.email,
          phone: p.phone,
          avatar_url: p.avatar_url,
          is_active: p.is_active ?? true,
          kyc_status: details.kyc_status || "pending",
          created_at: p.created_at,
          referral_code: details.referral_code || "",
          region: details.region,
          state: details.state || null,
          pincode: details.pincode || null,
          wallet_balance: Number(details.wallet_balance) || 0,
          total_earnings: Number(details.total_earnings) || 0,
          sales_count: details.sales_count || 0,
          validity_expires_at: details.validity_expires_at || null,
        };
      });

      return resellersData;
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
      queryClient.invalidateQueries({ queryKey: ["resellers-list"] });
      toast.success(`Reseller ${isActive ? "activated" : "deactivated"} successfully`);
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to update status");
    },
  });

  const createResellerMutation = useMutation({
    mutationFn: async (data: typeof resellerForm) => {
      // Create user via admin API would require edge function
      // For now, we'll use signUp but note: this requires a proper admin flow
      // In production, this should be done via an edge function with admin API
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          data: {
            full_name: data.full_name,
          }
        }
      });
      
      if (authError) throw authError;
      if (!authData.user) throw new Error("Failed to create user");
      
      // Update the profile with additional info
      if (data.phone) {
        await supabase.from("profiles").update({ 
          phone: data.phone 
        }).eq("user_id", authData.user.id);
      }
      
      // Update reseller_details with region
      if (data.region) {
        await supabase.from("reseller_details").update({ 
          region: data.region 
        }).eq("user_id", authData.user.id);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resellers-list"] });
      setIsAddOpen(false);
      setResellerForm({ full_name: "", email: "", phone: "", region: "", password: "" });
      toast.success("Reseller created successfully. They will receive an email to confirm their account.");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to create reseller");
    },
  });

  const handleLoginAsReseller = async (userId: string, fullName: string) => {
    if (!isAdmin) {
      toast.error("Only super admins can login as resellers");
      return;
    }
    
    setImpersonatingId(userId);
    const { error } = await impersonateUser(userId, fullName);
    
    if (error) {
      toast.error(error.message || "Failed to login as reseller");
      setImpersonatingId(null);
    } else {
      toast.success(`Now logged in as ${fullName}`);
      // Redirect to dashboard
      window.location.href = "/";
    }
  };

  // Bulk actions
  const handleBulkActivate = async () => {
    setIsBulkLoading(true);
    try {
      for (const userId of selectedIds) {
        await supabase.from("profiles").update({ is_active: true }).eq("user_id", userId);
        await logAuditEvent({
          actionType: "reseller_activate",
          entityType: "reseller",
          entityId: userId,
          details: { bulk: true },
        });
      }
      queryClient.invalidateQueries({ queryKey: ["resellers-list"] });
      toast.success(`${selectedIds.length} resellers activated`);
      setSelectedIds([]);
    } catch (error) {
      toast.error("Failed to activate resellers");
    }
    setIsBulkLoading(false);
  };

  const handleBulkDeactivate = async () => {
    setIsBulkLoading(true);
    try {
      for (const userId of selectedIds) {
        await supabase.from("profiles").update({ is_active: false }).eq("user_id", userId);
        await logAuditEvent({
          actionType: "reseller_deactivate",
          entityType: "reseller",
          entityId: userId,
          details: { bulk: true },
        });
      }
      queryClient.invalidateQueries({ queryKey: ["resellers-list"] });
      toast.success(`${selectedIds.length} resellers deactivated`);
      setSelectedIds([]);
    } catch (error) {
      toast.error("Failed to deactivate resellers");
    }
    setIsBulkLoading(false);
  };

  const handleExportCSV = () => {
    const headers = ["Name", "Email", "Phone", "Region", "Referral Code", "Wallet Balance", "Total Earnings", "Sales", "KYC Status", "Status", "Joined"];
    const rows = filteredResellers.map(r => [
      r.full_name,
      r.email,
      r.phone || "",
      r.region || "",
      r.referral_code,
      r.wallet_balance.toString(),
      r.total_earnings.toString(),
      r.sales_count.toString(),
      r.kyc_status,
      r.is_active ? "Active" : "Inactive",
      format(new Date(r.created_at), "yyyy-MM-dd"),
    ]);
    
    const csv = [headers.join(","), ...rows.map(row => row.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `resellers-${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Resellers exported to CSV");
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredResellers.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredResellers.map(r => r.user_id));
    }
  };

  const toggleSelect = (userId: string) => {
    if (selectedIds.includes(userId)) {
      setSelectedIds(selectedIds.filter(id => id !== userId));
    } else {
      setSelectedIds([...selectedIds, userId]);
    }
  };

  const filteredResellers = resellers.filter((reseller) => {
    const matchesSearch =
      reseller.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      reseller.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      reseller.referral_code.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && reseller.is_active) ||
      (statusFilter === "inactive" && !reseller.is_active);
    const matchesKyc =
      kycFilter === "all" || reseller.kyc_status === kycFilter;
    return matchesSearch && matchesStatus && matchesKyc;
  });

  const getInitials = (name: string) =>
    name.split(" ").map((n) => n[0]).join("").toUpperCase();

  const copyReferralCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success(`Referral code ${code} copied to clipboard`);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const kycBadgeStyles = {
    verified: "badge-success",
    pending: "badge-warning",
    rejected: "badge-destructive",
  };

  const kycIcons = {
    verified: <ShieldCheck className="h-3 w-3" />,
    pending: <Clock className="h-3 w-3" />,
    rejected: <ShieldAlert className="h-3 w-3" />,
  };

  const stats = {
    total: resellers.length,
    verified: resellers.filter(r => r.kyc_status === "verified").length,
    pending: resellers.filter(r => r.kyc_status === "pending").length,
    totalWallet: resellers.reduce((sum, r) => sum + r.wallet_balance, 0),
  };

  return (
    <AppLayout
      title="Resellers"
      description="Manage your network of resellers and affiliates"
    >
      <div className="space-y-6 animate-fade-in">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-card rounded-xl border border-border p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-sm text-muted-foreground">Total Resellers</p>
              </div>
            </div>
          </div>
          <div className="bg-card rounded-xl border border-border p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
                <ShieldCheck className="h-5 w-5 text-success" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.verified}</p>
                <p className="text-sm text-muted-foreground">KYC Verified</p>
              </div>
            </div>
          </div>
          <div className="bg-card rounded-xl border border-border p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center">
                <Clock className="h-5 w-5 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.pending}</p>
                <p className="text-sm text-muted-foreground">KYC Pending</p>
              </div>
            </div>
          </div>
          <div className="bg-card rounded-xl border border-border p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-info/10 flex items-center justify-center">
                <Wallet className="h-5 w-5 text-info" />
              </div>
              <div>
                <p className="text-2xl font-bold">{formatCurrency(stats.totalWallet)}</p>
                <p className="text-sm text-muted-foreground">Total Wallet</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters and Add Button */}
        <div className="flex flex-col lg:flex-row gap-4 justify-between">
          <div className="flex flex-1 flex-wrap gap-3">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, email, or referral code..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[130px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
            <Select value={kycFilter} onValueChange={setKycFilter}>
              <SelectTrigger className="w-[140px]">
                <ShieldCheck className="h-4 w-4 mr-2" />
                <SelectValue placeholder="KYC" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All KYC</SelectItem>
                <SelectItem value="verified">Verified</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="flex items-center gap-2">
            {/* Bulk Actions */}
            {selectedIds.length > 0 && (
              <div className="flex items-center gap-2 mr-2">
                <span className="text-sm text-muted-foreground">{selectedIds.length} selected</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleBulkActivate}
                  disabled={isBulkLoading}
                >
                  {isBulkLoading && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                  <UserCheck className="h-4 w-4 mr-1" />
                  Activate
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleBulkDeactivate}
                  disabled={isBulkLoading}
                  className="text-destructive hover:text-destructive"
                >
                  {isBulkLoading && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                  <UserX className="h-4 w-4 mr-1" />
                  Deactivate
                </Button>
              </div>
            )}
            
            <Button variant="outline" onClick={handleExportCSV}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
            
            <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
              <DialogTrigger asChild>
                <Button>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Add Reseller
                </Button>
              </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Add New Reseller</DialogTitle>
                <DialogDescription>Create a new reseller account</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Full Name *</Label>
                  <Input
                    value={resellerForm.full_name}
                    onChange={(e) => setResellerForm({ ...resellerForm, full_name: e.target.value })}
                    placeholder="Enter reseller's full name"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Email Address *</Label>
                  <Input
                    type="email"
                    value={resellerForm.email}
                    onChange={(e) => setResellerForm({ ...resellerForm, email: e.target.value })}
                    placeholder="email@example.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Password *</Label>
                  <Input
                    type="password"
                    value={resellerForm.password}
                    onChange={(e) => setResellerForm({ ...resellerForm, password: e.target.value })}
                    placeholder="Minimum 8 characters"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Phone Number</Label>
                  <Input
                    type="tel"
                    value={resellerForm.phone}
                    onChange={(e) => setResellerForm({ ...resellerForm, phone: e.target.value })}
                    placeholder="+91 9876543210"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    Location / Region
                  </Label>
                  <Input
                    value={resellerForm.region}
                    onChange={(e) => setResellerForm({ ...resellerForm, region: e.target.value })}
                    placeholder="e.g., Mumbai, Maharashtra"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setIsAddOpen(false);
                    setResellerForm({ full_name: "", email: "", phone: "", region: "", password: "" });
                  }}
                >
                  Cancel
                </Button>
                <Button 
                  onClick={() => createResellerMutation.mutate(resellerForm)}
                  disabled={!resellerForm.full_name || !resellerForm.email || !resellerForm.password || resellerForm.password.length < 8 || createResellerMutation.isPending}
                >
                  {createResellerMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Create Reseller
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          </div>
        </div>
        {/* Table */}
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="w-[40px]">
                    <Checkbox
                      checked={selectedIds.length === filteredResellers.length && filteredResellers.length > 0}
                      onCheckedChange={toggleSelectAll}
                    />
                  </TableHead>
                  <TableHead>Reseller</TableHead>
                  <TableHead>Quick Actions</TableHead>
                  <TableHead>Referral Code</TableHead>
                  <TableHead className="text-right">Wallet</TableHead>
                  <TableHead className="text-center">Sales</TableHead>
                  <TableHead className="text-center">Validity</TableHead>
                  <TableHead className="text-center">KYC</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
              {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
                    </TableCell>
                  </TableRow>
                ) : filteredResellers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                      No resellers found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredResellers.map((reseller) => (
                    <TableRow key={reseller.id} className="hover:bg-muted/50">
                      <TableCell>
                        <Checkbox
                          checked={selectedIds.includes(reseller.user_id)}
                          onCheckedChange={() => toggleSelect(reseller.user_id)}
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9">
                            <AvatarImage src={reseller.avatar_url || ""} />
                            <AvatarFallback className="bg-primary/10 text-primary text-sm">
                              {getInitials(reseller.full_name)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">{reseller.full_name}</p>
                            <p className="text-xs text-muted-foreground">{reseller.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {isAdmin && (
                          <Button
                            variant="default"
                            size="sm"
                            className="bg-success hover:bg-success/90 text-success-foreground"
                            onClick={() => handleLoginAsReseller(reseller.user_id, reseller.full_name)}
                            disabled={impersonatingId === reseller.user_id}
                          >
                            {impersonatingId === reseller.user_id ? (
                              <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                            ) : (
                              <LogIn className="h-4 w-4 mr-1" />
                            )}
                            Login
                          </Button>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <code className="text-xs bg-muted px-2 py-1 rounded font-mono">
                            {reseller.referral_code}
                          </code>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => copyReferralCode(reseller.referral_code)}
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <p className="font-medium">{formatCurrency(reseller.wallet_balance)}</p>
                        <p className="text-xs text-muted-foreground">
                          Total: {formatCurrency(reseller.total_earnings)}
                        </p>
                      </TableCell>
                      <TableCell className="text-center">
                        <span className="font-medium">{reseller.sales_count}</span>
                      </TableCell>
                      <TableCell className="text-center">
                        {reseller.validity_expires_at ? (
                          (() => {
                            const expiryDate = new Date(reseller.validity_expires_at);
                            const remainingDays = differenceInDays(expiryDate, new Date());
                            const isExpired = remainingDays < 0;
                            const isExpiringSoon = remainingDays <= 30 && remainingDays >= 0;
                            
                            return (
                              <Badge
                                variant="outline"
                                className={cn(
                                  "gap-1",
                                  isExpired && "badge-destructive",
                                  isExpiringSoon && !isExpired && "badge-warning",
                                  !isExpired && !isExpiringSoon && "badge-success"
                                )}
                              >
                                <CalendarDays className="h-3 w-3" />
                                {isExpired ? "Expired" : `${remainingDays}d`}
                              </Badge>
                            );
                          })()
                        ) : (
                          <Badge variant="outline" className="text-muted-foreground">
                            Not Set
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant="outline"
                          className={cn(
                            "gap-1 capitalize",
                            kycBadgeStyles[reseller.kyc_status as keyof typeof kycBadgeStyles]
                          )}
                        >
                          {kycIcons[reseller.kyc_status as keyof typeof kycIcons]}
                          {reseller.kyc_status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant="outline"
                          className={cn(
                            reseller.is_active ? "badge-success" : "badge-destructive"
                          )}
                        >
                          {reseller.is_active ? "Active" : "Inactive"}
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
                            <DropdownMenuItem
                              onClick={() => setDetailDialogReseller(reseller)}
                            >
                              <Eye className="h-4 w-4 mr-2" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Edit className="h-4 w-4 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Wallet className="h-4 w-4 mr-2" />
                              View Wallet
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setValidityDialogReseller(reseller)}
                            >
                              <CalendarDays className="h-4 w-4 mr-2" />
                              Manage Validity
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className={reseller.is_active ? "text-destructive" : "text-success"}
                              onClick={() => toggleStatusMutation.mutate({
                                userId: reseller.user_id,
                                isActive: !reseller.is_active
                              })}
                            >
                              {reseller.is_active ? (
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
      </div>

      {/* Validity Management Dialog */}
      {validityDialogReseller && (
        <ValidityManageDialog
          open={!!validityDialogReseller}
          onOpenChange={(open) => !open && setValidityDialogReseller(null)}
          reseller={validityDialogReseller}
        />
      )}

      {/* Reseller Detail Dialog with KYC */}
      <ResellerDetailDialog
        reseller={detailDialogReseller}
        open={!!detailDialogReseller}
        onOpenChange={(open) => !open && setDetailDialogReseller(null)}
      />
    </AppLayout>
  );
}
