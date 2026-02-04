import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Shield,
  Wallet,
  ShoppingCart,
  FileText,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  ExternalLink,
  Loader2,
  KeyRound,
  AlertTriangle,
  Save,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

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

interface ResellerDetailDialogProps {
  reseller: ResellerData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type UserRole = "super_admin" | "reseller" | "finance" | "support";

const ROLE_OPTIONS: { value: UserRole; label: string; description: string }[] = [
  { value: "reseller", label: "Reseller", description: "Can sell products and earn commissions" },
  { value: "super_admin", label: "Super Admin", description: "Full system access" },
  { value: "finance", label: "Finance", description: "Manage payouts and financial operations" },
  { value: "support", label: "Support", description: "View-only access to support tickets" },
];

export function ResellerDetailDialog({
  reseller,
  open,
  onOpenChange,
}: ResellerDetailDialogProps) {
  const queryClient = useQueryClient();
  const [rejectionReason, setRejectionReason] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);

  // Fetch KYC documents for this reseller
  const { data: kycDocs, isLoading: kycLoading } = useQuery({
    queryKey: ["reseller-kyc", reseller?.user_id],
    queryFn: async () => {
      if (!reseller?.user_id) return null;
      const { data, error } = await supabase
        .from("reseller_details")
        .select("aadhaar_number, aadhaar_document_url, aadhaar_front_url, aadhaar_back_url, aadhaar_verified, pan_number, pan_document_url, pan_verified, profile_photo_url, kyc_status")
        .eq("user_id", reseller.user_id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!reseller?.user_id && open,
  });

  // Fetch user's current role
  const { data: userRole } = useQuery({
    queryKey: ["user-role", reseller?.user_id],
    queryFn: async () => {
      if (!reseller?.user_id) return null;
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", reseller.user_id)
        .single();
      if (error) return null;
      return data?.role as UserRole;
    },
    enabled: !!reseller?.user_id && open,
  });

  // Fetch bank accounts
  const { data: bankAccounts = [] } = useQuery({
    queryKey: ["reseller-bank-accounts", reseller?.user_id],
    queryFn: async () => {
      if (!reseller?.user_id) return [];
      const { data, error } = await supabase
        .from("bank_accounts")
        .select("*")
        .eq("user_id", reseller.user_id);
      if (error) throw error;
      return data;
    },
    enabled: !!reseller?.user_id && open,
  });

  // Fetch recent orders
  const { data: recentOrders = [] } = useQuery({
    queryKey: ["reseller-orders", reseller?.user_id],
    queryFn: async () => {
      if (!reseller?.user_id) return [];
      const { data, error } = await supabase
        .from("orders")
        .select("id, order_number, final_amount, order_status, created_at")
        .eq("reseller_id", reseller.user_id)
        .order("created_at", { ascending: false })
        .limit(10);
      if (error) throw error;
      return data;
    },
    enabled: !!reseller?.user_id && open,
  });

  const approveKycMutation = useMutation({
    mutationFn: async (docType: "aadhaar" | "pan") => {
      if (!reseller?.user_id) return;
      
      const updateData: any = {};
      if (docType === "aadhaar") {
        updateData.aadhaar_verified = true;
      } else {
        updateData.pan_verified = true;
      }
      
      const { error } = await supabase
        .from("reseller_details")
        .update(updateData)
        .eq("user_id", reseller.user_id);
      
      if (error) throw error;
      
      // Check if both are now verified
      const { data: resellerData } = await supabase
        .from("reseller_details")
        .select("aadhaar_verified, pan_verified")
        .eq("user_id", reseller.user_id)
        .single();
      
      if (resellerData?.aadhaar_verified && resellerData?.pan_verified) {
        // Update KYC status to verified
        await supabase
          .from("reseller_details")
          .update({ 
            kyc_status: "verified",
            kyc_verified_at: new Date().toISOString(),
          })
          .eq("user_id", reseller.user_id);
        
        await supabase
          .from("profiles")
          .update({ kyc_status: "verified" })
          .eq("user_id", reseller.user_id);
      }
    },
    onSuccess: (_, docType) => {
      queryClient.invalidateQueries({ queryKey: ["reseller-kyc"] });
      queryClient.invalidateQueries({ queryKey: ["resellers-list"] });
      toast.success(`${docType === "aadhaar" ? "Aadhaar" : "PAN"} approved successfully`);
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to approve document");
    },
  });

  const rejectKycMutation = useMutation({
    mutationFn: async () => {
      if (!reseller?.user_id) return;
      
      const { error } = await supabase
        .from("reseller_details")
        .update({ 
          kyc_status: "rejected",
          aadhaar_verified: false,
          pan_verified: false,
        })
        .eq("user_id", reseller.user_id);
      
      if (error) throw error;
      
      await supabase
        .from("profiles")
        .update({ kyc_status: "rejected" })
        .eq("user_id", reseller.user_id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reseller-kyc"] });
      queryClient.invalidateQueries({ queryKey: ["resellers-list"] });
      toast.success("KYC rejected");
      setRejectionReason("");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to reject KYC");
    },
  });

  const resetPasswordMutation = useMutation({
    mutationFn: async () => {
      if (!reseller?.user_id) return;
      
      const response = await supabase.functions.invoke("admin-update-user", {
        body: {
          action: "update_password",
          targetUserId: reseller.user_id,
          newPassword: newPassword,
        },
      });
      
      if (response.error) throw new Error(response.error.message || "Failed to reset password");
      if (response.data?.error) throw new Error(response.data.error);
      
      return response.data;
    },
    onSuccess: () => {
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Password reset successfully");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to reset password");
    },
  });

  const updateRoleMutation = useMutation({
    mutationFn: async (newRole: UserRole) => {
      if (!reseller?.user_id) return;
      
      const response = await supabase.functions.invoke("admin-update-user", {
        body: {
          action: "update_role",
          targetUserId: reseller.user_id,
          newRole: newRole,
        },
      });
      
      if (response.error) throw new Error(response.error.message || "Failed to update role");
      if (response.data?.error) throw new Error(response.data.error);
      
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-role", reseller?.user_id] });
      queryClient.invalidateQueries({ queryKey: ["resellers-list"] });
      setSelectedRole(null);
      toast.success("Role updated successfully");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to update role");
    },
  });

  const handlePasswordReset = () => {
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    
    if (newPassword.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    
    resetPasswordMutation.mutate();
  };

  const handleRoleUpdate = () => {
    if (!selectedRole || selectedRole === userRole) return;
    updateRoleMutation.mutate(selectedRole);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getInitials = (name: string) =>
    name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);

  if (!reseller) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <Avatar className="h-10 w-10">
              <AvatarImage src={reseller.avatar_url || ""} />
              <AvatarFallback className="bg-primary/10 text-primary">
                {getInitials(reseller.full_name)}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-semibold">{reseller.full_name}</p>
              <p className="text-sm text-muted-foreground font-normal">{reseller.email}</p>
            </div>
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="profile" className="mt-4">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="kyc">KYC Documents</TabsTrigger>
            <TabsTrigger value="bank">Bank Accounts</TabsTrigger>
            <TabsTrigger value="sales">Sales</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
          </TabsList>

          <TabsContent value="profile" className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <User className="h-4 w-4" />
                    Contact Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <span>{reseller.email}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <span>{reseller.phone || "Not provided"}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    <span>
                      {reseller.region || reseller.state ? 
                        `${reseller.region || ""} ${reseller.state ? `(${reseller.state})` : ""} ${reseller.pincode ? `- ${reseller.pincode}` : ""}` 
                        : "Not provided"}
                    </span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Shield className="h-4 w-4" />
                    Account Status
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Status</span>
                    <Badge variant={reseller.is_active ? "default" : "destructive"}>
                      {reseller.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">KYC</span>
                    <Badge variant="outline" className={cn(
                      reseller.kyc_status === "verified" && "badge-success",
                      reseller.kyc_status === "pending" && "badge-warning",
                      reseller.kyc_status === "rejected" && "badge-destructive",
                    )}>
                      {reseller.kyc_status}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Role</span>
                    <Badge variant="outline" className="capitalize">
                      {userRole?.replace("_", " ") || "Loading..."}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Referral Code</span>
                    <code className="text-xs bg-muted px-2 py-1 rounded">{reseller.referral_code}</code>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Wallet className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{formatCurrency(reseller.wallet_balance)}</p>
                      <p className="text-sm text-muted-foreground">Wallet Balance</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
                      <ShoppingCart className="h-5 w-5 text-success" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{reseller.sales_count}</p>
                      <p className="text-sm text-muted-foreground">Total Sales</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-info/10 flex items-center justify-center">
                      <Wallet className="h-5 w-5 text-info" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{formatCurrency(reseller.total_earnings)}</p>
                      <p className="text-sm text-muted-foreground">Total Earnings</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="kyc" className="space-y-4 mt-4">
            {kycLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {/* Aadhaar Card */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <FileText className="h-4 w-4" />
                        Aadhaar Card
                      </span>
                      {kycDocs?.aadhaar_verified ? (
                        <Badge className="badge-success gap-1">
                          <CheckCircle2 className="h-3 w-3" />
                          Verified
                        </Badge>
                      ) : kycDocs?.aadhaar_number || kycDocs?.aadhaar_document_url ? (
                        <Badge className="badge-warning gap-1">
                          <Clock className="h-3 w-3" />
                          Pending
                        </Badge>
                      ) : (
                        <Badge variant="outline">Not Submitted</Badge>
                      )}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {kycDocs?.aadhaar_number && (
                      <div>
                        <Label className="text-xs text-muted-foreground">Aadhaar Number</Label>
                        <p className="font-mono">{kycDocs.aadhaar_number}</p>
                      </div>
                    )}
                    {kycDocs?.aadhaar_document_url && (
                      <a
                        href={kycDocs.aadhaar_document_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 text-sm text-primary hover:underline"
                      >
                        <Eye className="h-4 w-4" />
                        View Document
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {(kycDocs?.aadhaar_number || kycDocs?.aadhaar_document_url) && !kycDocs?.aadhaar_verified && (
                      <Button
                        size="sm"
                        className="w-full"
                        onClick={() => approveKycMutation.mutate("aadhaar")}
                        disabled={approveKycMutation.isPending}
                      >
                        {approveKycMutation.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4 mr-2" />
                        )}
                        Approve Aadhaar
                      </Button>
                    )}
                  </CardContent>
                </Card>

                {/* PAN Card */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <FileText className="h-4 w-4" />
                        PAN Card
                      </span>
                      {kycDocs?.pan_verified ? (
                        <Badge className="badge-success gap-1">
                          <CheckCircle2 className="h-3 w-3" />
                          Verified
                        </Badge>
                      ) : kycDocs?.pan_number || kycDocs?.pan_document_url ? (
                        <Badge className="badge-warning gap-1">
                          <Clock className="h-3 w-3" />
                          Pending
                        </Badge>
                      ) : (
                        <Badge variant="outline">Not Submitted</Badge>
                      )}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {kycDocs?.pan_number && (
                      <div>
                        <Label className="text-xs text-muted-foreground">PAN Number</Label>
                        <p className="font-mono">{kycDocs.pan_number}</p>
                      </div>
                    )}
                    {kycDocs?.pan_document_url && (
                      <a
                        href={kycDocs.pan_document_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 text-sm text-primary hover:underline"
                      >
                        <Eye className="h-4 w-4" />
                        View Document
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {(kycDocs?.pan_number || kycDocs?.pan_document_url) && !kycDocs?.pan_verified && (
                      <Button
                        size="sm"
                        className="w-full"
                        onClick={() => approveKycMutation.mutate("pan")}
                        disabled={approveKycMutation.isPending}
                      >
                        {approveKycMutation.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4 mr-2" />
                        )}
                        Approve PAN
                      </Button>
                    )}
                  </CardContent>
                </Card>

                {/* Rejection Section */}
                {kycDocs?.kyc_status !== "verified" && (kycDocs?.aadhaar_number || kycDocs?.aadhaar_document_url || kycDocs?.pan_number || kycDocs?.pan_document_url) && (
                  <Card className="col-span-2">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm flex items-center gap-2 text-destructive">
                        <XCircle className="h-4 w-4" />
                        Reject KYC
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <Textarea
                        placeholder="Enter rejection reason (optional)..."
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        rows={2}
                      />
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => rejectKycMutation.mutate()}
                        disabled={rejectKycMutation.isPending}
                      >
                        {rejectKycMutation.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        ) : (
                          <XCircle className="h-4 w-4 mr-2" />
                        )}
                        Reject All Documents
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </TabsContent>

          <TabsContent value="bank" className="space-y-4 mt-4">
            {bankAccounts.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center text-muted-foreground">
                  No bank accounts added
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {bankAccounts.map((account: any) => (
                  <Card key={account.id}>
                    <CardContent className="py-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{account.account_holder_name}</p>
                          <p className="text-sm text-muted-foreground">
                            {account.bank_name} • {account.account_number}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            IFSC: {account.ifsc_code}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {account.is_primary && (
                            <Badge variant="outline">Primary</Badge>
                          )}
                          <Badge variant={account.is_verified ? "default" : "outline"}>
                            {account.is_verified ? "Verified" : "Pending"}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="sales" className="space-y-4 mt-4">
            {recentOrders.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center text-muted-foreground">
                  No sales yet
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2">
                {recentOrders.map((order: any) => (
                  <Card key={order.id}>
                    <CardContent className="py-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium font-mono text-sm">{order.order_number}</p>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(order.created_at), "dd MMM yyyy, HH:mm")}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge variant="outline" className={cn(
                            order.order_status === "confirmed" && "badge-success",
                            order.order_status === "pending" && "badge-warning",
                            order.order_status === "cancelled" && "badge-destructive",
                          )}>
                            {order.order_status}
                          </Badge>
                          <p className="font-semibold">{formatCurrency(order.final_amount)}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="security" className="space-y-4 mt-4">
            {/* Role Management */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  User Role
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-sm">Current Role</Label>
                    <p className="text-muted-foreground capitalize">{userRole?.replace("_", " ") || "Loading..."}</p>
                  </div>
                </div>
                <Separator />
                <div className="space-y-3">
                  <Label>Change Role</Label>
                  <Select 
                    value={selectedRole || userRole || ""} 
                    onValueChange={(value: UserRole) => setSelectedRole(value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select new role" />
                    </SelectTrigger>
                    <SelectContent>
                      {ROLE_OPTIONS.map((role) => (
                        <SelectItem key={role.value} value={role.value}>
                          <div className="flex flex-col">
                            <span>{role.label}</span>
                            <span className="text-xs text-muted-foreground">{role.description}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {(selectedRole === "super_admin" || selectedRole === "finance") && selectedRole !== userRole && (
                    <Alert>
                      <AlertTriangle className="h-4 w-4" />
                      <AlertDescription className="text-xs">
                        {selectedRole === "super_admin" 
                          ? "Super Admin has full system access including user management and settings." 
                          : "Finance role can manage payouts and financial operations."}
                      </AlertDescription>
                    </Alert>
                  )}
                  <Button 
                    onClick={handleRoleUpdate}
                    disabled={!selectedRole || selectedRole === userRole || updateRoleMutation.isPending}
                    className="w-full"
                  >
                    {updateRoleMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <Save className="h-4 w-4 mr-2" />
                    )}
                    Update Role
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Password Reset */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <KeyRound className="h-4 w-4" />
                  Reset Password
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>New Password</Label>
                  <Input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Confirm Password</Label>
                  <Input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                  />
                </div>
                {newPassword && confirmPassword && newPassword !== confirmPassword && (
                  <p className="text-sm text-destructive">Passwords do not match</p>
                )}
                <Button 
                  onClick={handlePasswordReset}
                  disabled={!newPassword || newPassword.length < 8 || newPassword !== confirmPassword || resetPasswordMutation.isPending}
                  className="w-full"
                >
                  {resetPasswordMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <KeyRound className="h-4 w-4 mr-2" />
                  )}
                  Reset Password
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
