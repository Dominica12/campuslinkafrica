import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Users, FileText, BookOpen, ArrowRight, Search, Star, Info as InfoIcon, CheckCircle, GraduationCap } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { mapListing, mapPQ, formatNaira, type Listing, type PastQuestion } from '@/lib/data';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { Button } from '@/components/ui/button';
import heroCampus from '@/assets/hero-campus.jpg';
import Seo from '@/components/Seo';
import { useListingContact } from '@/hooks/useListingContact';

const flyers = [
  { path: 'branding/flyer-jamb-cbt-1500.png', alt: 'JAMB CBT Simulator for 2025–2026 at ₦1,500 – go to Store' },
  { path: 'branding/flyer-2.png', alt: 'CampusLink Store promotion – go to Store' },
];

const Index = () => {
  const navigate = useNavigate();
  const requireAuth = useRequireAuth();
  const contactListing = useListingContact();
  const [listings, setListings] = useState<Listing[]>([]);
  const [pqs, setPqs] = useState<PastQuestion[]>([]);

  useEffect(() => {
    (async () => {
      const [{ data: l }, { data: p }] = await Promise.all([
        supabase.from('public_listings').select('*').eq('status', 'approved').eq('available', true).eq('type', 'accommodation').gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false }).limit(2),
        supabase.from('public_past_questions').select('*').eq('status', 'approved').order('downloads', { ascending: false }).limit(2),
      ]);
      setListings((l ?? []).map(mapListing));
      setPqs((p ?? []).map(mapPQ));
    })();
  }, []);

  const quickLinks = [
    { icon: Building2, label: 'Accommodation', path: '/listings', color: 'bg-primary/10 text-primary' },
    { icon: Users, label: 'Roommates', path: '/listings?tab=roommates', color: 'bg-secondary/20 text-secondary-foreground' },
    { icon: FileText, label: 'Past Questions', path: '/past-questions', color: 'bg-success/10 text-success' },
    { icon: BookOpen, label: 'Materials', path: '/materials', color: 'bg-accent/10 text-accent' },
    { icon: GraduationCap, label: 'Store', path: '/exam-prep', color: 'bg-primary/10 text-primary' },
  ];

  const howItWorks = [
    { step: '01', icon: Search, title: 'Browse', description: 'Search listings, roommates, past questions or materials from your school.' },
    { step: '02', icon: CheckCircle, title: 'Connect', description: 'Reach out directly via WhatsApp — no middlemen, no delays.' },
    { step: '03', icon: Star, title: 'Thrive', description: 'Settle in, study smarter, and help others by uploading resources.' },
  ];

  const go = (path: string) => navigate(path);

  return (
    <div className="min-h-screen pb-20">
      <Seo title="CampusLink — Student Accommodation, Roommates & Past Questions in Nigeria" description="Explore student accommodation, roommates, past questions, learning materials and exam preparation across Nigerian institutions with CampusLink." path="/" />
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img src={heroCampus} alt="Nigerian university students on campus" width={1920} height={1080} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-image-overlay/70 via-image-overlay/60 to-image-overlay/80" />
        </div>
        <div className="relative px-5 pb-12 pt-14 text-center">
          <span className="mb-3 inline-block rounded-full bg-primary/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-image-foreground backdrop-blur-sm">
            🎓 Built for Nigerian Students
          </span>
          <h1 className="mx-auto max-w-md text-2xl font-extrabold leading-tight text-image-foreground sm:text-3xl">
            Find a Place. Find Your People. <span className="text-secondary">Succeed in School.</span>
          </h1>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-image-foreground">
            Your one-stop platform for off-campus accommodation, roommate matching, past questions and academic materials across Nigerian institutions.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Button onClick={() => go('/listings')} size="lg" className="rounded-full font-semibold shadow-lg">
              <Search className="h-4 w-4" /> Explore Listings
            </Button>
            <Button onClick={() => navigate('/about')} variant="secondary" size="lg" className="rounded-full font-semibold shadow-lg hover:bg-secondary/90">
              <InfoIcon className="h-4 w-4" /> About Us
            </Button>
          </div>
        </div>
      </section>

      <div className="px-4 -mt-5 relative z-10">
        <div className="grid grid-cols-5 gap-2">
          {quickLinks.map(({ icon: Icon, label, path, color }) => (
            <button
              key={path}
              onClick={() => go(path)}
              className="flex flex-col items-center gap-2 rounded-xl bg-card p-3 shadow-md border border-border transition-transform active:scale-95"
            >
              <div className={`rounded-full p-2 ${color}`}>
                <Icon className="h-4 w-4" />
              </div>
              <span className="text-[10px] font-medium text-card-foreground text-center leading-tight">{label}</span>
            </button>
          ))}
        </div>
      </div>

      <section className="mt-10 px-4">
        <div className="mb-5 text-center">
          <h2 className="text-lg font-bold text-foreground">How It Works</h2>
          <p className="mt-1 text-xs text-muted-foreground">Three simple steps to get started</p>
        </div>
        <div className="space-y-4">
          {howItWorks.map(({ step, icon: Icon, title, description }) => (
            <div key={step} className="flex items-start gap-4 rounded-xl bg-card p-4 border border-border shadow-sm animate-fade-in">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">{step}</div>
              <div className="flex-1">
                <div className="flex items-center gap-1.5">
                  <Icon className="h-4 w-4 text-primary" />
                  <h3 className="text-sm font-semibold text-card-foreground">{title}</h3>
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10 px-4" aria-label="Store promotions">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {flyers.map((f) => (
            <button key={f.path} onClick={() => navigate('/exam-prep')} className="block overflow-hidden rounded-xl border border-border shadow-sm transition-transform hover:scale-[1.01]" aria-label={f.alt}>
              <img src={supabase.storage.from('listing-images').getPublicUrl(f.path).data.publicUrl} alt={f.alt} loading="lazy" width={2000} height={600} className="block aspect-[10/3] h-auto w-full object-contain" />
            </button>
          ))}
        </div>
      </section>

      {listings.length > 0 && (
        <section className="mt-10 px-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">Featured Listings</h2>
            <button onClick={() => go('/listings')} className="flex items-center gap-0.5 text-xs font-medium text-primary">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-3">
            {listings.map((listing) => (
              <div
                key={listing.id}
                className="animate-fade-in rounded-lg border border-border bg-card p-4 shadow-sm"
              >
                <div className="mb-2 flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold leading-tight text-card-foreground line-clamp-2 flex-1">
                    {listing.title}
                  </h3>
                  <span className="shrink-0 text-sm font-bold text-primary">{formatNaira(listing.price)}</span>
                </div>
                <p className="mb-3 text-xs text-muted-foreground">{listing.school} · {listing.location}</p>
                <div className="flex items-center justify-between">
                  <button
                    onClick={() => go(`/listings/${listing.id}`)}
                    className="text-xs font-medium text-primary"
                  >
                    View details →
                  </button>
                  <button
                    onClick={() => requireAuth(
                      () => void contactListing(listing.id, listing.title),
                      `/listings/${listing.id}`,
                      'Log in or create a free account to view contact options and message this lister on WhatsApp.',
                    )}
                    className="rounded-full bg-success px-3 py-1.5 text-xs font-medium text-success-foreground"
                  >
                    WhatsApp
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {pqs.length > 0 && (
        <section className="mt-8 px-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">Popular Past Questions</h2>
            <button onClick={() => go('/past-questions')} className="flex items-center gap-0.5 text-xs font-medium text-primary">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-3">
            {pqs.map((pq) => (
              <div key={pq.id} className="animate-fade-in rounded-lg border border-border bg-card p-4 shadow-sm">
                <div className="mb-2 flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-card-foreground leading-tight flex-1">{pq.course}</h3>
                  <span className="shrink-0 text-sm font-bold text-primary">{formatNaira(pq.price)}</span>
                </div>
                <p className="mb-3 text-xs text-muted-foreground">{pq.school} · {pq.year} · {pq.downloads} downloads</p>
                <button
                  onClick={() => go(`/buy/${pq.id}`)}
                  className="w-full rounded-lg bg-primary py-2 text-xs font-medium text-primary-foreground"
                >
                  Buy Now
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default Index;
