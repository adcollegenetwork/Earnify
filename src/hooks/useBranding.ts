import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface BrandingData {
  businessName: string;
  tagline: string;
  logoUrl: string | null;
  faviconUrl: string | null;
}

export function useBranding() {
  return useQuery({
    queryKey: ["branding-settings-global"],
    queryFn: async (): Promise<BrandingData> => {
      const { data, error } = await supabase
        .from("branding_settings")
        .select("setting_key, setting_value");

      if (error) throw error;

      const settingsMap: Record<string, any> = {};
      data?.forEach((s) => {
        settingsMap[s.setting_key] = s.setting_value;
      });

      return {
        businessName: settingsMap["business_info"]?.name || "Technosters",
        tagline: settingsMap["business_info"]?.tagline || "Partner Portal",
        logoUrl: settingsMap["logo"]?.url || null,
        faviconUrl: settingsMap["favicon"]?.url || null,
      };
    },
    staleTime: 5 * 60 * 1000, // Cache for 5 mins
  });
}
