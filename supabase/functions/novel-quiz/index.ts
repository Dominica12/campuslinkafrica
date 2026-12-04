import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { scoreObjectiveAnswers } from '../_shared/learningScoring.ts';
import { collectImagePaths } from '../_shared/learningImages.ts';

const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), {
  status, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
});
const schema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('assets'), novelId: z.string().uuid() }),
  z.object({ action: z.literal('start'), novelId: z.string().uuid(), chapterId: z.string().uuid().optional() }),
  z.object({ action: z.literal('submit'), token: z.string().max(60000), answers: z.record(z.enum(['A', 'B', 'C', 'D'])).refine(v => Object.keys(v).length <= 1000) }),
  z.object({ action: z.literal('result'), attemptId: z.string().uuid() }),
]);
const tokenSchema = z.object({
  uid: z.string().uuid(), sid: z.string().uuid(), started: z.number(), expires: z.number(),
  novelId: z.string().uuid(), chapterId: z.string().uuid().nullable(),
  ids: z.array(z.string().uuid()).min(1).max(1000),
});
const encoder = new TextEncoder();
const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
const unb64 = (s: string) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'POST required' }, 405);
  try {
    const auth = req.headers.get('Authorization');
    if (!auth?.startsWith('Bearer ')) return json({ error: 'Sign in required' }, 401);
    const url = Deno.env.get('SUPABASE_URL');
    const anon = Deno.env.get('SUPABASE_ANON_KEY');
    const secret = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!url || !anon || !secret) return json({ error: 'Novel practice unavailable' }, 503);
    const userClient = createClient(url, anon, { global: { headers: { Authorization: auth } } });
    const { data: claims, error: authError } = await userClient.auth.getClaims(auth.slice(7));
    const uid = claims?.claims?.sub;
    if (authError || typeof uid !== 'string') return json({ error: 'Sign in required' }, 401);
    const admin = createClient(url, secret);
    const { data: suspended, error: suspendedError } = await admin.rpc('is_suspended', { _user_id: uid });
    if (suspendedError) throw suspendedError;
    if (suspended) return json({ error: 'Account access restricted' }, 403);
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) return json({ error: 'Invalid novel practice request' }, 400);
    const input = parsed.data;

    const signImages = async (value: unknown, allowedPrefix?: string) => {
      const images: Record<string, string> = {};
      const paths = [...collectImagePaths(value)].filter(path => !allowedPrefix || path.startsWith(allowedPrefix));
      if (paths.length) {
        const { data: signed, error } = await admin.storage.from('question-images').createSignedUrls(paths, 3600);
        if (error) throw error;
        signed?.forEach(s => { if (s.path && s.signedUrl) images[s.path] = s.signedUrl; });
      }
      return images;
    };

    if (input.action === 'assets') {
      const { data: novel, error: novelError } = await admin.from('jamb_novels')
        .select('id,status,cover_path,overview,study_instructions,characters_content,themes_content')
        .eq('id', input.novelId).maybeSingle();
      if (novelError) throw novelError;
      if (!novel) return json({ error: 'Novel not found' }, 404);
      const { data: role, error: roleError } = await admin.from('user_roles').select('role').eq('user_id', uid).eq('role', 'admin').maybeSingle();
      if (roleError) throw roleError;
      if (novel.status !== 'published' && !role) return json({ error: 'This novel is not published' }, 403);
      let chapterQuery = admin.from('jamb_novel_chapters')
        .select('summary,important_events,characters,themes,key_lessons,revision_notes')
        .eq('novel_id', novel.id).order('position').range(0, 999);
      if (!role) chapterQuery = chapterQuery.eq('status', 'published');
      const { data: chapters, error: chapterError } = await chapterQuery;
      if (chapterError) throw chapterError;
      let coverUrl: string | null = null;
      if (novel.cover_path?.startsWith(`${novel.id}/`)) {
        const { data: signedCover, error: coverError } = await admin.storage.from('novel-covers').createSignedUrl(novel.cover_path, 3600);
        if (coverError) throw coverError;
        coverUrl = signedCover.signedUrl;
      }
      return json({ questions: [], coverUrl, images: await signImages({ novel, chapters }, `novels/${novel.id}/`) });
    }

    const savedResponse = async (attempt: any) => {
      const questions = Array.isArray(attempt.question_results) ? attempt.question_results : [];
      return json({
        attempt,
        questions,
        answers: Object.fromEntries(questions.filter((q: any) => q.selected_option).map((q: any) => [q.id, q.selected_option])),
        score: attempt.score,
        total: attempt.total_questions,
        attempted: attempt.total_questions,
        incorrect: attempt.incorrect_answers,
        percentage: Number(attempt.percentage),
        attemptId: attempt.id,
        images: await signImages(questions),
      });
    };

    if (input.action === 'result') {
      const { data: attempt, error } = await admin.from('jamb_novel_quiz_attempts').select('*').eq('id', input.attemptId).eq('user_id', uid).maybeSingle();
      if (error) throw error;
      if (!attempt) return json({ error: 'Novel quiz result not found' }, 404);
      return savedResponse(attempt);
    }

    const key = await crypto.subtle.importKey('raw', encoder.encode(`novel-quiz-v1:${secret}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
    if (input.action === 'start') {
      const { data: novel, error: novelError } = await admin.from('jamb_novels').select('id,slug,title,exam_year,author,status').eq('id', input.novelId).eq('status', 'published').maybeSingle();
      if (novelError) throw novelError;
      if (!novel) return json({ error: 'Novel is not published' }, 404);
      let chapter: any = null;
      if (input.chapterId) {
        const { data, error } = await admin.from('jamb_novel_chapters').select('id,novel_id,title,position,status').eq('id', input.chapterId).eq('novel_id', input.novelId).eq('status', 'published').maybeSingle();
        if (error) throw error;
        if (!data) return json({ error: 'Chapter is not published' }, 404);
        chapter = data;
      }
      let query = admin.from('jamb_novel_questions').select('id,novel_id,chapter_id,category,difficulty,body,option_a,option_b,option_c,option_d,position')
        .eq('novel_id', input.novelId).eq('status', 'published').order('position').order('id').range(0, 999);
      if (input.chapterId) query = query.eq('chapter_id', input.chapterId);
      const { data: questions, error: questionError } = await query;
      if (questionError) throw questionError;
      if (!questions?.length) return json({ error: chapter ? 'No published practice questions for this chapter yet.' : 'No published mixed practice questions yet.' }, 404);
      const started = Date.now();
      const payload = { uid, sid: crypto.randomUUID(), started, expires: started + 24 * 3600000, novelId: input.novelId, chapterId: input.chapterId ?? null, ids: questions.map(q => q.id) };
      const body = b64(encoder.encode(JSON.stringify(payload)));
      const signature = b64(new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(body))));
      return json({ novel, chapter, questions, token: `${body}.${signature}`, sessionId: payload.sid, images: await signImages(questions) });
    }

    const [body, signature, extra] = input.token.split('.');
    if (!body || !signature || extra || !await crypto.subtle.verify('HMAC', key, unb64(signature), encoder.encode(body))) return json({ error: 'Invalid novel quiz session' }, 403);
    const verified = tokenSchema.safeParse(JSON.parse(new TextDecoder().decode(unb64(body))));
    if (!verified.success || verified.data.uid !== uid || verified.data.expires < Date.now()) return json({ error: 'Novel quiz session expired' }, 403);
    const session = verified.data;
    if (Object.keys(input.answers).some(id => !session.ids.includes(id))) return json({ error: 'Answer does not belong to this quiz session' }, 400);

    const { data: existing, error: existingError } = await admin.from('jamb_novel_quiz_attempts').select('*').eq('session_id', session.sid).eq('user_id', uid).maybeSingle();
    if (existingError) throw existingError;
    if (existing) return savedResponse(existing);

    const { data: novel, error: novelError } = await admin.from('jamb_novels').select('id,title,status').eq('id', session.novelId).eq('status', 'published').maybeSingle();
    if (novelError) throw novelError;
    if (!novel) return json({ error: 'This novel is no longer published' }, 409);
    let chapter: any = null;
    if (session.chapterId) {
      const { data, error } = await admin.from('jamb_novel_chapters').select('id,title,status').eq('id', session.chapterId).eq('novel_id', session.novelId).eq('status', 'published').maybeSingle();
      if (error) throw error;
      if (!data) return json({ error: 'This chapter is no longer published' }, 409);
      chapter = data;
    }
    const raw: any[] = [];
    for (let i = 0; i < session.ids.length; i += 100) {
      const { data, error } = await admin.from('jamb_novel_questions').select('*').in('id', session.ids.slice(i, i + 100)).eq('novel_id', session.novelId).eq('status', 'published');
      if (error) throw error;
      raw.push(...(data ?? []));
    }
    const questions = raw.filter(q => session.ids.includes(q.id) && (session.chapterId ? q.chapter_id === session.chapterId : true)).sort((a, b) => session.ids.indexOf(a.id) - session.ids.indexOf(b.id));
    if (questions.length !== session.ids.length) return json({ error: 'Quiz questions changed; start a new quiz' }, 409);
    if (questions.some(q => !input.answers[q.id])) return json({ error: 'Answer every question before submitting.' }, 400);

    const summary = scoreObjectiveAnswers(questions, input.answers);
    const questionResults = questions.map(q => ({
      ...q,
      novel_title: novel.title,
      chapter_title: chapter?.title ?? null,
      selected_option: input.answers[q.id],
      is_correct: input.answers[q.id] === q.correct_option,
    }));
    const row = {
      session_id: session.sid,
      user_id: uid,
      novel_id: novel.id,
      chapter_id: chapter?.id ?? null,
      novel_title: novel.title,
      chapter_title: chapter?.title ?? null,
      quiz_scope: chapter ? 'chapter' : 'mixed',
      total_questions: summary.total,
      correct_answers: summary.score,
      incorrect_answers: summary.total - summary.score,
      score: summary.score,
      percentage: summary.percentage,
      question_results: questionResults,
    };
    const { error: saveError } = await admin.from('jamb_novel_quiz_attempts').upsert(row, { onConflict: 'session_id', ignoreDuplicates: true });
    if (saveError) throw saveError;
    const { data: saved, error: savedError } = await admin.from('jamb_novel_quiz_attempts').select('*').eq('session_id', session.sid).eq('user_id', uid).single();
    if (savedError) throw savedError;
    return savedResponse(saved);
  } catch (error) {
    console.error('Novel quiz request failed', error);
    return json({ error: 'Could not complete the novel quiz request' }, 500);
  }
});
