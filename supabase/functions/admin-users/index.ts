import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) return json({ error: "Not authenticated" }, 401);

    const asUser = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await asUser.auth.getClaims(token);
    const callerId = claimsData?.claims?.sub;
    if (claimsError || !callerId) return json({ error: "Not authenticated" }, 401);
    const caller = { id: callerId as string };

    const admin = createClient(SUPABASE_URL, SERVICE_KEY);

    // NOTE: has_role() relies on auth.uid(), which is NULL for the service-role
    // client, so check the roles table directly instead.
    const { data: roleRow } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", caller.id)
      .eq("role", "admin")
      .maybeSingle();
    if (!roleRow) return json({ error: "Admin access required" }, 403);

    // Lift any suspensions whose end date has passed (and notify those users)
    await admin.rpc("expire_suspensions");

    const body = await req.json().catch(() => ({}));
    const action = body.action as string | undefined;

    if (action === "sync") return json({ ok: true });

    const { data: callerAcc } = await admin.from("admin_accounts").select("is_super,status").eq("user_id", caller.id).maybeSingle();
    const callerIsSuper = !!callerAcc?.is_super && callerAcc?.status === "approved";
    const logAct = (act: string, section: string, ref: string, prev: string | null, next: string | null, details: Record<string, unknown> = {}) =>
      admin.rpc("log_admin_activity", { _actor: caller.id, _action: act, _section: section, _ref: ref, _prev: prev, _new: next, _details: details });

    if (action === "delete-admin") {
      if (!callerIsSuper) return json({ error: "Super Admin access required" }, 403);
      const targetId = body.userId as string | undefined;
      if (!targetId) return json({ error: "userId is required" }, 400);
      if (targetId === caller.id) return json({ error: "You cannot delete your own account" }, 400);
      const { data: acc } = await admin.from("admin_accounts").select("*").eq("user_id", targetId).maybeSingle();
      if (!acc || acc.status === "deleted") return json({ error: "Admin account not found" }, 404);
      if (acc.is_super) return json({ error: "The Super Admin account cannot be deleted" }, 400);
      // Remove access first, then the sign-in account (ends all sessions). Business records are kept.
      await admin.from("user_roles").delete().eq("user_id", targetId).eq("role", "admin");
      const { error: delErr } = await admin.auth.admin.deleteUser(targetId);
      if (delErr) {
        if (acc.status === "approved") await admin.from("user_roles").insert({ user_id: targetId, role: "admin" });
        return json({ error: "Could not delete this account: " + delErr.message }, 400);
      }
      await admin.from("admin_accounts").update({ status: "deleted", decided_by: caller.id, decided_at: new Date().toISOString() }).eq("user_id", targetId);
      await logAct("Deleted admin", "Admin Accounts", acc.email, acc.status, "deleted", { username: acc.username });
      return json({ ok: true });
    }

    const userId = body.userId as string | undefined;
    if (!userId) return json({ error: "userId is required" }, 400);

    const { data: profile } = await admin
      .from("profiles")
      .select("id, name, email")
      .eq("id", userId)
      .maybeSingle();
    if (!profile) return json({ error: "User not found" }, 404);

    const { data: targetAcc } = await admin.from("admin_accounts").select("is_super,status").eq("user_id", userId).maybeSingle();
    if (targetAcc && targetAcc.status !== "deleted" && (targetAcc.is_super || !callerIsSuper)) {
      return json({ error: "Administrator accounts can only be managed by the Super Admin from Admin Accounts" }, 403);
    }

    if (action === "suspend") {
      const until = body.until as string | null;
      const reason = (body.reason as string | undefined)?.trim() || "Violation of CampusLink community guidelines";
      const { error } = await admin
        .from("profiles")
        .update({
          suspended: true,
          suspended_at: new Date().toISOString(),
          suspended_until: until,
          suspension_reason: reason,
          suspension_revoked_at: null,
          suspension_ended_at: null,
        })
        .eq("id", userId);
      if (error) return json({ error: error.message }, 400);

      const endText = until
        ? new Date(until).toLocaleString("en-NG", { dateStyle: "full", timeStyle: "short" })
        : "further notice";
      await admin.from("notifications").insert({
        user_id: userId,
        type: "account_status",
        title: "Your account has been suspended",
        body: `Your CampusLink account has been suspended until ${endText}. Reason: ${reason}. You will regain access automatically when the suspension period ends.`,
      });
      await logAct("Suspended user", "Users", profile.email, "active", "suspended", { name: profile.name, reason });
      return json({ ok: true });
    }

    if (action === "revoke") {
      const { error } = await admin
        .from("profiles")
        .update({
          suspended: false,
          suspended_until: null,
          suspension_revoked_at: new Date().toISOString(),
        })
        .eq("id", userId);
      if (error) return json({ error: error.message }, 400);

      await admin.from("notifications").insert({
        user_id: userId,
        type: "account_status",
        title: "Your suspension has been revoked",
        body: "Your CampusLink suspension has been revoked. Your account is now active and you can continue using the platform.",
      });
      await logAct("Revoked suspension", "Users", profile.email, "suspended", "active", { name: profile.name });
      return json({ ok: true });
    }

    if (action === "delete") {
      // Remove stored files owned by this user
      const buckets: Array<[string, string]> = [
        ["past-questions", "past_questions"],
        ["materials", "materials"],
      ];
      for (const [bucket, table] of buckets) {
        const { data: rows } = await admin.from(table).select("file_path").eq("user_id", userId);
        const paths = (rows ?? []).map((r: { file_path: string }) => r.file_path).filter(Boolean);
        if (paths.length) await admin.storage.from(bucket).remove(paths);
      }
      const { data: proofs } = await admin.from("purchases").select("proof_path").eq("user_id", userId);
      const proofPaths = (proofs ?? []).map((r: { proof_path: string }) => r.proof_path).filter(Boolean);
      if (proofPaths.length) await admin.storage.from("payment-proofs").remove(proofPaths);

      // Remove user-owned rows (order matters for foreign keys)
      const tables = [
        "transactions",
        "withdrawals",
        "purchases",
        "reviews",
        "support_tickets",
        "notifications",
        "materials",
        "past_questions",
        "listings",
        "page_visits",
      ];
      for (const t of tables) {
        await admin.from(t).delete().eq("user_id", userId);
      }
      await admin.from("reports").delete().eq("reporter_id", userId);
      await admin.from("user_roles").delete().eq("user_id", userId);
      await admin.from("profiles").delete().eq("id", userId);

      // Best-effort farewell email before the auth account disappears
      try {
        await admin.functions.invoke("notify-user", {
          body: {
            email: profile.email,
            title: "Your CampusLink account has been deleted",
            body: `Hi ${profile.name}, your CampusLink account and all associated data have been permanently deleted by an administrator.`,
          },
        });
      } catch (_) { /* email delivery optional */ }

      const { error: delErr } = await admin.auth.admin.deleteUser(userId);
      if (delErr) return json({ error: delErr.message }, 400);
      await logAct("Deleted user", "Users", profile.email, "active", "deleted", { name: profile.name });
      return json({ ok: true });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (e) {
    console.error("admin-users error", e);
    return json({ error: "Unexpected error" }, 500);
  }
});
