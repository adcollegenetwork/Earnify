import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { KYCDocumentUpload } from "@/components/profile/KYCDocumentUpload";
import { AvatarUpload } from "@/components/profile/AvatarUpload";
import { MyReferrals } from "@/components/profile/MyReferrals";
import {
  User,
  Save,
  Shield,
  Calendar,
  MapPin,
  Link2,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand",
  "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
  "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan",
  "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh",
  "Uttarakhand", "West Bengal"
];

export default function ProfilePage() {
  const { user, profile, role, isReseller } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get("tab") || "profile";
  
  const [formData, setFormData] = useState({
    full_name: "",
    phone: "",
  });
  const [addressData, setAddressData] = useState({
    state: "",
    pincode: "",
  });
  const [hasChanges, setHasChanges] = useState(false);

  const handleTabChange = (value: string) => {
    setSearchParams({ tab: value });
  };

  // Fetch reseller details for address
  const { data: resellerDetails } = useQuery({
    queryKey: ["reseller-details-profile", user?.id],
    queryFn: async () => {
      if (!user?.id || !isReseller) return null;
      const { data, error } = await supabase
        .from("reseller_details")
        .select("state, pincode")
        .eq("user_id", user.id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id && isReseller,
  });

  useEffect(() => {
    if (profile) {
      setFormData({
        full_name: profile.full_name || "",
        phone: profile.phone || "",
      });
    }
  }, [profile]);

  useEffect(() => {
    if (resellerDetails) {
      setAddressData({
        state: resellerDetails.state || "",
        pincode: resellerDetails.pincode || "",
      });
    }
  }, [resellerDetails]);

  const updateMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      // Update profile
      const { error: profileError } = await supabase
        .from("profiles")
        .update(data)
        .eq("user_id", user?.id);
      if (profileError) throw profileError;
      
      // Update reseller address if reseller
      if (isReseller && user?.id) {
        const { error: resellerError } = await supabase
          .from("reseller_details")
          .update({ 
            state: addressData.state, 
            pincode: addressData.pincode 
          })
          .eq("user_id", user.id);
        if (resellerError) throw resellerError;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["reseller-details-profile"] });
      toast.success("Profile updated successfully");
      setHasChanges(false);
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to update profile");
    },
  });

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setHasChanges(true);
  };

  const handleAddressChange = (field: string, value: string) => {
    setAddressData((prev) => ({ ...prev, [field]: value }));
    setHasChanges(true);
  };

  const handleSave = () => {
    updateMutation.mutate(formData);
  };

  const getRoleBadge = () => {
    switch (role) {
      case "super_admin": return { label: "Super Admin", color: "bg-destructive/10 text-destructive border-destructive/20" };
      case "finance": return { label: "Finance", color: "bg-success/10 text-success border-success/20" };
      case "support": return { label: "Support", color: "bg-info/10 text-info border-info/20" };
      default: return { label: "Reseller", color: "bg-warning/10 text-warning border-warning/20" };
    }
  };

  const roleBadge = getRoleBadge();

  return (
    <AppLayout
      title="My Profile"
      description="Manage your personal information and settings"
    >
      <div className="max-w-3xl space-y-6">
        {/* Profile Header */}
        <Card className="overflow-hidden">
          <div className="h-24 bg-gradient-to-r from-primary/20 via-primary/10 to-primary/5" />
          <CardContent className="pt-0">
            <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4 -mt-12">
              <AvatarUpload
                currentAvatarUrl={profile?.avatar_url}
                fullName={profile?.full_name}
              />
              <div className="flex-1 text-center sm:text-left pb-2">
                <h2 className="text-2xl font-bold">{profile?.full_name || "User"}</h2>
                <p className="text-muted-foreground">{profile?.email}</p>
                <div className="flex items-center justify-center sm:justify-start gap-2 mt-2 flex-wrap">
                  <Badge variant="outline" className={roleBadge.color}>
                    <Shield className="h-3 w-3 mr-1" />
                    {roleBadge.label}
                  </Badge>
                  <Badge variant="outline">
                    <Calendar className="h-3 w-3 mr-1" />
                    Joined {profile?.created_at ? format(new Date(profile.created_at), "MMM yyyy") : ""}
                  </Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs for Profile sections */}
        <Tabs value={currentTab} onValueChange={handleTabChange}>
          <TabsList className="grid w-full grid-cols-2 lg:grid-cols-3">
            <TabsTrigger value="profile" className="flex items-center gap-2">
              <User className="h-4 w-4" />
              Profile
            </TabsTrigger>
            {isReseller && (
              <TabsTrigger value="referrals" className="flex items-center gap-2">
                <Link2 className="h-4 w-4" />
                My Referrals
              </TabsTrigger>
            )}
            {isReseller && (
              <TabsTrigger value="kyc" className="flex items-center gap-2">
                <Shield className="h-4 w-4" />
                KYC Documents
              </TabsTrigger>
            )}
          </TabsList>

          {/* Profile Tab */}
          <TabsContent value="profile" className="space-y-6 mt-6">
            {/* Personal Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Personal Information
                </CardTitle>
                <CardDescription>
                  Update your personal details here
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="full_name">Full Name</Label>
                    <Input
                      id="full_name"
                      value={formData.full_name}
                      onChange={(e) => handleChange("full_name", e.target.value)}
                      placeholder="Your full name"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input
                      id="email"
                      type="email"
                      value={profile?.email || ""}
                      disabled
                      className="bg-muted"
                    />
                    <p className="text-xs text-muted-foreground">
                      Email cannot be changed
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => handleChange("phone", e.target.value)}
                      placeholder="+91 9876543210"
                    />
                  </div>
                </div>

                {/* Address Fields - Only for Resellers */}
                {isReseller && (
                  <>
                    <Separator />
                    <div>
                      <h4 className="flex items-center gap-2 font-medium mb-4">
                        <MapPin className="h-4 w-4" />
                        Address Information
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <Label htmlFor="state">State</Label>
                          <Select
                            value={addressData.state}
                            onValueChange={(value) => handleAddressChange("state", value)}
                          >
                            <SelectTrigger id="state">
                              <SelectValue placeholder="Select your state" />
                            </SelectTrigger>
                            <SelectContent>
                              {INDIAN_STATES.map((state) => (
                                <SelectItem key={state} value={state}>
                                  {state}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="pincode">Pincode</Label>
                          <Input
                            id="pincode"
                            type="text"
                            value={addressData.pincode}
                            onChange={(e) => handleAddressChange("pincode", e.target.value)}
                            placeholder="Enter 6-digit pincode"
                            maxLength={6}
                          />
                        </div>
                      </div>
                    </div>
                  </>
                )}

                <Separator />

                <div className="flex justify-end">
                  <Button
                    onClick={handleSave}
                    disabled={!hasChanges || updateMutation.isPending}
                  >
                    <Save className="h-4 w-4 mr-2" />
                    {updateMutation.isPending ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Account Status */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Account Status
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 rounded-lg bg-muted/50">
                    <p className="text-sm text-muted-foreground">Account Status</p>
                    <p className="text-lg font-semibold text-success">Active</p>
                  </div>
                  <div className="p-4 rounded-lg bg-muted/50">
                    <p className="text-sm text-muted-foreground">KYC Status</p>
                    <p className="text-lg font-semibold capitalize">
                      {profile?.kyc_status || "Pending"}
                    </p>
                  </div>
                  <div className="p-4 rounded-lg bg-muted/50">
                    <p className="text-sm text-muted-foreground">Member Since</p>
                    <p className="text-lg font-semibold">
                      {profile?.created_at ? format(new Date(profile.created_at), "dd MMM yyyy") : "-"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Referrals Tab - Only for Resellers */}
          {isReseller && (
            <TabsContent value="referrals" className="mt-6">
              <MyReferrals />
            </TabsContent>
          )}

          {/* KYC Tab - Only for Resellers */}
          {isReseller && (
            <TabsContent value="kyc" className="mt-6">
              <KYCDocumentUpload />
            </TabsContent>
          )}
        </Tabs>
      </div>
    </AppLayout>
  );
}
