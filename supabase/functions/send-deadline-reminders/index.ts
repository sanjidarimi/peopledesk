import "https://esm.sh/@supabase/functions-js/src/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

/**
 * Scheduled Edge Function: send-deadline-reminders
 *
 * Schedule via Supabase Cron / pg_cron (e.g. every hour or daily at 08:00 UTC):
 *   SELECT cron.schedule(
 *     'peopledesk-deadline-reminders',
 *     '0 8 * * *',
 *     $$
 *     SELECT net.http_post(
 *       url := 'https://<project-ref>.supabase.co/functions/v1/send-deadline-reminders',
 *       headers := jsonb_build_object(
 *         'Content-Type', 'application/json',
 *         'Authorization', 'Bearer <CRON_SECRET>'
 *       )
 *     );
 *     $$
 *   );
 */

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-cron-secret",
};

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function toIsoDate(date: Date): string {
  return date.toISOString().split("T")[0];
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const cronSecret = Deno.env.get("CRON_SECRET");

    if (!supabaseUrl || !supabaseServiceKey) {
      return jsonResponse({ error: "Server configuration is incomplete." }, 500);
    }

    // Require either CRON_SECRET or the service role key
    const authHeader = req.headers.get("Authorization") ?? "";
    const customSecret = req.headers.get("x-cron-secret") ?? "";
    const bearerToken = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : "";

    const authorizedByCron = Boolean(
      cronSecret && (bearerToken === cronSecret || customSecret === cronSecret),
    );
    const authorizedByServiceRole = bearerToken === supabaseServiceKey;

    if (!authorizedByCron && !authorizedByServiceRole) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const now = new Date();
    const todayStr = toIsoDate(now);
    const tomorrowStr = toIsoDate(new Date(now.getTime() + 24 * 60 * 60 * 1000));
    const last24hIso = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();

    // 1. Fetch incomplete tasks due today or tomorrow
    const { data: tasks, error: tasksError } = await supabase
      .from("tasks")
      .select("id, title, due_date, task_assignees(employee_id)")
      .neq("status", "completed")
      .gte("due_date", todayStr)
      .lte("due_date", tomorrowStr);

    if (tasksError) throw tasksError;
    if (!tasks || tasks.length === 0) {
      return jsonResponse({ success: true, checked_tasks: 0, sent: 0 });
    }

    const employeeIds = Array.from(
      new Set(
        tasks.flatMap((t: { task_assignees: { employee_id: string }[] | null }) =>
          (t.task_assignees ?? []).map((a) => a.employee_id),
        ),
      ),
    );

    if (employeeIds.length === 0) {
      return jsonResponse({ success: true, checked_tasks: tasks.length, sent: 0 });
    }

    // 2. Resolve linked user_ids
    const { data: employees, error: empError } = await supabase
      .from("employees")
      .select("id, user_id")
      .in("id", employeeIds)
      .not("user_id", "is", null);

    if (empError) throw empError;
    const userIdByEmployeeId = new Map<string, string>();
    (employees ?? []).forEach((e: { id: string; user_id: string | null }) => {
      if (e.user_id) userIdByEmployeeId.set(e.id, e.user_id);
    });

    const taskIds = tasks.map((t: { id: string }) => t.id);

    // 3. Deduplicate against reminders sent in the last 24 hours
    const { data: recentReminders, error: recentError } = await supabase
      .from("notifications")
      .select("recipient_user_id, entity_id")
      .eq("type", "deadline_reminder")
      .gte("created_at", last24hIso)
      .in("entity_id", taskIds);

    if (recentError) throw recentError;

    const sentKeys = new Set<string>();
    (recentReminders ?? []).forEach(
      (r: { recipient_user_id: string; entity_id: string | null }) => {
        if (r.entity_id) {
          sentKeys.add(`${r.recipient_user_id}:${r.entity_id}`);
        }
      },
    );

    const inserts: {
      recipient_user_id: string;
      type: string;
      title: string;
      body: string;
      entity_type: string;
      entity_id: string;
    }[] = [];

    for (const task of tasks) {
      const assignees = (task.task_assignees ?? []) as { employee_id: string }[];
      for (const a of assignees) {
        const recipientUserId = userIdByEmployeeId.get(a.employee_id);
        if (!recipientUserId) continue;

        const key = `${recipientUserId}:${task.id}`;
        if (sentKeys.has(key)) continue;
        sentKeys.add(key);

        inserts.push({
          recipient_user_id: recipientUserId,
          type: "deadline_reminder",
          title:
            task.due_date === todayStr ? "Task due today" : "Task due tomorrow",
          body: `"${task.title}" is due on ${task.due_date}.`,
          entity_type: "task",
          entity_id: task.id,
        });
      }
    }

    if (inserts.length > 0) {
      const { error: insertError } = await supabase
        .from("notifications")
        .insert(inserts);
      if (insertError) throw insertError;
    }

    return jsonResponse({
      success: true,
      checked_tasks: tasks.length,
      sent: inserts.length,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected server error";
    console.error("send-deadline-reminders error:", message);
    return jsonResponse({ error: message }, 500);
  }
});
