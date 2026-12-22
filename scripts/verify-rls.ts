/**
 * PeopleDesk RLS & Edge Function Security Verification Script (M10-04)
 *
 * Run against a local or staging Supabase project:
 *   VITE_SUPABASE_URL=... \
 *   VITE_SUPABASE_PUBLISHABLE_KEY=... \
 *   TEST_ADMIN_EMAIL=... TEST_ADMIN_PASSWORD=... \
 *   TEST_EMPLOYEE_EMAIL=... TEST_EMPLOYEE_PASSWORD=... \
 *   npx tsx scripts/verify-rls.ts
 */
import { createClient } from "@supabase/supabase-js";

interface CheckResult {
  name: string;
  status: "PASS" | "FAIL" | "SKIP";
  detail?: string;
}

const results: CheckResult[] = [];

function record(name: string, status: CheckResult["status"], detail?: string) {
  results.push({ name, status, detail });
  const icon = status === "PASS" ? "✓" : status === "FAIL" ? "✗" : "○";
  console.log(`${icon} [${status}] ${name}${detail ? ` — ${detail}` : ""}`);
}

async function main() {
  const url = process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !anonKey) {
    console.error(
      "Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY environment variables.",
    );
    process.exit(1);
  }

  // 1. Unauthenticated checks
  const anonClient = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const protectedTables = [
    "employees",
    "profiles",
    "attendance",
    "leave_requests",
    "salary_records",
    "projects",
    "tasks",
    "notifications",
    "activity_log",
  ];

  for (const table of protectedTables) {
    const { data, error } = await anonClient.from(table).select("*").limit(1);
    const blocked = Boolean(error) || (Array.isArray(data) && data.length === 0);
    record(
      `Anon blocked from ${table}`,
      blocked ? "PASS" : "FAIL",
      blocked ? undefined : "Returned rows without authentication!",
    );
  }

  // Edge function 401 check
  const fnRes = await fetch(`${url}/functions/v1/send-event-email`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ event_id: "00000000-0000-0000-0000-000000000000" }),
  });
  record(
    "Anon send-event-email returns 401",
    fnRes.status === 401 ? "PASS" : "FAIL",
    `HTTP ${fnRes.status}`,
  );

  // 2. Employee checks (if credentials supplied)
  const empEmail = process.env.TEST_EMPLOYEE_EMAIL;
  const empPassword = process.env.TEST_EMPLOYEE_PASSWORD;
  if (empEmail && empPassword) {
    const empClient = createClient(url, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: authData, error: signInError } =
      await empClient.auth.signInWithPassword({
        email: empEmail,
        password: empPassword,
      });

    if (signInError || !authData.session) {
      record("Employee sign-in", "FAIL", signInError?.message);
    } else {
      // Directory must never expose salary
      const { data: dirRows } = await empClient
        .from("employee_directory")
        .select("*")
        .limit(1);
      const hasSalary = Boolean(
        dirRows && dirRows[0] && Object.prototype.hasOwnProperty.call(dirRows[0], "salary"),
      );
      record(
        "employee_directory excludes salary",
        !hasSalary ? "PASS" : "FAIL",
      );

      // Employee cannot insert arbitrary notifications
      const { error: notifErr } = await empClient.from("notifications").insert({
        recipient_user_id: authData.user.id,
        type: "spoof",
        title: "Spoofed notification",
      });
      record(
        "Employee blocked from inserting notifications",
        Boolean(notifErr) ? "PASS" : "FAIL",
      );

      // Employee cannot invoke admin send-event-email
      const empFnRes = await fetch(`${url}/functions/v1/send-event-email`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authData.session.access_token}`,
        },
        body: JSON.stringify({ event_id: "00000000-0000-0000-0000-000000000000" }),
      });
      record(
        "Employee send-event-email returns 403",
        empFnRes.status === 403 ? "PASS" : "FAIL",
        `HTTP ${empFnRes.status}`,
      );

      // Employee cannot see draft salary records
      const { data: draftPayroll } = await empClient
        .from("salary_records")
        .select("id, status")
        .eq("status", "draft")
        .limit(1);
      record(
        "Employee blocked from draft salary_records",
        !draftPayroll || draftPayroll.length === 0 ? "PASS" : "FAIL",
      );

      await empClient.auth.signOut();
    }
  } else {
    record(
      "Employee persona checks",
      "SKIP",
      "Set TEST_EMPLOYEE_EMAIL & TEST_EMPLOYEE_PASSWORD to execute",
    );
  }

  // 3. Admin checks (if credentials supplied)
  const adminEmail = process.env.TEST_ADMIN_EMAIL;
  const adminPassword = process.env.TEST_ADMIN_PASSWORD;
  if (adminEmail && adminPassword) {
    const adminClient = createClient(url, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: authData, error: signInError } =
      await adminClient.auth.signInWithPassword({
        email: adminEmail,
        password: adminPassword,
      });
    if (signInError || !authData.session) {
      record("Admin sign-in", "FAIL", signInError?.message);
    } else {
      const { error: empErr } = await adminClient
        .from("employees")
        .select("id")
        .limit(1);
      record("Admin can read employees", !empErr ? "PASS" : "FAIL", empErr?.message);
      await adminClient.auth.signOut();
    }
  } else {
    record(
      "Admin persona checks",
      "SKIP",
      "Set TEST_ADMIN_EMAIL & TEST_ADMIN_PASSWORD to execute",
    );
  }

  const failed = results.filter((r) => r.status === "FAIL");
  console.log(
    `\nSummary: ${results.filter((r) => r.status === "PASS").length} passed, ${failed.length} failed, ${results.filter((r) => r.status === "SKIP").length} skipped.`,
  );

  if (failed.length > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Unexpected verification error:", err);
  process.exit(1);
});
