import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { KYCDocumentUpload } from "@/components/profile/KYCDocumentUpload";
import { AvatarUpload } from "@/components/profile/AvatarUpload";
import {
  User,
  Save,
  Shield,
  Calendar,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

export default function ProfilePage() {
  const { user, profile, role, isReseller } = useAuth();
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    full_name: "",
    phone: "",
  });
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    if (profile) {
      setFormData({
        full_name: profile.full_name || "",
        phone: profile.phone || "",
      });
    }
  }, [profile]);

  const updateMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const { error } = await supabase
        .from("profiles")
        .update(data)
        .eq("user_id", user?.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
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

  const handleSave = () => {
    updateMutation.mutate(formData);
  };


  const getRoleBadge = () => {
    switch (role) {
      case "super_admin": return { label: "Super Admin", color: "bg-red-500/10 text-red-600 border-red-500/20" };
      case "finance": return { label: "Finance", color: "bg-green-500/10 text-green-600 border-green-500/20" };
      case "support": return { label: "Support", color: "bg-purple-500/10 text-purple-600 border-purple-500/20" };
      default: return { label: "Reseller", color: "bg-orange-500/10 text-orange-600 border-orange-500/20" };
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
                <p className="text-lg font-semibold text-green-600">Active</p>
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

        {/* KYC Document Upload - Only for Resellers */}
        {isReseller && <KYCDocumentUpload />}
      </div>
    </AppLayout>
  );
}
