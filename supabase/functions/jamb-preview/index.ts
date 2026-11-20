import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { pdfKeysAllowed } from './pdfPolicy.ts';

const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), {
  status, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
});
// JAMB stays the default so existing JAMB clients are unchanged.
const exam = z.enum(['JAMB', 'WAEC']).default('JAMB');
const schema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('list'), exam: exam }),
  z.object({ action: z.literal('start'), exam: exam, collectionIds: z.array(z.string().uuid()).min(1).max(5), minutes: z.number().int().min(1).max(180) }),
  // part 'questions' is a student-safe question paper (no keys/explanations); 'answers'/'all' stay admin-only.
  z.object({ action: z.literal('pdf'), exam: exam, part: z.enum(['questions', 'answers', 'all']).default('all'), package: z.literal('jamb-pdf').optional() }),
  z.object({ action: z.literal('submit'), exam: exam, token: z.string().max(60000), answers: z.record(z.enum(['A', 'B', 'C', 'D', 'E'])).refine(v => Object.keys(v).length <= 1000) }),
]);
const encoder = new TextEncoder();
const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
const unb64 = (s: string) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));
const tokenSchema = z.object({ uid: z.string().uuid(), ids: z.array(z.string().uuid()).min(1).max(1000), deadline: z.number(), expires: z.number(), exam: z.enum(['JAMB', 'WAEC']).default('JAMB') });

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'POST required' }, 405);
  try {
    const auth = req.headers.get('Authorization');
    if (!auth?.startsWith('Bearer ')) return json({ error: 'Sign in required' }, 401);
    const url = Deno.env.get('SUPABASE_URL');
    const anon = Deno.env.get('SUPABASE_ANON_KEY');
    const secret = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!url || !anon || !secret) return json({ error: 'Preview unavailable' }, 503);
    const userClient = createClient(url, anon, { global: { headers: { Authorization: auth } } });
    const { data: claims, error: authError } = await userClient.auth.getClaims(auth.slice(7));
    const uid = claims?.claims?.sub;
    if (authError || typeof uid !== 'string') return json({ error: 'Sign in required' }, 401);
    const admin = createClient(url, secret);
    const { data: suspended, error: suspendedError } = await admin.rpc('is_suspended', { _user_id: uid });
    if (suspendedError) throw suspendedError;
    if (suspended) return json({ error: 'Account access restricted' }, 403);
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) return json({ error: 'Invalid preview request' }, 400);
    const input = parsed.data;
    const { data: role, error: roleError } = await admin.from('user_roles').select('id').eq('user_id', uid).eq('role', 'admin').maybeSingle();
    if (roleError) throw roleError;
    const jambPackage = input.action === 'pdf' && input.package === 'jamb-pdf';
    if (jambPackage) {
      if (input.exam !== 'JAMB') return json({ error: 'The JAMB PDF package contains JAMB content only' }, 403);
      const { data: entitlements, error: ee } = await admin.from('exam_entitlements')
        .select('starts_at,expires_at,exam_orders!inner(payment_status,delivery_status)')
        .eq('user_id', uid).eq('product_id', '1a2a3bc4-1429-44d1-9acd-f3fdb0ce834f').eq('revoked', false)
        .eq('exam_orders.payment_status', 'confirmed').eq('exam_orders.delivery_status', 'delivered');
      if (ee) throw ee;
      if (!entitlements?.some(e => Date.parse(e.starts_at) <= Date.now() && (!e.expires_at || Date.parse(e.expires_at) > Date.now()))) return json({ error: 'Purchase and activate the JAMB Past Questions PDF in the Store first' }, 403);
    } else if (!role) {
      // Generated question papers never substitute for a separately purchased PDF.
      if (input.action === 'pdf') return json({ error: 'Purchased PDFs are available through My Purchases' }, 403);
      const { data: allowed, error: accessError } = await userClient.rpc('store_has_cbt_access', { _exam: input.exam });
      if (accessError || !allowed) return json({ error: `Purchase and activate the ${input.exam} CBT Simulator in the Store first` }, 403);
    }
    // Paid JAMB keys require the verified entitlement above; other review stays admin-only.
    if (input.action === 'pdf' && !pdfKeysAllowed(jambPackage, !!role, input.part)) {
      return json({ error: 'PDF preview is limited to admin review during this pilot' }, 403);
    }
    const { data: collections, error: ce } = await admin.from('question_collections')
      .select('id, subject, exam_type, exam_year, status, questions(count)')
      .eq('exam_type', input.exam).eq('status', 'published').order('subject').order('exam_year', { ascending: false });
    if (ce) throw ce;
    // JAMB pilot remains limited to 2025; WAEC serves every published WAEC collection.
    const available = (collections ?? []).filter(c => c.questions?.[0]?.count > 0);
    const label = (c: { subject: string; exam_year: number }) => `${c.subject} ${c.exam_year}`;
    if (input.action === 'list') return json({ collections: available.map(c => ({ id: c.id, subject: label(c), year: c.exam_year, count: c.questions[0].count })) });
    const key = await crypto.subtle.importKey('raw', encoder.encode(`jamb-preview-v1:${secret}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
    let attempt: z.infer<typeof tokenSchema> | undefined;
    if (input.action === 'submit') {
      const [body, signature, extra] = input.token.split('.');
      if (!body || !signature || extra || !await crypto.subtle.verify('HMAC', key, unb64(signature), encoder.encode(body))) return json({ error: 'Invalid practice session' }, 403);
      const verified = tokenSchema.safeParse(JSON.parse(new TextDecoder().decode(unb64(body))));
      if (!verified.success || verified.data.uid !== uid || verified.data.exam !== input.exam || verified.data.expires < Date.now()) return json({ error: 'Practice session expired' }, 403);
      attempt = verified.data;
      if (Object.keys(input.answers).some(id => !attempt?.ids.includes(id))) return json({ error: 'Answer does not belong to this session' }, 400);
    }
    const collectionIds = input.action === 'start' ? [...new Set(input.collectionIds)] : available.map(c => c.id);
    if (collectionIds.some(id => !available.some(c => c.id === id))) return json({ error: 'Only published subjects are available' }, 403);
    if (input.action === 'start' && input.exam === 'JAMB') {
      const chosen = available.filter(c => collectionIds.includes(c.id));
      if (chosen.length !== 4 || !chosen.some(c => /\benglish\b|use of english/i.test(c.subject))) return json({ error: 'JAMB practice requires exactly four subjects, including English.' }, 400);
    }
    const withKeys = input.action !== 'start' && !(input.action === 'pdf' && input.part === 'questions' && !jambPackage);
    const fields = withKeys
      ? 'id,collection_id,reference_id,position,question_type,body,option_a,option_b,option_c,option_d,option_e,correct_option,explanation'
      : 'id,collection_id,reference_id,position,question_type,body,option_a,option_b,option_c,option_d,option_e';
    // Submit looks up the session's question IDs in small batches so long four-subject attempts stay within URL limits.
    const raw: any[] = [];
    if (attempt) {
      for (let i = 0; i < attempt.ids.length; i += 100) {
        const { data, error: qe } = await admin.from('questions').select(fields).in('id', attempt.ids.slice(i, i + 100));
        if (qe) throw qe;
        raw.push(...(data ?? []).filter((q: any) => collectionIds.includes(q.collection_id)));
      }
    } else if (jambPackage) {
      // Always read every current published question, without the CBT attempt limit or a stale PDF snapshot.
      for (const id of collectionIds) {
        for (let offset = 0; ; offset += 500) {
          const { data, error: qe } = await admin.from('questions').select(fields).eq('collection_id', id).order('position').order('id').range(offset, offset + 499);
          if (qe) throw qe;
          raw.push(...(data ?? []));
          if (!data || data.length < 500) break;
        }
      }
    } else {
      const { data, error: qe } = await admin.from('questions').select(fields).in('collection_id', collectionIds).order('position').range(0, 999);
      if (qe) throw qe;
      raw.push(...(data ?? []));
    }
    const questions = raw.filter(q => !attempt || attempt.ids.includes(q.id)).sort((a, b) => {
      const subjectA = label(available.find(c => c.id === a.collection_id) ?? { subject: '', exam_year: 0 });
      const subjectB = label(available.find(c => c.id === b.collection_id) ?? { subject: '', exam_year: 0 });
      const typeOrder = ['objective', 'theory', 'practical'];
      return subjectA.localeCompare(subjectB) || (jambPackage ? 0 : typeOrder.indexOf(a.question_type) - typeOrder.indexOf(b.question_type)) || a.position - b.position || a.id.localeCompare(b.id);
    });
    if (!questions.length) return json({ error: 'No published questions available' }, 404);
    if (attempt && questions.length !== attempt.ids.length) return json({ error: 'Session questions changed; start a new practice' }, 409);
    const referenceIds = [...new Set(questions.map(q => q.reference_id).filter(Boolean))];
    const usedCollectionIds = [...new Set(questions.map(q => q.collection_id))];
    const { data: refs, error: re } = await admin.from('question_references').select('id,collection_id,title,kind,content,image_path')
      .in('collection_id', usedCollectionIds).in('id', referenceIds);
    if (re) throw re;
    const references = refs ?? [];
    const paths = new Set<string>();
    for (const row of [...questions, ...references]) {
      for (const value of Object.values(row)) {
        if (typeof value !== 'string') continue;
        for (const match of value.matchAll(/data-path=["']([^"']+)["']/g)) paths.add(match[1]);
      }
    }
    references.forEach(r => { if (r.image_path) paths.add(r.image_path); });
    const images: Record<string, string> = {};
    if (paths.size) {
      const { data: signed, error: se } = await admin.storage.from('question-images').createSignedUrls([...paths], 3600);
      if (se) throw se;
      signed?.forEach(s => { if (s.path && s.signedUrl) images[s.path] = s.signedUrl; });
    }
    const result = { collections: available.filter(c => usedCollectionIds.includes(c.id)).map(c => ({ id: c.id, subject: label(c), ...(jambPackage ? { year: c.exam_year } : {}), count: c.questions[0].count })), questions, references, images };
    if (input.action === 'start') {
      const deadline = Date.now() + input.minutes * 60000;
      const body = b64(encoder.encode(JSON.stringify({ uid, ids: questions.map(q => q.id), deadline, expires: deadline + 24 * 3600000, exam: input.exam })));
      const signature = b64(new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(body))));
      return json({ ...result, token: `${body}.${signature}`, deadline });
    }
    if (input.action === 'submit') {
      // Late requests may submit for feedback, but late answers cannot earn points.
      const timedOut = !!attempt && Date.now() > attempt.deadline + 15000;
      const acceptedAnswers = timedOut ? {} : input.answers;
      const objective = questions.filter(q => q.question_type === 'objective');
      const score = objective.filter(q => acceptedAnswers[q.id] === q.correct_option).length;
      return json({ ...result, score, total: objective.length, timedOut, answers: acceptedAnswers });
    }
    return json(result);
  } catch {
    return json({ error: 'Could not load the practice preview' }, 500);
  }
});