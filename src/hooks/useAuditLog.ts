import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

type ActionType = 
  | "login"
  | "logout"
  | "impersonate_start"
  | "impersonate_end"
  | "reseller_activate"
  | "reseller_deactivate"
  | "reseller_create"
  | "validity_update"
  | "kyc_approve"
  | "kyc_reject"
  | "order_confirm"
  | "order_cancel"
  | "payout_approve"
  | "payout_reject"
  | "commission_approve"
  | "settings_update";

type EntityType = 
  | "user"
  | "reseller"
  | "order"
  | "commission"
  | "payout"
  | "kyc"
  | "settings";

interface AuditLogParams {
  actionType: ActionType;
  entityType: EntityType;
  entityId?: string;
  details?: Json;
}

export async function logAuditEvent({
  actionType,
  entityType,
  entityId,
  details,
}: AuditLogParams): Promise<void> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      console.warn("Cannot log audit event: No authenticated user");
      return;
    }

    const { error } = await supabase.from("audit_logs").insert([{
      user_id: user.id,
      action_type: actionType,
      entity_type: entityType,
      entity_id: entityId || null,
      details: details || null,
      user_agent: navigator.userAgent,
    }]);

    if (error) {
      console.error("Failed to log audit event:", error);
    }
  } catch (error) {
    console.error("Error logging audit event:", error);
  }
}

export function useAuditLog() {
  return { logAuditEvent };
}
