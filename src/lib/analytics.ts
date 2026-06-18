/**
 * Google Analytics 4 + in-app page-visit tracker.
 *
 * To enable GA4, set `VITE_GA4_MEASUREMENT_ID` in your environment to your
 * `G-XXXXXXXXXX` ID. While the value is missing or the default placeholder,
 * GA4 stays disabled and only in-app tracking runs.
 */
import { supabase } from '@/integrations/supabase/client';

const GA4_ID = import.meta.env.VITE_GA4_MEASUREMENT_ID as string | undefined;
const GA4_PLACEHOLDER = 'G-XXXXXXXXXX';

export const ga4Enabled = !!GA4_ID && GA4_ID !== GA4_PLACEHOLDER;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let ga4Loaded = false;
export function initGA4() {
  if (!ga4Enabled || ga4Loaded || typeof window === 'undefined') return;
  ga4Loaded = true;
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`;
  document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag('js', new Date());
  window.gtag('config', GA4_ID, { send_page_view: false });
}

function getVisitorId(): string {
  try {
    let id = localStorage.getItem('cl_visitor_id');
    if (!id) {
      id = (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`);
      localStorage.setItem('cl_visitor_id', id);
    }
    return id;
  } catch {
    return 'anon';
  }
}

function deviceType(): string {
  if (typeof navigator === 'undefined') return 'unknown';
  const ua = navigator.userAgent.toLowerCase();
  if (/ipad|tablet/.test(ua)) return 'tablet';
  if (/mobi|android|iphone/.test(ua)) return 'mobile';
  return 'desktop';
}

export function trackPageView(path: string) {
  // GA4
  if (ga4Enabled && typeof window !== 'undefined' && window.gtag) {
    window.gtag('event', 'page_view', {
      page_path: path,
      page_location: window.location.href,
      page_title: document.title,
    });
  }
  // In-app
  const visitor = getVisitorId();
  const userId = (() => {
    try {
      const raw = localStorage.getItem('sb-izgzjweqmyvxdxcekylf-auth-token');
      if (!raw) return null;
      return JSON.parse(raw)?.user?.id ?? null;
    } catch {
      return null;
    }
  })();
  // Fire-and-forget
  void supabase.from('page_visits').insert({
    visitor_id: visitor,
    user_id: userId,
    path,
    referrer: typeof document !== 'undefined' ? document.referrer || null : null,
    user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : null,
    device: deviceType(),
  });
}
