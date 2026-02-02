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
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useTheme } from "next-themes";
import {
  Settings,
  Clock,
  IndianRupee,
  Building2,
  Mail,
  Save,
  Bell,
  Palette,
  Sun,
  Moon,
  Monitor,
  Layout,
} from "lucide-react";
import { toast } from "sonner";

interface SettingValue {
  key: string;
  value: string;
  description: string;
  category: string;
}

// Notifications Tab Component
function NotificationsTab({ 
  settings, 
  handleChange 
}: { 
  settings: Record<string, string>; 
  handleChange: (key: string, value: string) => void;
}) {
  const getBoolean = (key: string) => settings[key] === "true";

  return (
    <TabsContent value="notifications">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Email Notifications
          </CardTitle>
          <CardDescription>
            Configure which email notifications you want to receive
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-base">Order Confirmations</Label>
                <p className="text-sm text-muted-foreground">
                  Receive email when a new order is placed
                </p>
              </div>
              <Switch
                checked={getBoolean("notify_order_confirmation")}
                onCheckedChange={(checked) => 
                  handleChange("notify_order_confirmation", String(checked))
                }
              />
            </div>
            
            <Separator />
            
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-base">Commission Approvals</Label>
                <p className="text-sm text-muted-foreground">
                  Receive email when your commission is approved
                </p>
              </div>
              <Switch
                checked={getBoolean("notify_commission_approved")}
                onCheckedChange={(checked) => 
                  handleChange("notify_commission_approved", String(checked))
                }
              />
            </div>
            
            <Separator />
            
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-base">Payout Updates</Label>
                <p className="text-sm text-muted-foreground">
                  Receive email when payout status changes
                </p>
              </div>
              <Switch
                checked={getBoolean("notify_payout_updates")}
                onCheckedChange={(checked) => 
                  handleChange("notify_payout_updates", String(checked))
                }
              />
            </div>
            
            <Separator />
            
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-base">KYC Status Updates</Label>
                <p className="text-sm text-muted-foreground">
                  Receive email when KYC verification status changes
                </p>
              </div>
              <Switch
                checked={getBoolean("notify_kyc_updates")}
                onCheckedChange={(checked) => 
                  handleChange("notify_kyc_updates", String(checked))
                }
              />
            </div>
            
            <Separator />
            
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-base">Weekly Summary</Label>
                <p className="text-sm text-muted-foreground">
                  Receive weekly performance summary email
                </p>
              </div>
              <Switch
                checked={getBoolean("notify_weekly_summary")}
                onCheckedChange={(checked) => 
                  handleChange("notify_weekly_summary", String(checked))
                }
              />
            </div>
            
            <Separator />
            
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-base">Marketing & Announcements</Label>
                <p className="text-sm text-muted-foreground">
                  Receive emails about new products and promotions
                </p>
              </div>
              <Switch
                checked={getBoolean("notify_marketing")}
                onCheckedChange={(checked) => 
                  handleChange("notify_marketing", String(checked))
                }
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </TabsContent>
  );
}

// Appearance Tab Component
function AppearanceTab() {
  const { theme, setTheme } = useTheme();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    return localStorage.getItem("sidebar-collapsed") === "true";
  });

  const handleSidebarChange = (collapsed: boolean) => {
    setSidebarCollapsed(collapsed);
    localStorage.setItem("sidebar-collapsed", String(collapsed));
  };

  return (
    <TabsContent value="appearance">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="h-5 w-5" />
            Appearance Settings
          </CardTitle>
          <CardDescription>
            Customize the look and feel of the application
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Theme Selection */}
          <div className="space-y-3">
            <Label className="text-base">Theme</Label>
            <p className="text-sm text-muted-foreground">
              Choose your preferred color theme
            </p>
            <div className="grid grid-cols-3 gap-3">
              <Button
                variant={theme === "light" ? "default" : "outline"}
                className="flex flex-col gap-2 h-auto py-4"
                onClick={() => setTheme("light")}
              >
                <Sun className="h-5 w-5" />
                <span>Light</span>
              </Button>
              <Button
                variant={theme === "dark" ? "default" : "outline"}
                className="flex flex-col gap-2 h-auto py-4"
                onClick={() => setTheme("dark")}
              >
                <Moon className="h-5 w-5" />
                <span>Dark</span>
              </Button>
              <Button
                variant={theme === "system" ? "default" : "outline"}
                className="flex flex-col gap-2 h-auto py-4"
                onClick={() => setTheme("system")}
              >
                <Monitor className="h-5 w-5" />
                <span>System</span>
              </Button>
            </div>
          </div>

          <Separator />

          {/* Layout Options */}
          <div className="space-y-4">
            <div>
              <Label className="text-base">Layout</Label>
              <p className="text-sm text-muted-foreground">
                Customize the application layout
              </p>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="flex items-center gap-2">
                  <Layout className="h-4 w-4" />
                  Compact Sidebar
                </Label>
                <p className="text-sm text-muted-foreground">
                  Use a smaller sidebar by default
                </p>
              </div>
              <Switch
                checked={sidebarCollapsed}
                onCheckedChange={handleSidebarChange}
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </TabsContent>
  );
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
          <TabsList className="flex-wrap h-auto gap-1">
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="payout">Payout</TabsTrigger>
            <TabsTrigger value="notifications">Notifications</TabsTrigger>
            <TabsTrigger value="appearance">Appearance</TabsTrigger>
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

          <NotificationsTab settings={settings} handleChange={handleChange} />
          <AppearanceTab />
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
