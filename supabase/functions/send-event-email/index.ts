import "https://esm.sh/@supabase/functions-js/src/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
      return jsonResponse({ error: "Server configuration is incomplete." }, 500);
    }

    // 1. Verify caller JWT
    const authHeader = req.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const {
      data: { user },
      error: authError,
    } = await supabaseUser.auth.getUser();

    if (authError || !user) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    // 2. Verify caller is an active admin
    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role, is_active")
      .eq("id", user.id)
      .single();

    if (profileError || !profile || !profile.is_active || profile.role !== "admin") {
      return jsonResponse({ error: "Forbidden: administrator access required." }, 403);
    }

    // 3. Validate Mailgun configuration
    const MAILGUN_API_KEY = Deno.env.get("MAILGUN_API_KEY");
    const MAILGUN_DOMAIN = Deno.env.get("MAILGUN_DOMAIN");

    if (!MAILGUN_API_KEY || !MAILGUN_DOMAIN) {
      return jsonResponse(
        {
          error:
            "Mailgun is not configured. Add MAILGUN_API_KEY and MAILGUN_DOMAIN as secrets.",
        },
        400,
      );
    }

    // 4. Validate request payload
    const payload = (await req.json().catch(() => null)) as { event_id?: unknown } | null;
    const eventId =
      typeof payload?.event_id === "string" ? payload.event_id.trim() : "";

    if (!eventId) {
      return jsonResponse({ error: "event_id must be a non-empty string." }, 400);
    }

    // 5. Fetch event
    const { data: event, error: eventError } = await supabase
      .from("events")
      .select("*")
      .eq("id", eventId)
      .single();

    if (eventError || !event) {
      return jsonResponse({ error: "Event not found" }, 404);
    }

    // 6. Resolve recipient emails
    let recipientEmails: string[] = [];

    if (event.send_to_all) {
      const { data: employees } = await supabase.from("employees").select("email");
      recipientEmails =
        employees
          ?.map((e: { email: string | null }) => e.email)
          .filter((email): email is string => Boolean(email)) ?? [];
    } else if (Array.isArray(event.recipients) && event.recipients.length > 0) {
      const { data: employees } = await supabase
        .from("employees")
        .select("email")
        .in("id", event.recipients);
      recipientEmails =
        employees
          ?.map((e: { email: string | null }) => e.email)
          .filter((email): email is string => Boolean(email)) ?? [];
    }

    if (recipientEmails.length === 0) {
      return jsonResponse({ error: "No recipients found" }, 400);
    }

    // 7. Send email via Mailgun using BCC to keep employee emails private
    const senderAddress = `noreply@${MAILGUN_DOMAIN}`;
    const formData = new FormData();
    formData.append("from", `PeopleDesk HR <${senderAddress}>`);
    formData.append("to", senderAddress);
    formData.append("bcc", recipientEmails.join(","));
    formData.append("subject", event.title);
    formData.append("text", event.description || event.title);

    const mgResponse = await fetch(
      `https://api.mailgun.net/v3/${MAILGUN_DOMAIN}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${btoa(`api:${MAILGUN_API_KEY}`)}`,
        },
        body: formData,
      },
    );

    if (!mgResponse.ok) {
      const errorBody = await mgResponse.text();
      throw new Error(`Mailgun error [${mgResponse.status}]: ${errorBody}`);
    }

    // 8. Mark event as sent & log activity
    await supabase.from("events").update({ email_sent: true }).eq("id", eventId);

    await supabase.from("activity_log").insert({
      action: "Email sent",
      details: `Event "${event.title}" email sent to ${recipientEmails.length} recipients`,
    });

    return jsonResponse({ success: true, sent_to: recipientEmails.length });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected server error";
    console.error("Error sending email:", message);
    return jsonResponse({ error: message }, 500);
  }
});
