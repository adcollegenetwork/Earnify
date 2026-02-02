import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { 
  FileText, 
  Upload, 
  CheckCircle, 
  Clock, 
  XCircle,
  AlertCircle,
  Loader2,
  User,
  Camera,
  CreditCard,
} from "lucide-react";
import { toast } from "sonner";

export function KYCDocumentUpload() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [aadhaarNumber, setAadhaarNumber] = useState("");
  const [panNumber, setPanNumber] = useState("");
  const [uploadingAadhaarFront, setUploadingAadhaarFront] = useState(false);
  const [uploadingAadhaarBack, setUploadingAadhaarBack] = useState(false);
  const [uploadingPan, setUploadingPan] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const { data: resellerDetails, isLoading } = useQuery({
    queryKey: ["reseller-details-kyc", user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data, error } = await supabase
        .from("reseller_details")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });

  const updateKYCMutation = useMutation({
    mutationFn: async (data: {
      aadhaar_number?: string;
      aadhaar_front_url?: string;
      aadhaar_back_url?: string;
      aadhaar_document_url?: string;
      pan_number?: string;
      pan_document_url?: string;
      profile_photo_url?: string;
    }) => {
      if (!user?.id) throw new Error("User not found");
      
      const { error } = await supabase
        .from("reseller_details")
        .update({
          ...data,
          kyc_status: "pending", // Reset to pending when documents are updated
        })
        .eq("user_id", user.id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reseller-details-kyc"] });
      toast.success("Document uploaded successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to update");
    },
  });

  const handleFileUpload = async (
    file: File,
    type: "aadhaar_front" | "aadhaar_back" | "pan" | "profile_photo"
  ) => {
    if (!user?.id) return;

    const setUploading = {
      aadhaar_front: setUploadingAadhaarFront,
      aadhaar_back: setUploadingAadhaarBack,
      pan: setUploadingPan,
      profile_photo: setUploadingPhoto,
    }[type];

    setUploading(true);

    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `${user.id}/${type}_${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("kyc-documents")
        .upload(fileName, file, { upsert: true });

      if (uploadError) {
        if (uploadError.message.includes("Bucket not found")) {
          toast.error("Document storage not configured. Please contact support.");
          return;
        }
        throw uploadError;
      }

      const { data: urlData } = supabase.storage
        .from("kyc-documents")
        .getPublicUrl(fileName);

      const updateData: Record<string, string> = {};
      
      if (type === "aadhaar_front") {
        updateData.aadhaar_front_url = urlData.publicUrl;
        updateData.aadhaar_number = aadhaarNumber || resellerDetails?.aadhaar_number || "";
      } else if (type === "aadhaar_back") {
        updateData.aadhaar_back_url = urlData.publicUrl;
      } else if (type === "pan") {
        updateData.pan_document_url = urlData.publicUrl;
        updateData.pan_number = panNumber || resellerDetails?.pan_number || "";
      } else if (type === "profile_photo") {
        updateData.profile_photo_url = urlData.publicUrl;
      }

      await updateKYCMutation.mutateAsync(updateData);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : "Upload failed";
      toast.error(errorMessage);
    } finally {
      setUploading(false);
    }
  };

  const getStatusBadge = (verified: boolean | null) => {
    if (verified === true) {
      return (
        <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/20">
          <CheckCircle className="h-3 w-3 mr-1" />
          Verified
        </Badge>
      );
    } else if (verified === false) {
      return (
        <Badge variant="outline" className="bg-red-500/10 text-red-600 border-red-500/20">
          <XCircle className="h-3 w-3 mr-1" />
          Rejected
        </Badge>
      );
    } else {
      return (
        <Badge variant="outline" className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20">
          <Clock className="h-3 w-3 mr-1" />
          Pending
        </Badge>
      );
    }
  };

  const getOverallStatus = () => {
    const kycStatus = resellerDetails?.kyc_status;
    switch (kycStatus) {
      case "verified":
        return { label: "Verified", color: "bg-green-500/10 text-green-600 border-green-500/20", icon: CheckCircle };
      case "rejected":
        return { label: "Rejected", color: "bg-red-500/10 text-red-600 border-red-500/20", icon: XCircle };
      case "pending":
        return { label: "Pending Review", color: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20", icon: Clock };
      default:
        return { label: "Not Submitted", color: "bg-muted text-muted-foreground", icon: AlertCircle };
    }
  };

  const isKYCComplete = () => {
    return (
      resellerDetails?.aadhaar_number &&
      resellerDetails?.aadhaar_front_url &&
      resellerDetails?.aadhaar_back_url &&
      resellerDetails?.pan_number &&
      resellerDetails?.pan_document_url &&
      resellerDetails?.profile_photo_url
    );
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  if (!resellerDetails) {
    return (
      <Card>
        <CardContent className="py-8">
          <p className="text-center text-muted-foreground">
            Reseller account not found. Please contact support.
          </p>
        </CardContent>
      </Card>
    );
  }

  const overallStatus = getOverallStatus();
  const OverallIcon = overallStatus.icon;
  const isVerified = resellerDetails.kyc_status === "verified";

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              KYC Documents
            </CardTitle>
            <CardDescription>
              Upload your identity documents for verification
            </CardDescription>
          </div>
          <Badge variant="outline" className={overallStatus.color}>
            <OverallIcon className="h-3 w-3 mr-1" />
            {overallStatus.label}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Profile Photo Section */}
        <div className="space-y-4 p-4 border rounded-lg">
          <div className="flex items-center justify-between">
            <h4 className="font-medium flex items-center gap-2">
              <Camera className="h-4 w-4" />
              Profile Photo *
            </h4>
            {resellerDetails.profile_photo_url ? (
              <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/20">
                <CheckCircle className="h-3 w-3 mr-1" />
                Uploaded
              </Badge>
            ) : (
              <Badge variant="outline" className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20">
                Required
              </Badge>
            )}
          </div>
          
          <div className="flex items-center gap-4">
            {resellerDetails.profile_photo_url ? (
              <div className="w-24 h-24 rounded-lg overflow-hidden bg-muted">
                <img 
                  src={resellerDetails.profile_photo_url} 
                  alt="Profile" 
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="w-24 h-24 rounded-lg bg-muted flex items-center justify-center">
                <User className="h-8 w-8 text-muted-foreground" />
              </div>
            )}
            <div className="flex-1 space-y-2">
              <Label>Upload passport size photo</Label>
              <div className="flex items-center gap-2">
                <Input
                  type="file"
                  accept=".jpg,.jpeg,.png"
                  disabled={isVerified || uploadingPhoto}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileUpload(file, "profile_photo");
                  }}
                  className="flex-1"
                />
                {uploadingPhoto && <Loader2 className="h-4 w-4 animate-spin" />}
              </div>
            </div>
          </div>
        </div>

        {/* Aadhaar Card Section */}
        <div className="space-y-4 p-4 border rounded-lg">
          <div className="flex items-center justify-between">
            <h4 className="font-medium flex items-center gap-2">
              <CreditCard className="h-4 w-4" />
              Aadhaar Card *
            </h4>
            {getStatusBadge(resellerDetails.aadhaar_verified)}
          </div>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="aadhaar">Aadhaar Number</Label>
              <Input
                id="aadhaar"
                placeholder="1234 5678 9012"
                value={aadhaarNumber || resellerDetails.aadhaar_number || ""}
                onChange={(e) => setAadhaarNumber(e.target.value)}
                disabled={isVerified}
                maxLength={14}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Front Side */}
              <div className="space-y-2">
                <Label>Front Side</Label>
                <div className="flex items-center gap-2">
                  <Input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    disabled={isVerified || uploadingAadhaarFront}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileUpload(file, "aadhaar_front");
                    }}
                    className="flex-1"
                  />
                  {uploadingAadhaarFront && <Loader2 className="h-4 w-4 animate-spin" />}
                </div>
                {resellerDetails.aadhaar_front_url && (
                  <p className="text-xs text-green-600">✓ Front uploaded</p>
                )}
              </div>

              {/* Back Side */}
              <div className="space-y-2">
                <Label>Back Side</Label>
                <div className="flex items-center gap-2">
                  <Input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    disabled={isVerified || uploadingAadhaarBack}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileUpload(file, "aadhaar_back");
                    }}
                    className="flex-1"
                  />
                  {uploadingAadhaarBack && <Loader2 className="h-4 w-4 animate-spin" />}
                </div>
                {resellerDetails.aadhaar_back_url && (
                  <p className="text-xs text-green-600">✓ Back uploaded</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* PAN Card Section */}
        <div className="space-y-4 p-4 border rounded-lg">
          <div className="flex items-center justify-between">
            <h4 className="font-medium flex items-center gap-2">
              <CreditCard className="h-4 w-4" />
              PAN Card *
            </h4>
            {getStatusBadge(resellerDetails.pan_verified)}
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="pan">PAN Number</Label>
              <Input
                id="pan"
                placeholder="ABCDE1234F"
                value={panNumber || resellerDetails.pan_number || ""}
                onChange={(e) => setPanNumber(e.target.value.toUpperCase())}
                disabled={isVerified}
                maxLength={10}
              />
            </div>
            
            <div className="space-y-2">
              <Label>Upload PAN Card</Label>
              <div className="flex items-center gap-2">
                <Input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  disabled={isVerified || uploadingPan}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileUpload(file, "pan");
                  }}
                  className="flex-1"
                />
                {uploadingPan && <Loader2 className="h-4 w-4 animate-spin" />}
              </div>
              {resellerDetails.pan_document_url && (
                <p className="text-xs text-green-600">✓ Document uploaded</p>
              )}
            </div>
          </div>
        </div>

        {/* Completion Status */}
        {!isKYCComplete() && (
          <div className="flex items-start gap-3 p-4 bg-yellow-500/10 rounded-lg border border-yellow-500/20">
            <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium text-yellow-700">Documents Required</p>
              <p className="text-yellow-600">
                Please upload all documents: Profile Photo, Aadhaar Front & Back, and PAN Card
              </p>
            </div>
          </div>
        )}

        {/* Info Message */}
        <div className="flex items-start gap-3 p-4 bg-muted/50 rounded-lg">
          <AlertCircle className="h-5 w-5 text-muted-foreground mt-0.5" />
          <div className="text-sm text-muted-foreground">
            <p className="font-medium">Important Notes:</p>
            <ul className="list-disc list-inside mt-1 space-y-1">
              <li>Upload clear, readable documents in PDF, JPG, or PNG format</li>
              <li>Documents will be verified within 24-48 hours</li>
              <li>Ensure all details are clearly visible</li>
              <li>Profile photo should be passport size with clear face visibility</li>
            </ul>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
