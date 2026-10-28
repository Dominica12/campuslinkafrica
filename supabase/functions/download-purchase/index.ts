import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Expose-Headers": "content-disposition",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const safeName = (s: string) => s.replace(/[^a-zA-Z0-9 ._-]/g, "").trim() || "download";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader) return json({ error: "Not authenticated" }, 401);

    const asUser = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData } = await asUser.auth.getUser();
    const caller = userData?.user;
    if (!caller) return json({ error: "Not authenticated" }, 401);

    const { purchaseId } = await req.json().catch(() => ({}));
    if (!purchaseId) return json({ error: "purchaseId is required" }, 400);

    const admin = createClient(SUPABASE_URL, SERVICE_KEY);

    const { data: purchase } = await admin
      .from("purchases")
      .select("id, user_id, status, item_type, pq_id, material_id, pq_course, pq_year, access_revoked, refund_status")
      .eq("id", purchaseId)
      .maybeSingle();

    if (!purchase) return json({ error: "Purchase not found" }, 404);
    if (purchase.user_id !== caller.id) return json({ error: "This purchase does not belong to you" }, 403);
    if (purchase.access_revoked || purchase.refund_status === "refunded") {
      return json({ error: "This purchase was refunded, so the file is no longer available" }, 403);
    }
    if (!["approved", "completed"].includes(purchase.status)) {
      return json({ error: "Your payment has not been confirmed yet" }, 403);
    }

    let bucket: string;
    let filePath: string | null = null;
    let fileName: string;

    if (purchase.item_type === "material" && purchase.material_id) {
      bucket = "materials";
      const { data: m } = await admin
        .from("materials")
        .select("file_path, title")
        .eq("id", purchase.material_id)
        .maybeSingle();
      filePath = m?.file_path ?? null;
      fileName = `${safeName(m?.title ?? "material")}.pdf`;
      if (filePath) {
        const { data: cur } = await admin
          .from("materials")
          .select("downloads")
          .eq("id", purchase.material_id)
          .maybeSingle();
        await admin
          .from("materials")
          .update({ downloads: (cur?.downloads ?? 0) + 1 })
          .eq("id", purchase.material_id);
      }
    } else if (purchase.pq_id) {
      bucket = "past-questions";
      const { data: q } = await admin
        .from("past_questions")
        .select("file_path, course, year")
        .eq("id", purchase.pq_id)
        .maybeSingle();
      filePath = q?.file_path ?? null;
      fileName = `${safeName(`${q?.course ?? "past-question"} ${q?.year ?? ""}`)}.pdf`;
    } else {
      return json({ error: "This purchase has no linked file" }, 404);
    }

    if (!filePath) return json({ error: "File is no longer available" }, 404);

    const { data: blob, error } = await admin.storage.from(bucket).download(filePath);
    if (error || !blob) return json({ error: "Could not read the file" }, 500);

    const bytes = new Uint8Array(await blob.arrayBuffer());
    return new Response(bytes, {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    console.error("download-purchase error", e);
    return json({ error: "Unexpected error" }, 500);
  }
});
