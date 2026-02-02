import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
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
  Globe,
  Shield,
  ShieldCheck,
  Brush,
} from "lucide-react";
import { toast } from "sonner";
import { SecurityTab } from "@/components/settings/SecurityTab";
import { PrivacyTab } from "@/components/settings/PrivacyTab";
import { BrandingTab } from "@/components/settings/BrandingTab";
import { useAuth } from "@/lib/auth";

interface SettingValue {
  key: string;
  value: string;
  description: string;
  category: string;
}

// Email Digest Frequency Options
const DIGEST_FREQUENCIES = [
  { value: "realtime", label: "Real-time", description: "Instant notifications" },
  { value: "daily", label: "Daily Digest", description: "Once per day at 9 AM" },
  { value: "weekly", label: "Weekly Digest", description: "Every Monday at 9 AM" },
  { value: "monthly", label: "Monthly Digest", description: "First day of month" },
];

// Quiet Hours Options
const QUIET_HOURS = [
  { value: "none", label: "No quiet hours" },
  { value: "night", label: "10 PM - 8 AM" },
  { value: "work", label: "6 PM - 9 AM (Non-work hours)" },
  { value: "custom", label: "Custom" },
];

// Notifications Tab Component
function NotificationsTab({ 
  settings, 
  handleChange 
}: { 
  settings: Record<string, string>; 
  handleChange: (key: string, value: string) => void;
}) {
  const getBoolean = (key: string) => settings[key] === "true";
  const [digestFrequency, setDigestFrequency] = useState(() => 
    localStorage.getItem("email_digest_frequency") || "realtime"
  );
  const [quietHours, setQuietHours] = useState(() => 
    localStorage.getItem("quiet_hours") || "none"
  );
  const [pushEnabled, setPushEnabled] = useState(() => 
    localStorage.getItem("push_notifications") === "true"
  );
  const [smsEnabled, setSmsEnabled] = useState(() => 
    localStorage.getItem("sms_notifications") === "true"
  );

  const handleDigestChange = (value: string) => {
    setDigestFrequency(value);
    localStorage.setItem("email_digest_frequency", value);
    toast.success(`Email digest set to ${DIGEST_FREQUENCIES.find(f => f.value === value)?.label}`);
  };

  const handleQuietHoursChange = (value: string) => {
    setQuietHours(value);
    localStorage.setItem("quiet_hours", value);
    toast.success(`Quiet hours updated`);
  };

  const handlePushToggle = (checked: boolean) => {
    setPushEnabled(checked);
    localStorage.setItem("push_notifications", String(checked));
    if (checked) {
      toast.info("Push notifications will be available soon");
    }
  };

  const handleSmsToggle = (checked: boolean) => {
    setSmsEnabled(checked);
    localStorage.setItem("sms_notifications", String(checked));
    if (checked) {
      toast.info("SMS notifications will be available soon");
    }
  };

  return (
    <TabsContent value="notifications" className="space-y-6 animate-fade-in">
      {/* Email Digest Frequency Card */}
      <Card className="card-hover">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            Email Digest Frequency
          </CardTitle>
          <CardDescription>
            Choose how often you want to receive email notifications
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {DIGEST_FREQUENCIES.map((freq) => (
              <button
                key={freq.value}
                onClick={() => handleDigestChange(freq.value)}
                className={cn(
                  "flex flex-col items-center justify-center p-4 rounded-lg border-2 transition-all hover:scale-[1.02]",
                  digestFrequency === freq.value
                    ? "border-primary bg-primary/5 text-primary"
                    : "border-border hover:border-primary/50"
                )}
              >
                <span className="font-medium text-sm">{freq.label}</span>
                <span className="text-xs text-muted-foreground mt-1">{freq.description}</span>
              </button>
            ))}
          </div>

          <Separator className="my-4" />

          {/* Quiet Hours */}
          <div className="space-y-3">
            <Label className="text-base">Quiet Hours (Do Not Disturb)</Label>
            <p className="text-sm text-muted-foreground">
              Pause notifications during specific hours
            </p>
            <Select value={quietHours} onValueChange={handleQuietHoursChange}>
              <SelectTrigger className="w-full max-w-xs">
                <SelectValue placeholder="Select quiet hours" />
              </SelectTrigger>
              <SelectContent>
                {QUIET_HOURS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Notification Channels Card */}
      <Card className="card-hover">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-primary" />
            Notification Channels
          </CardTitle>
          <CardDescription>
            Choose how you want to receive notifications
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors">
            <div className="space-y-0.5">
              <Label className="text-base flex items-center gap-2">
                <Mail className="h-4 w-4" />
                Email Notifications
              </Label>
              <p className="text-sm text-muted-foreground">
                Receive notifications via email
              </p>
            </div>
            <Switch defaultChecked disabled />
          </div>

          <Separator />

          <div className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors">
            <div className="space-y-0.5">
              <Label className="text-base flex items-center gap-2">
                Push Notifications
                <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">Coming Soon</span>
              </Label>
              <p className="text-sm text-muted-foreground">
                Receive browser push notifications
              </p>
            </div>
            <Switch
              checked={pushEnabled}
              onCheckedChange={handlePushToggle}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors">
            <div className="space-y-0.5">
              <Label className="text-base flex items-center gap-2">
                SMS Notifications
                <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">Coming Soon</span>
              </Label>
              <p className="text-sm text-muted-foreground">
                Receive important alerts via SMS
              </p>
            </div>
            <Switch
              checked={smsEnabled}
              onCheckedChange={handleSmsToggle}
            />
          </div>
        </CardContent>
      </Card>

      {/* Email Notification Types Card */}
      <Card className="card-hover">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-primary" />
            Email Notification Types
          </CardTitle>
          <CardDescription>
            Configure which email notifications you want to receive
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors">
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
          
          <div className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors">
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
          
          <div className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors">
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
          
          <div className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors">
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
          
          <div className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors">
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
          
          <div className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors">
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
        </CardContent>
      </Card>
    </TabsContent>
  );
}

// Language options
const LANGUAGES = [
  { code: "en", name: "English", nativeName: "English", flag: "🇺🇸" },
  { code: "hi", name: "Hindi", nativeName: "हिन्दी", flag: "🇮🇳" },
  { code: "ta", name: "Tamil", nativeName: "தமிழ்", flag: "🇮🇳" },
  { code: "te", name: "Telugu", nativeName: "తెలుగు", flag: "🇮🇳" },
  { code: "bn", name: "Bengali", nativeName: "বাংলা", flag: "🇮🇳" },
  { code: "mr", name: "Marathi", nativeName: "मराठी", flag: "🇮🇳" },
  { code: "gu", name: "Gujarati", nativeName: "ગુજરાતી", flag: "🇮🇳" },
  { code: "kn", name: "Kannada", nativeName: "ಕನ್ನಡ", flag: "🇮🇳" },
  { code: "ml", name: "Malayalam", nativeName: "മലയാളം", flag: "🇮🇳" },
  { code: "pa", name: "Punjabi", nativeName: "ਪੰਜਾਬੀ", flag: "🇮🇳" },
];

// Appearance Tab Component
function AppearanceTab() {
  const { theme, setTheme } = useTheme();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    return localStorage.getItem("sidebar-collapsed") === "true";
  });
  const [fontSize, setFontSize] = useState(() => {
    return localStorage.getItem("app-font-size") || "medium";
  });
  const [density, setDensity] = useState(() => {
    return localStorage.getItem("app-density") || "comfortable";
  });
  const [language, setLanguage] = useState(() => {
    return localStorage.getItem("app-language") || "en";
  });
  const [reduceMotion, setReduceMotion] = useState(() => {
    return localStorage.getItem("reduce-motion") === "true";
  });

  const handleSidebarChange = (collapsed: boolean) => {
    setSidebarCollapsed(collapsed);
    localStorage.setItem("sidebar-collapsed", String(collapsed));
  };

  const handleFontSizeChange = (size: string) => {
    setFontSize(size);
    localStorage.setItem("app-font-size", size);
    document.documentElement.setAttribute("data-font-size", size);
  };

  const handleDensityChange = (value: string) => {
    setDensity(value);
    localStorage.setItem("app-density", value);
    document.documentElement.setAttribute("data-density", value);
  };

  const handleLanguageChange = (lang: string) => {
    setLanguage(lang);
    localStorage.setItem("app-language", lang);
    document.documentElement.setAttribute("lang", lang);
    toast.success(`Language changed to ${LANGUAGES.find(l => l.code === lang)?.name || lang}`);
  };

  const handleReduceMotionChange = (reduce: boolean) => {
    setReduceMotion(reduce);
    localStorage.setItem("reduce-motion", String(reduce));
    document.documentElement.setAttribute("data-reduce-motion", String(reduce));
    toast.success(reduce ? "Animations reduced" : "Animations enabled");
  };

  // Apply saved preferences on mount
  useEffect(() => {
    if (fontSize) {
      document.documentElement.setAttribute("data-font-size", fontSize);
    }
    if (density) {
      document.documentElement.setAttribute("data-density", density);
    }
    if (language) {
      document.documentElement.setAttribute("lang", language);
    }
    if (reduceMotion) {
      document.documentElement.setAttribute("data-reduce-motion", String(reduceMotion));
    }
  }, []);

  return (
    <TabsContent value="appearance" className="animate-fade-in">
      <Card className="card-hover">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-primary" />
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
                className="flex flex-col gap-2 h-auto py-4 transition-all hover:scale-105"
                onClick={() => setTheme("light")}
              >
                <Sun className="h-5 w-5" />
                <span>Light</span>
              </Button>
              <Button
                variant={theme === "dark" ? "default" : "outline"}
                className="flex flex-col gap-2 h-auto py-4 transition-all hover:scale-105"
                onClick={() => setTheme("dark")}
              >
                <Moon className="h-5 w-5" />
                <span>Dark</span>
              </Button>
              <Button
                variant={theme === "system" ? "default" : "outline"}
                className="flex flex-col gap-2 h-auto py-4 transition-all hover:scale-105"
                onClick={() => setTheme("system")}
              >
                <Monitor className="h-5 w-5" />
                <span>System</span>
              </Button>
            </div>
          </div>

          <Separator />

          {/* Font Size */}
          <div className="space-y-3">
            <Label className="text-base">Font Size</Label>
            <p className="text-sm text-muted-foreground">
              Adjust the text size throughout the application
            </p>
            <div className="grid grid-cols-3 gap-3">
              <Button
                variant={fontSize === "small" ? "default" : "outline"}
                className="flex flex-col gap-2 h-auto py-4 transition-all hover:scale-105"
                onClick={() => handleFontSizeChange("small")}
              >
                <span className="text-xs font-medium">Aa</span>
                <span>Small</span>
              </Button>
              <Button
                variant={fontSize === "medium" ? "default" : "outline"}
                className="flex flex-col gap-2 h-auto py-4 transition-all hover:scale-105"
                onClick={() => handleFontSizeChange("medium")}
              >
                <span className="text-sm font-medium">Aa</span>
                <span>Medium</span>
              </Button>
              <Button
                variant={fontSize === "large" ? "default" : "outline"}
                className="flex flex-col gap-2 h-auto py-4 transition-all hover:scale-105"
                onClick={() => handleFontSizeChange("large")}
              >
                <span className="text-base font-medium">Aa</span>
                <span>Large</span>
              </Button>
            </div>
          </div>

          <Separator />

          {/* Density Settings */}
          <div className="space-y-3">
            <Label className="text-base">Content Density</Label>
            <p className="text-sm text-muted-foreground">
              Control spacing and padding in the interface
            </p>
            <div className="grid grid-cols-3 gap-3">
              <Button
                variant={density === "compact" ? "default" : "outline"}
                className="flex flex-col gap-2 h-auto py-4 transition-all hover:scale-105"
                onClick={() => handleDensityChange("compact")}
              >
                <div className="flex flex-col gap-0.5">
                  <div className="w-6 h-1 bg-current rounded" />
                  <div className="w-6 h-1 bg-current rounded" />
                  <div className="w-6 h-1 bg-current rounded" />
                </div>
                <span>Compact</span>
              </Button>
              <Button
                variant={density === "comfortable" ? "default" : "outline"}
                className="flex flex-col gap-2 h-auto py-4 transition-all hover:scale-105"
                onClick={() => handleDensityChange("comfortable")}
              >
                <div className="flex flex-col gap-1">
                  <div className="w-6 h-1 bg-current rounded" />
                  <div className="w-6 h-1 bg-current rounded" />
                  <div className="w-6 h-1 bg-current rounded" />
                </div>
                <span>Comfortable</span>
              </Button>
              <Button
                variant={density === "spacious" ? "default" : "outline"}
                className="flex flex-col gap-2 h-auto py-4 transition-all hover:scale-105"
                onClick={() => handleDensityChange("spacious")}
              >
                <div className="flex flex-col gap-1.5">
                  <div className="w-6 h-1 bg-current rounded" />
                  <div className="w-6 h-1 bg-current rounded" />
                  <div className="w-6 h-1 bg-current rounded" />
                </div>
                <span>Spacious</span>
              </Button>
            </div>
          </div>

          <Separator />

          {/* Language Selection */}
          <div className="space-y-3">
            <Label className="text-base flex items-center gap-2">
              <Globe className="h-4 w-4" />
              Language / Locale
            </Label>
            <p className="text-sm text-muted-foreground">
              Choose your preferred language for the application
            </p>
            <Select value={language} onValueChange={handleLanguageChange}>
              <SelectTrigger className="w-full max-w-xs">
                <SelectValue placeholder="Select language" />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGES.map((lang) => (
                  <SelectItem key={lang.code} value={lang.code}>
                    <span className="flex items-center gap-2">
                      <span>{lang.flag}</span>
                      <span>{lang.name}</span>
                      <span className="text-muted-foreground">({lang.nativeName})</span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Separator />

          {/* Layout & Animation Options */}
          <div className="space-y-4">
            <div>
              <Label className="text-base">Layout & Accessibility</Label>
              <p className="text-sm text-muted-foreground">
                Customize the application layout and accessibility features
              </p>
            </div>
            
            <div className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors">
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

            <div className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors">
              <div className="space-y-0.5">
                <Label className="flex items-center gap-2">
                  Reduce Motion
                </Label>
                <p className="text-sm text-muted-foreground">
                  Minimize animations for accessibility
                </p>
              </div>
              <Switch
                checked={reduceMotion}
                onCheckedChange={handleReduceMotionChange}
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
  const { isAdmin } = useAuth();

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
            className="transition-all hover:scale-105"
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
            {isAdmin && (
              <TabsTrigger value="branding" className="flex items-center gap-1">
                <Brush className="h-3.5 w-3.5" />
                Branding
              </TabsTrigger>
            )}
            <TabsTrigger value="security" className="flex items-center gap-1">
              <Shield className="h-3.5 w-3.5" />
              Security
            </TabsTrigger>
            <TabsTrigger value="privacy" className="flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5" />
              Privacy
            </TabsTrigger>
          </TabsList>

          <TabsContent value="general" className="animate-fade-in">
            <Card className="card-hover">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-primary" />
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
                      className="transition-all focus:ring-2 focus:ring-primary/20"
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
                      className="transition-all focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>


          <TabsContent value="payout" className="animate-fade-in">
            <Card className="card-hover">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <IndianRupee className="h-5 w-5 text-primary" />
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
                      className="transition-all focus:ring-2 focus:ring-primary/20"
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
                      className="transition-all focus:ring-2 focus:ring-primary/20"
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
          {isAdmin && <BrandingTab />}
          <SecurityTab />
          <PrivacyTab />
        </Tabs>

        {/* Info Card */}
        <Card className="card-hover">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-primary" />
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