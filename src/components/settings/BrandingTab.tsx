import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { TabsContent } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import {
  Building2,
  Palette,
  ImageIcon,
  Save,
  Loader2,
  Upload,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";

interface BusinessInfo {
  name: string;
  tagline: string;
  email: string;
  phone: string;
  address: string;
}

interface Colors {
  primary: string;
  secondary: string;
  accent: string;
  navbar: string;
  icons: string;
}

interface Logo {
  url: string;
  favicon: string;
}

export function BrandingTab() {
  const queryClient = useQueryClient();
  
  const [businessInfo, setBusinessInfo] = useState<BusinessInfo>({
    name: "Technosters",
    tagline: "Empowering Resellers",
    email: "",
    phone: "",
    address: "",
  });
  
  const [colors, setColors] = useState<Colors>({
    primary: "0 72% 51%",
    secondary: "0 0% 6%",
    accent: "0 80% 96%",
    navbar: "0 0% 6%",
    icons: "0 72% 51%",
  });
  
  const [logo, setLogo] = useState<Logo>({
    url: "",
    favicon: "",
  });

  const { data: brandingSettings, isLoading } = useQuery({
    queryKey: ["branding-settings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("branding_settings")
        .select("*");
      
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (brandingSettings) {
      const businessData = brandingSettings.find(s => s.setting_key === "business_info");
      const colorsData = brandingSettings.find(s => s.setting_key === "colors");
      const logoData = brandingSettings.find(s => s.setting_key === "logo");

      if (businessData?.setting_value) {
        setBusinessInfo(businessData.setting_value as unknown as BusinessInfo);
      }
      if (colorsData?.setting_value) {
        setColors(colorsData.setting_value as unknown as Colors);
      }
      if (logoData?.setting_value) {
        setLogo(logoData.setting_value as unknown as Logo);
      }
    }
  }, [brandingSettings]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const updates = [
        { setting_key: "business_info", setting_value: JSON.parse(JSON.stringify(businessInfo)) },
        { setting_key: "colors", setting_value: JSON.parse(JSON.stringify(colors)) },
        { setting_key: "logo", setting_value: JSON.parse(JSON.stringify(logo)) },
      ];

      for (const update of updates) {
        const { error } = await supabase
          .from("branding_settings")
          .update({ setting_value: update.setting_value })
          .eq("setting_key", update.setting_key);
        
        if (error) throw error;
      }

      // Apply colors to CSS variables
      applyColors(colors);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["branding-settings"] });
      toast.success("Branding settings saved successfully");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to save settings");
    },
  });

  const applyColors = (colorSettings: Colors) => {
    const root = document.documentElement;
    root.style.setProperty("--primary", colorSettings.primary);
    root.style.setProperty("--sidebar-background", colorSettings.navbar);
    root.style.setProperty("--sidebar-primary", colorSettings.icons);
    root.style.setProperty("--accent", colorSettings.accent);
    root.style.setProperty("--ring", colorSettings.primary);
  };

  const resetToDefaults = () => {
    setColors({
      primary: "0 72% 51%",
      secondary: "0 0% 6%",
      accent: "0 80% 96%",
      navbar: "0 0% 6%",
      icons: "0 72% 51%",
    });
    toast.info("Colors reset to defaults. Click Save to apply.");
  };

  // HSL string to hex for color picker
  const hslToHex = (hsl: string): string => {
    const parts = hsl.split(" ");
    if (parts.length !== 3) return "#dc2626";
    
    const h = parseFloat(parts[0]) / 360;
    const s = parseFloat(parts[1].replace("%", "")) / 100;
    const l = parseFloat(parts[2].replace("%", "")) / 100;
    
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1/6) return p + (q - p) * 6 * t;
      if (t < 1/2) return q;
      if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
      return p;
    };
    
    let r, g, b;
    if (s === 0) {
      r = g = b = l;
    } else {
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      r = hue2rgb(p, q, h + 1/3);
      g = hue2rgb(p, q, h);
      b = hue2rgb(p, q, h - 1/3);
    }
    
    const toHex = (x: number) => {
      const hex = Math.round(x * 255).toString(16);
      return hex.length === 1 ? "0" + hex : hex;
    };
    
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  };

  // Hex to HSL string for storage
  const hexToHsl = (hex: string): string => {
    let r = parseInt(hex.slice(1, 3), 16) / 255;
    let g = parseInt(hex.slice(3, 5), 16) / 255;
    let b = parseInt(hex.slice(5, 7), 16) / 255;
    
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;
    
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
        case g: h = ((b - r) / d + 2) / 6; break;
        case b: h = ((r - g) / d + 4) / 6; break;
      }
    }
    
    return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
  };

  if (isLoading) {
    return (
      <TabsContent value="branding" className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </TabsContent>
    );
  }

  return (
    <TabsContent value="branding" className="space-y-6 animate-fade-in">
      {/* Business Information */}
      <Card className="card-hover">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-primary" />
            Business Information
          </CardTitle>
          <CardDescription>
            Set your business name, tagline, and contact details
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Business Name</Label>
              <Input
                value={businessInfo.name}
                onChange={(e) => setBusinessInfo({ ...businessInfo, name: e.target.value })}
                placeholder="Your Business Name"
              />
            </div>
            <div className="space-y-2">
              <Label>Tagline</Label>
              <Input
                value={businessInfo.tagline}
                onChange={(e) => setBusinessInfo({ ...businessInfo, tagline: e.target.value })}
                placeholder="Your tagline or slogan"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                type="email"
                value={businessInfo.email}
                onChange={(e) => setBusinessInfo({ ...businessInfo, email: e.target.value })}
                placeholder="contact@business.com"
              />
            </div>
            <div className="space-y-2">
              <Label>Phone</Label>
              <Input
                value={businessInfo.phone}
                onChange={(e) => setBusinessInfo({ ...businessInfo, phone: e.target.value })}
                placeholder="+91 9876543210"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Address</Label>
            <Textarea
              value={businessInfo.address}
              onChange={(e) => setBusinessInfo({ ...businessInfo, address: e.target.value })}
              placeholder="Full business address"
              rows={2}
            />
          </div>
        </CardContent>
      </Card>

      {/* Logo & Favicon */}
      <Card className="card-hover">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ImageIcon className="h-5 w-5 text-primary" />
            Logo & Favicon
          </CardTitle>
          <CardDescription>
            Upload your business logo and favicon
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <Label>Logo URL</Label>
              <div className="flex gap-2">
                <Input
                  value={logo.url}
                  onChange={(e) => setLogo({ ...logo, url: e.target.value })}
                  placeholder="https://example.com/logo.png"
                />
              </div>
              {logo.url && (
                <div className="border rounded-lg p-4 bg-muted/50">
                  <img 
                    src={logo.url} 
                    alt="Logo Preview" 
                    className="max-h-16 object-contain"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = "none";
                    }}
                  />
                </div>
              )}
            </div>
            <div className="space-y-3">
              <Label>Favicon URL</Label>
              <div className="flex gap-2">
                <Input
                  value={logo.favicon}
                  onChange={(e) => setLogo({ ...logo, favicon: e.target.value })}
                  placeholder="https://example.com/favicon.ico"
                />
              </div>
              {logo.favicon && (
                <div className="border rounded-lg p-4 bg-muted/50">
                  <img 
                    src={logo.favicon} 
                    alt="Favicon Preview" 
                    className="w-8 h-8 object-contain"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = "none";
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Color Customization */}
      <Card className="card-hover">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-5 w-5 text-primary" />
                Color Customization
              </CardTitle>
              <CardDescription>
                Customize your application's color scheme
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={resetToDefaults}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Reset to Defaults
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {/* Primary Color */}
            <div className="space-y-2">
              <Label className="text-sm">Primary Color</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={hslToHex(colors.primary)}
                  onChange={(e) => setColors({ ...colors, primary: hexToHsl(e.target.value) })}
                  className="w-10 h-10 rounded-lg border cursor-pointer"
                />
                <div 
                  className="flex-1 h-10 rounded-lg border" 
                  style={{ backgroundColor: hslToHex(colors.primary) }}
                />
              </div>
              <p className="text-xs text-muted-foreground">Buttons, links, accents</p>
            </div>

            {/* Navbar Color */}
            <div className="space-y-2">
              <Label className="text-sm">Navbar Color</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={hslToHex(colors.navbar)}
                  onChange={(e) => setColors({ ...colors, navbar: hexToHsl(e.target.value) })}
                  className="w-10 h-10 rounded-lg border cursor-pointer"
                />
                <div 
                  className="flex-1 h-10 rounded-lg border" 
                  style={{ backgroundColor: hslToHex(colors.navbar) }}
                />
              </div>
              <p className="text-xs text-muted-foreground">Sidebar background</p>
            </div>

            {/* Icons Color */}
            <div className="space-y-2">
              <Label className="text-sm">Icons Color</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={hslToHex(colors.icons)}
                  onChange={(e) => setColors({ ...colors, icons: hexToHsl(e.target.value) })}
                  className="w-10 h-10 rounded-lg border cursor-pointer"
                />
                <div 
                  className="flex-1 h-10 rounded-lg border" 
                  style={{ backgroundColor: hslToHex(colors.icons) }}
                />
              </div>
              <p className="text-xs text-muted-foreground">Active menu icons</p>
            </div>

            {/* Accent Color */}
            <div className="space-y-2">
              <Label className="text-sm">Accent Color</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={hslToHex(colors.accent)}
                  onChange={(e) => setColors({ ...colors, accent: hexToHsl(e.target.value) })}
                  className="w-10 h-10 rounded-lg border cursor-pointer"
                />
                <div 
                  className="flex-1 h-10 rounded-lg border" 
                  style={{ backgroundColor: hslToHex(colors.accent) }}
                />
              </div>
              <p className="text-xs text-muted-foreground">Highlight backgrounds</p>
            </div>

            {/* Secondary Color */}
            <div className="space-y-2">
              <Label className="text-sm">Secondary Color</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={hslToHex(colors.secondary)}
                  onChange={(e) => setColors({ ...colors, secondary: hexToHsl(e.target.value) })}
                  className="w-10 h-10 rounded-lg border cursor-pointer"
                />
                <div 
                  className="flex-1 h-10 rounded-lg border" 
                  style={{ backgroundColor: hslToHex(colors.secondary) }}
                />
              </div>
              <p className="text-xs text-muted-foreground">Borders, dividers</p>
            </div>
          </div>

          {/* Preview */}
          <Separator />
          <div className="space-y-3">
            <Label>Preview</Label>
            <div className="p-4 border rounded-lg bg-muted/30">
              <div className="flex items-center gap-4">
                <Button style={{ backgroundColor: `hsl(${colors.primary})` }}>
                  Primary Button
                </Button>
                <div 
                  className="px-4 py-2 rounded-lg text-white text-sm"
                  style={{ backgroundColor: `hsl(${colors.navbar})` }}
                >
                  Navbar Style
                </div>
                <div 
                  className="w-8 h-8 rounded-full flex items-center justify-center"
                  style={{ backgroundColor: `hsl(${colors.icons})` }}
                >
                  <Palette className="h-4 w-4 text-white" />
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button 
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending}
          size="lg"
        >
          {saveMutation.isPending ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Save className="h-4 w-4 mr-2" />
          )}
          Save Branding Settings
        </Button>
      </div>
    </TabsContent>
  );
}
