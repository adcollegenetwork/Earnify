import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import {
  Settings,
  Percent,
  Clock,
  IndianRupee,
  Building2,
  Mail,
  Save,
} from "lucide-react";
import { toast } from "sonner";

interface SettingValue {
  key: string;
  value: string;
  description: string;
  category: string;
}

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [hasChanges, setHasChanges] = useState(false);

  const { data: appSettings = [], isLoading } = useQuery({
    queryKey: ["app-settings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("app_settings")
        .select("*")
        .order("category");
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (appSettings.length > 0) {
      const settingsMap: Record<string, string> = {};
      appSettings.forEach((setting) => {
        settingsMap[setting.key] = typeof setting.value === "string" 
          ? setting.value.replace(/^"|"$/g, '') 
          : String(setting.value);
      });
      setSettings(settingsMap);
    }
  }, [appSettings]);

  const updateMutation = useMutation({
    mutationFn: async (updates: { key: string; value: string }[]) => {
      for (const update of updates) {
        const { error } = await supabase
          .from("app_settings")
          .update({ value: update.value })
          .eq("key", update.key);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["app-settings"] });
      toast.success("Settings saved successfully");
      setHasChanges(false);
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to save settings");
    },
  });

  const handleChange = (key: string, value: string) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setHasChanges(true);
  };

  const handleSave = () => {
    const updates = Object.entries(settings).map(([key, value]) => ({
      key,
      value: isNaN(Number(value)) ? `"${value}"` : value,
    }));
    updateMutation.mutate(updates);
  };

  const getSetting = (key: string) => settings[key] || "";

  return (
    <AppLayout
      title="Settings"
      description="Configure system settings and preferences"
    >
      <div className="space-y-6">
        {/* Save Button */}
        <div className="flex justify-end">
          <Button
            onClick={handleSave}
            disabled={!hasChanges || updateMutation.isPending}
          >
            <Save className="h-4 w-4 mr-2" />
            {updateMutation.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </div>

        <Tabs defaultValue="general" className="space-y-4">
          <TabsList>
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="commission">Commission</TabsTrigger>
            <TabsTrigger value="payout">Payout</TabsTrigger>
          </TabsList>

          <TabsContent value="general">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5" />
                  General Settings
                </CardTitle>
                <CardDescription>
                  Basic company and contact information
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="company_name" className="flex items-center gap-2">
                      <Building2 className="h-4 w-4" />
                      Company Name
                    </Label>
                    <Input
                      id="company_name"
                      value={getSetting("company_name")}
                      onChange={(e) => handleChange("company_name", e.target.value)}
                      placeholder="Your company name"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="support_email" className="flex items-center gap-2">
                      <Mail className="h-4 w-4" />
                      Support Email
                    </Label>
                    <Input
                      id="support_email"
                      type="email"
                      value={getSetting("support_email")}
                      onChange={(e) => handleChange("support_email", e.target.value)}
                      placeholder="support@yourcompany.com"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="commission">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Percent className="h-5 w-5" />
                  Commission Settings
                </CardTitle>
                <CardDescription>
                  Configure default commission rates and bonuses
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="default_commission_percentage" className="flex items-center gap-2">
                      <Percent className="h-4 w-4" />
                      Default Commission (%)
                    </Label>
                    <Input
                      id="default_commission_percentage"
                      type="number"
                      min="0"
                      max="100"
                      value={getSetting("default_commission_percentage")}
                      onChange={(e) => handleChange("default_commission_percentage", e.target.value)}
                      placeholder="10"
                    />
                    <p className="text-xs text-muted-foreground">
                      Default commission percentage for new resellers
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="first_sale_bonus_percentage" className="flex items-center gap-2">
                      <Percent className="h-4 w-4" />
                      First Sale Bonus (%)
                    </Label>
                    <Input
                      id="first_sale_bonus_percentage"
                      type="number"
                      min="0"
                      max="100"
                      value={getSetting("first_sale_bonus_percentage")}
                      onChange={(e) => handleChange("first_sale_bonus_percentage", e.target.value)}
                      placeholder="15"
                    />
                    <p className="text-xs text-muted-foreground">
                      Bonus percentage for first sale by a reseller
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="payout">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <IndianRupee className="h-5 w-5" />
                  Payout Settings
                </CardTitle>
                <CardDescription>
                  Configure payout rules and thresholds
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="payout_hold_days" className="flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      Payout Hold Period (Days)
                    </Label>
                    <Input
                      id="payout_hold_days"
                      type="number"
                      min="0"
                      max="90"
                      value={getSetting("payout_hold_days")}
                      onChange={(e) => handleChange("payout_hold_days", e.target.value)}
                      placeholder="7"
                    />
                    <p className="text-xs text-muted-foreground">
                      Number of days to hold payout before approval
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="minimum_payout_amount" className="flex items-center gap-2">
                      <IndianRupee className="h-4 w-4" />
                      Minimum Payout Amount (₹)
                    </Label>
                    <Input
                      id="minimum_payout_amount"
                      type="number"
                      min="0"
                      value={getSetting("minimum_payout_amount")}
                      onChange={(e) => handleChange("minimum_payout_amount", e.target.value)}
                      placeholder="500"
                    />
                    <p className="text-xs text-muted-foreground">
                      Minimum wallet balance required to request payout
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Info Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Settings Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              These settings affect system-wide behavior. Changes will apply immediately after saving.
              Commission and payout settings will only affect new transactions, not existing ones.
            </p>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
