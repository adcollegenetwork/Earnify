import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export interface AdminBadges {
  orders: number;
  resellers: number;
  kyc: number;
  payouts: number;
  support: number;
  notifications: number;
}

export function useAdminBadges() {
  const { isAdmin, user } = useAuth();

  const { data: badges, isLoading } = useQuery({
    queryKey: ["admin-badges", user?.id],
    queryFn: async (): Promise<AdminBadges> => {
      // Fetch all badge counts in parallel
      const [ordersResult, resellersResult, kycResult, payoutsResult, supportResult, notificationsResult] = await Promise.all([
        // Unread orders (admin_read_at IS NULL)
        supabase
          .from("orders")
          .select("id", { count: "exact", head: true })
          .is("admin_read_at", null),
        
        // New resellers (admin_read_at IS NULL)
        supabase
          .from("reseller_details")
          .select("id", { count: "exact", head: true })
          .is("admin_read_at", null),
        
        // Pending KYC verifications (status = 'pending' AND admin_read_at IS NULL)
        supabase
          .from("kyc_verifications")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending")
          .is("admin_read_at", null),
        
        // Pending payout requests (status = 'pending')
        supabase
          .from("payout_requests")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending"),
        
        // Unread support tickets (admin_read_at IS NULL AND status is open/in_progress)
        supabase
          .from("support_tickets")
          .select("id", { count: "exact", head: true })
          .is("admin_read_at", null)
          .in("status", ["open", "in_progress"]),
        
        // Active popup notifications (channel = popup, is_active = true)
        supabase
          .from("notification_templates")
          .select("id", { count: "exact", head: true })
          .eq("channel", "popup")
          .eq("is_active", true),
      ]);

      return {
        orders: ordersResult.count || 0,
        resellers: resellersResult.count || 0,
        kyc: kycResult.count || 0,
        payouts: payoutsResult.count || 0,
        support: supportResult.count || 0,
        notifications: notificationsResult.count || 0,
      };
    },
    enabled: !!user && isAdmin,
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  return {
    badges: badges || { orders: 0, resellers: 0, kyc: 0, payouts: 0, support: 0, notifications: 0 },
    isLoading,
  };
}
