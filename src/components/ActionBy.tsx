import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

type LastAction = { actor_username: string; action: string; new_status: string | null; created_at: string };
const cache = new Map<string, LastAction | null>();
const listeners = new Map<string, Set<() => void>>();
let queue = new Set<string>();
let timer: ReturnType<typeof setTimeout> | null = null;

function flush() {
  const refs = [...queue];
  queue = new Set();
  timer = null;
  for (let i = 0; i < refs.length; i += 200) {
    const chunk = refs.slice(i, i + 200);
    supabase.rpc('record_last_actions', { _refs: chunk }).then(({ data }) => {
      chunk.forEach((r) => cache.set(r, null));
      (data ?? []).forEach((row) => cache.set(row.record_ref, row as LastAction));
      chunk.forEach((r) => listeners.get(r)?.forEach((fn) => fn()));
    });
  }
}

/** Shows "By <admin> · date" for the latest recorded admin action on a record. */
export default function ActionBy({ recordId }: { recordId: string }) {
  const [, force] = useState(0);
  useEffect(() => {
    const fn = () => force((n) => n + 1);
    if (!listeners.has(recordId)) listeners.set(recordId, new Set());
    listeners.get(recordId)!.add(fn);
    if (!cache.has(recordId)) {
      queue.add(recordId);
      if (!timer) timer = setTimeout(flush, 50);
    }
    return () => { listeners.get(recordId)?.delete(fn); };
  }, [recordId]);
  const a = cache.get(recordId);
  if (!a) return null;
  return (
    <div className="mt-1 text-[10px] leading-tight text-muted-foreground">
      By <span className="font-medium text-foreground">{a.actor_username}</span> · {new Date(a.created_at).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' })}
    </div>
  );
}

/** Clear cached entries after an action so the new actor shows. */
export function refreshActionBy() { cache.clear(); }
