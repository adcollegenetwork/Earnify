import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export interface ActivePopup {
  id: string;
  name: string;
  body: string;
  subject: string | null;
  image_url: string | null;
  secondary_image_url: string | null;
  popup_duration: number;
  notification_type: string;
  show_effects: boolean;
}

export function useActivePopups() {
  const { user, isReseller } = useAuth();

  // Fetch user's location for targeting
  const { data: userLocation } = useQuery({
    queryKey: ["user-location", user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data } = await supabase
        .from("reseller_details")
        .select("state, pincode")
        .eq("user_id", user.id)
        .single();
      return data;
    },
    enabled: !!user?.id && isReseller,
  });

  return useQuery({
    queryKey: ["active-popups", user?.id, userLocation?.state, userLocation?.pincode],
    queryFn: async (): Promise<ActivePopup[]> => {
      if (!user?.id) return [];

      const today = new Date().toISOString().split("T")[0];

      // Get active popup templates
      const { data: templates, error: templatesError } = await supabase
        .from("notification_templates")
        .select("id, name, body, subject, image_url, secondary_image_url, popup_duration, notification_type, show_effects, display_start, display_end, target_states, target_pincodes")
        .eq("channel", "popup")
        .eq("is_active", true);

      if (templatesError) throw templatesError;
      if (!templates || templates.length === 0) return [];

      // Filter by date range
      const dateFiltered = templates.filter((t) => {
        const startValid = !t.display_start || t.display_start <= today;
        const endValid = !t.display_end || t.display_end >= today;
        return startValid && endValid;
      });

      // Filter by location targeting (only apply if reseller has location data)
      const locationFiltered = dateFiltered.filter((t) => {
        const targetStates = t.target_states as string[] | null;
        const targetPincodes = t.target_pincodes as string[] | null;
        
        // If no target states specified (null or empty), show to all
        const stateMatch = !targetStates || 
          targetStates.length === 0 || 
          (userLocation?.state && targetStates.includes(userLocation.state));
        
        // If no target pincodes specified (null or empty), show to all
        const pincodeMatch = !targetPincodes || 
          targetPincodes.length === 0 || 
          (userLocation?.pincode && targetPincodes.includes(userLocation.pincode));
        
        return stateMatch && pincodeMatch;
      });

      if (locationFiltered.length === 0) return [];

      // Get today's dismissals
      const { data: dismissals } = await supabase
        .from("popup_dismissals")
        .select("template_id")
        .eq("user_id", user.id)
        .eq("dismissed_on", today);

      const dismissedIds = new Set(dismissals?.map((d) => d.template_id) || []);

      // Filter out dismissed popups
      const undismissedPopups = locationFiltered.filter(
        (t) => !dismissedIds.has(t.id)
      );

      return undismissedPopups.map((t) => ({
        id: t.id,
        name: t.name,
        body: t.body,
        subject: t.subject,
        image_url: t.image_url,
        secondary_image_url: t.secondary_image_url,
        popup_duration: t.popup_duration || 5,
        notification_type: t.notification_type || "standard",
        show_effects: t.show_effects || false,
      }));
    },
    enabled: !!user?.id && isReseller,
    refetchOnWindowFocus: false,
  });
}
