import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { 
  ShieldCheck, 
  ShieldX, 
  Clock, 
  Eye,
  FileText,
  Loader2,
  Filter
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { format } from "date-fns";
import { logAuditEvent } from "@/hooks/useAuditLog";

interface KYCVerification {
  id: string;
  user_id: string;
  reseller_name: string;
  reseller_email: string;
  aadhaar_number: string | null;
  aadhaar_document_url: string | null;
  aadhaar_verified: boolean;
  pan_number: string | null;
  pan_document_url: string | null;
  pan_verified: boolean;
  kyc_status: string;
  created_at: string;
}

export default function KYCVerificationPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedKYC, setSelectedKYC] = useState<KYCVerification | null>(null);
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");

  const { data: kycList = [], isLoading } = useQuery({
    queryKey: ["kyc-verifications"],
    queryFn: async () => {
      // Get reseller details with KYC info
      const { data: resellerDetails, error: detailsError } = await supabase
        .from("reseller_details")
        .select("*");

      if (detailsError) throw detailsError;

      // Get profiles for names
      const userIds = resellerDetails?.map(r => r.user_id) || [];
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("user_id, full_name, email")
        .in("user_id", userIds);

      if (profilesError) throw profilesError;

      const profileMap: Record<string, { full_name: string; email: string }> = {};
      profiles?.forEach(p => {
        profileMap[p.user_id] = { full_name: p.full_name, email: p.email };
      });

      return (resellerDetails || []).map(r => ({
        id: r.id,
        user_id: r.user_id,
        reseller_name: profileMap[r.user_id]?.full_name || "Unknown",
        reseller_email: profileMap[r.user_id]?.email || "",
        aadhaar_number: r.aadhaar_number,
        aadhaar_document_url: r.aadhaar_document_url,
        aadhaar_verified: r.aadhaar_verified || false,
        pan_number: r.pan_number,
        pan_document_url: r.pan_document_url,
        pan_verified: r.pan_verified || false,
        kyc_status: r.kyc_status || "pending",
        created_at: r.created_at,
      }));
    },
  });

  const approveMutation = useMutation({
    mutationFn: async ({ userId, documentType }: { userId: string; documentType: "aadhaar" | "pan" | "both" }) => {
      const updates: Record<string, unknown> = {
        kyc_verified_at: new Date().toISOString(),
      };

      if (documentType === "aadhaar" || documentType === "both") {
        updates.aadhaar_verified = true;
      }
      if (documentType === "pan" || documentType === "both") {
        updates.pan_verified = true;
      }

      // Check if both are verified to update overall status
      const { data: current } = await supabase
        .from("reseller_details")
        .select("aadhaar_verified, pan_verified")
        .eq("user_id", userId)
        .single();

      const newAadhaar = documentType === "aadhaar" || documentType === "both" ? true : current?.aadhaar_verified;
      const newPan = documentType === "pan" || documentType === "both" ? true : current?.pan_verified;

      if (newAadhaar && newPan) {
        updates.kyc_status = "verified";
      }

      const { error } = await supabase
        .from("reseller_details")
        .update(updates)
        .eq("user_id", userId);

      if (error) throw error;

      // Sync KYC status to profiles table
      if (newAadhaar && newPan) {
        await supabase
          .from("profiles")
          .update({ kyc_status: "verified" })
          .eq("user_id", userId);
      }

      await logAuditEvent({
        actionType: "kyc_approve",
        entityType: "kyc",
        entityId: userId,
        details: { documentType },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["kyc-verifications"] });
      toast.success("KYC approved successfully");
      setIsReviewOpen(false);
      setSelectedKYC(null);
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to approve KYC");
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ userId, reason }: { userId: string; reason: string }) => {
      const { error } = await supabase
        .from("reseller_details")
        .update({
          kyc_status: "rejected",
          aadhaar_verified: false,
          pan_verified: false,
        })
        .eq("user_id", userId);

      if (error) throw error;

      // Sync KYC status to profiles table
      await supabase
        .from("profiles")
        .update({ kyc_status: "rejected" })
        .eq("user_id", userId);

      await logAuditEvent({
        actionType: "kyc_reject",
        entityType: "kyc",
        entityId: userId,
        details: { reason },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["kyc-verifications"] });
      toast.success("KYC rejected");
      setIsReviewOpen(false);
      setSelectedKYC(null);
      setRejectionReason("");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to reject KYC");
    },
  });

  const filteredList = kycList.filter((kyc) => {
    if (statusFilter === "all") return true;
    return kyc.kyc_status === statusFilter;
  });

  const getStatusBadge = (status: string) => {
    const styles = {
      verified: "badge-success",
      pending: "badge-warning",
      rejected: "badge-destructive",
    };
    const icons = {
      verified: <ShieldCheck className="h-3 w-3" />,
      pending: <Clock className="h-3 w-3" />,
      rejected: <ShieldX className="h-3 w-3" />,
    };
    return (
      <Badge variant="outline" className={cn("gap-1 capitalize", styles[status as keyof typeof styles])}>
        {icons[status as keyof typeof icons]}
        {status}
      </Badge>
    );
  };

  const openReview = (kyc: KYCVerification) => {
    setSelectedKYC(kyc);
    setIsReviewOpen(true);
  };

  return (
    <AppLayout title="KYC Verification" description="Review and verify reseller KYC documents">
      <div className="space-y-6 animate-fade-in">
        {/* Filters */}
        <div className="flex items-center gap-3">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[160px]">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Filter Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="verified">Verified</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>Reseller</TableHead>
                <TableHead>Aadhaar</TableHead>
                <TableHead>PAN</TableHead>
                <TableHead className="text-center">Overall Status</TableHead>
                <TableHead>Joined</TableHead>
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
              ) : filteredList.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No KYC records found
                  </TableCell>
                </TableRow>
              ) : (
                filteredList.map((kyc) => (
                  <TableRow key={kyc.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{kyc.reseller_name}</p>
                        <p className="text-xs text-muted-foreground">{kyc.reseller_email}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      {kyc.aadhaar_number ? (
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-mono">
                            ****{kyc.aadhaar_number.slice(-4)}
                          </span>
                          {kyc.aadhaar_verified ? (
                            <Badge variant="outline" className="badge-success text-xs">Verified</Badge>
                          ) : (
                            <Badge variant="outline" className="badge-warning text-xs">Pending</Badge>
                          )}
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-sm">Not submitted</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {kyc.pan_number ? (
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-mono">{kyc.pan_number}</span>
                          {kyc.pan_verified ? (
                            <Badge variant="outline" className="badge-success text-xs">Verified</Badge>
                          ) : (
                            <Badge variant="outline" className="badge-warning text-xs">Pending</Badge>
                          )}
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-sm">Not submitted</span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      {getStatusBadge(kyc.kyc_status)}
                    </TableCell>
                    <TableCell>
                      {format(new Date(kyc.created_at), "dd MMM yyyy")}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => openReview(kyc)}>
                        <Eye className="h-4 w-4 mr-1" />
                        Review
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Review Dialog */}
        <Dialog open={isReviewOpen} onOpenChange={setIsReviewOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Review KYC - {selectedKYC?.reseller_name}</DialogTitle>
              <DialogDescription>
                Verify the submitted documents for this reseller
              </DialogDescription>
            </DialogHeader>
            
            {selectedKYC && (
              <div className="space-y-6 py-4">
                {/* Aadhaar Section */}
                <div className="border rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      Aadhaar Card
                    </h4>
                    {selectedKYC.aadhaar_verified ? (
                      <Badge className="badge-success">Verified</Badge>
                    ) : (
                      <Badge variant="outline" className="badge-warning">Pending</Badge>
                    )}
                  </div>
                  {selectedKYC.aadhaar_number ? (
                    <>
                      <p className="text-sm">
                        <span className="text-muted-foreground">Number:</span>{" "}
                        <span className="font-mono">{selectedKYC.aadhaar_number}</span>
                      </p>
                      {selectedKYC.aadhaar_document_url && (
                        <a
                          href={selectedKYC.aadhaar_document_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline text-sm"
                        >
                          View Document →
                        </a>
                      )}
                      {!selectedKYC.aadhaar_verified && (
                        <Button
                          size="sm"
                          onClick={() => approveMutation.mutate({ 
                            userId: selectedKYC.user_id, 
                            documentType: "aadhaar" 
                          })}
                          disabled={approveMutation.isPending}
                        >
                          {approveMutation.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                          Approve Aadhaar
                        </Button>
                      )}
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">Not submitted</p>
                  )}
                </div>

                {/* PAN Section */}
                <div className="border rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      PAN Card
                    </h4>
                    {selectedKYC.pan_verified ? (
                      <Badge className="badge-success">Verified</Badge>
                    ) : (
                      <Badge variant="outline" className="badge-warning">Pending</Badge>
                    )}
                  </div>
                  {selectedKYC.pan_number ? (
                    <>
                      <p className="text-sm">
                        <span className="text-muted-foreground">Number:</span>{" "}
                        <span className="font-mono">{selectedKYC.pan_number}</span>
                      </p>
                      {selectedKYC.pan_document_url && (
                        <a
                          href={selectedKYC.pan_document_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline text-sm"
                        >
                          View Document →
                        </a>
                      )}
                      {!selectedKYC.pan_verified && (
                        <Button
                          size="sm"
                          onClick={() => approveMutation.mutate({ 
                            userId: selectedKYC.user_id, 
                            documentType: "pan" 
                          })}
                          disabled={approveMutation.isPending}
                        >
                          {approveMutation.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                          Approve PAN
                        </Button>
                      )}
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">Not submitted</p>
                  )}
                </div>

                {/* Rejection */}
                {selectedKYC.kyc_status !== "verified" && (
                  <div className="border border-destructive/30 rounded-lg p-4 space-y-3">
                    <h4 className="font-medium text-destructive">Reject KYC</h4>
                    <div className="space-y-2">
                      <Label>Rejection Reason</Label>
                      <Textarea
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        placeholder="Provide reason for rejection..."
                      />
                    </div>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => rejectMutation.mutate({
                        userId: selectedKYC.user_id,
                        reason: rejectionReason,
                      })}
                      disabled={!rejectionReason || rejectMutation.isPending}
                    >
                      {rejectMutation.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                      Reject KYC
                    </Button>
                  </div>
                )}
              </div>
            )}

            <DialogFooter>
              {selectedKYC && 
                !selectedKYC.aadhaar_verified && 
                !selectedKYC.pan_verified && 
                selectedKYC.aadhaar_number && 
                selectedKYC.pan_number && (
                <Button
                  onClick={() => approveMutation.mutate({ 
                    userId: selectedKYC.user_id, 
                    documentType: "both" 
                  })}
                  disabled={approveMutation.isPending}
                >
                  {approveMutation.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                  Approve All
                </Button>
              )}
              <Button variant="outline" onClick={() => setIsReviewOpen(false)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
