import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Expose-Headers": "content-disposition",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const safe = (s: string) => s.replace(/[^a-zA-Z0-9 ._-]/g, "").trim() || "download";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const auth = req.headers.get("Authorization") ?? "";
    if (!auth) return json({ error: "Not authenticated" }, 401);
    const url = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anon || !secret) return json({ error: "Download unavailable" }, 503);
    const asUser = createClient(url, anon, { global: { headers: { Authorization: auth } } });
    const { data: u } = await asUser.auth.getUser();
    if (!u?.user) return json({ error: "Not authenticated" }, 401);
    const { fileId } = await req.json().catch(() => ({}));
    if (typeof fileId !== "string" || !/^[0-9a-f-]{36}$/i.test(fileId)) return json({ error: "fileId is required" }, 400);

    const admin = createClient(url, secret);
    const { data: suspended } = await admin.rpc('is_suspended', { _user_id: u.user.id });
    if (suspended) return json({ error: 'Account access restricted' }, 403);
    const { data: f } = await admin.from("exam_files").select("id, product_id, title, file_path, status").eq("id", fileId).maybeSingle();
    if (!f || f.status !== "published") return json({ error: "File not available" }, 404);

    const { data: roles } = await admin.from("user_roles").select("role").eq("user_id", u.user.id).eq("role", "admin");
    const isAdmin = (roles ?? []).length > 0;
    if (!isAdmin) {
      const { data: ents } = await admin.from("exam_entitlements").select("starts_at, expires_at, revoked, exam_orders!inner(payment_status,delivery_status)")
        .eq("user_id", u.user.id).eq("product_id", f.product_id).eq("revoked", false);
      const ok = (ents ?? []).some((e) => e.exam_orders.payment_status === 'confirmed' && e.exam_orders.delivery_status === 'delivered' && new Date(e.starts_at) <= new Date() && (!e.expires_at || new Date(e.expires_at) > new Date()));
      if (!ok) return json({ error: "You have not purchased this bundle" }, 403);
    }
    const { data: blob, error } = await admin.storage.from("exam-files").download(f.file_path);
    if (error || !blob) return json({ error: "File missing" }, 404);
    return new Response(blob, { headers: { ...cors, "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${safe(f.title)}.pdf"` } });
  } catch (_e) {
    return json({ error: "Download failed" }, 500);
  }
});
