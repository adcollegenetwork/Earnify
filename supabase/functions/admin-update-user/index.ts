import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface RequestBody {
  action: "update_password" | "update_role";
  targetUserId: string;
  newPassword?: string;
  newRole?: "super_admin" | "reseller" | "finance" | "support";
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Get authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      console.error("No authorization header provided");
      return new Response(
        JSON.stringify({ error: "No authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const token = authHeader.replace("Bearer ", "");

    // Create Supabase clients
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    
    // Admin client for privileged operations
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
    
    // Verify the user's token using admin client
    const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
    
    if (userError || !userData.user) {
      console.error("User verification failed:", userError?.message);
      return new Response(
        JSON.stringify({ error: "Invalid token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const requestingUserId = userData.user.id;
    console.log("Requesting user:", requestingUserId);

    // Check if requesting user is super_admin
    const { data: roleData, error: roleError } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", requestingUserId)
      .single();

    if (roleError || roleData?.role !== "super_admin") {
      console.error("User is not super_admin:", roleError?.message || "Not authorized");
      return new Response(
        JSON.stringify({ error: "Only super admins can perform this action" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse request body
    const body: RequestBody = await req.json();
    console.log("Action:", body.action, "Target user:", body.targetUserId);

    if (!body.action || !body.targetUserId) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: action, targetUserId" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Handle different actions
    switch (body.action) {
      case "update_password": {
        if (!body.newPassword) {
          return new Response(
            JSON.stringify({ error: "newPassword is required" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        if (body.newPassword.length < 8) {
          return new Response(
            JSON.stringify({ error: "Password must be at least 8 characters" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Update user's password using admin API
        const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
          body.targetUserId,
          { password: body.newPassword }
        );

        if (updateError) {
          console.error("Failed to update password:", updateError.message);
          return new Response(
            JSON.stringify({ error: updateError.message }),
            { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Log audit event
        await supabaseAdmin.from("audit_logs").insert({
          user_id: requestingUserId,
          action_type: "settings_update",
          entity_type: "user",
          entity_id: body.targetUserId,
          details: { action: "password_reset" },
        });

        console.log("Password updated successfully for user:", body.targetUserId);
        return new Response(
          JSON.stringify({ success: true, message: "Password updated successfully" }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "update_role": {
        if (!body.newRole) {
          return new Response(
            JSON.stringify({ error: "newRole is required" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        const validRoles = ["super_admin", "reseller", "finance", "support"];
        if (!validRoles.includes(body.newRole)) {
          return new Response(
            JSON.stringify({ error: "Invalid role. Must be one of: " + validRoles.join(", ") }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Get current role
        const { data: currentRole } = await supabaseAdmin
          .from("user_roles")
          .select("role")
          .eq("user_id", body.targetUserId)
          .single();

        // Update user's role
        const { error: updateError } = await supabaseAdmin
          .from("user_roles")
          .update({ role: body.newRole, assigned_by: requestingUserId })
          .eq("user_id", body.targetUserId);

        if (updateError) {
          console.error("Failed to update role:", updateError.message);
          return new Response(
            JSON.stringify({ error: updateError.message }),
            { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Log audit event
        await supabaseAdmin.from("audit_logs").insert({
          user_id: requestingUserId,
          action_type: "settings_update",
          entity_type: "user",
          entity_id: body.targetUserId,
          details: { 
            action: "role_change",
            previous_role: currentRole?.role || "unknown",
            new_role: body.newRole 
          },
        });

        console.log("Role updated successfully for user:", body.targetUserId, "to:", body.newRole);
        return new Response(
          JSON.stringify({ success: true, message: "Role updated successfully" }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      default:
        return new Response(
          JSON.stringify({ error: "Unknown action" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }
  } catch (error) {
    console.error("Unexpected error:", error);
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
