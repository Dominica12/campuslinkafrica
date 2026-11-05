import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Users, FileText, BookOpen, ArrowRight, Search, Star, Info as InfoIcon, CheckCircle, GraduationCap } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { mapListing, mapPQ, formatNaira, type Listing, type PastQuestion } from '@/lib/data';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { Button } from '@/components/ui/button';
import heroCampus from '@/assets/hero-campus.jpg';

const Index = () => {
  const navigate = useNavigate();
  const requireAuth = useRequireAuth();
  const [listings, setListings] = useState<Listing[]>([]);
  const [pqs, setPqs] = useState<PastQuestion[]>([]);

  useEffect(() => {
    (async () => {
      const [{ data: l }, { data: p }] = await Promise.all([
        supabase.from('listings').select('*').eq('status', 'approved').eq('available', true).eq('type', 'accommodation').gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false }).limit(2),
        supabase.from('past_questions').select('*').eq('status', 'approved').order('downloads', { ascending: false }).limit(2),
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
    { icon: GraduationCap, label: 'Exam Prep', path: '/exam-prep', color: 'bg-primary/10 text-primary' },
  ];

  const howItWorks = [
    { step: '01', icon: Search, title: 'Browse', description: 'Search listings, roommates, past questions or materials from your school.' },
    { step: '02', icon: CheckCircle, title: 'Connect', description: 'Reach out directly via WhatsApp — no middlemen, no delays.' },
    { step: '03', icon: Star, title: 'Thrive', description: 'Settle in, study smarter, and help others by uploading resources.' },
  ];

  const go = (path: string) => requireAuth(() => navigate(path), path);

  return (
    <div className="min-h-screen pb-20">
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img src={heroCampus} alt="Nigerian university students on campus" width={1920} height={1080} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-foreground/85 via-foreground/70 to-foreground/90" />
          <div className="absolute inset-0 bg-foreground/20" />
        </div>
        <div className="relative mx-auto max-w-3xl px-5 pb-14 pt-16 text-center sm:pb-20 sm:pt-20">
          <span className="mb-4 inline-block rounded-full bg-primary/25 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-primary-foreground backdrop-blur-sm">
            🎓 Built for Nigerian Students
          </span>
          <h1 className="mx-auto max-w-2xl text-3xl font-extrabold leading-tight tracking-tight text-primary-foreground sm:text-4xl md:text-5xl">
            Find a Place. Find Your People. <span className="text-secondary">Succeed in School.</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-primary-foreground/90 sm:text-lg">
            Your one-stop platform for off-campus accommodation, roommate matching, past questions and academic materials across Nigerian institutions.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Button onClick={() => go('/listings')} size="lg" className="rounded-full px-7 text-base font-semibold shadow-lg shadow-primary/30">
              <Search className="h-5 w-5" /> Explore Listings
            </Button>
            <Button onClick={() => navigate('/about')} variant="outline" size="lg" className="rounded-full border-primary-foreground/50 bg-primary-foreground/15 px-7 text-base font-semibold text-primary-foreground backdrop-blur-md hover:bg-primary-foreground/25 hover:text-primary-foreground">
              <InfoIcon className="h-5 w-5" /> About Us
            </Button>
          </div>
        </div>
      </section>

      <div className="relative z-10 -mt-6 px-4 sm:-mt-8">
        <div className="mx-auto flex max-w-3xl flex-wrap justify-center gap-2 sm:grid sm:grid-cols-5 sm:gap-3">
          {quickLinks.map(({ icon: Icon, label, path, color }) => (
            <button
              key={path}
              onClick={() => go(path)}
              className="flex w-[29%] min-w-[92px] flex-col items-center gap-2 rounded-xl border border-border bg-card p-3 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md active:scale-95 sm:w-auto"
            >
              <div className={`rounded-full p-2.5 ${color}`}>
                <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <span className="text-center text-[11px] font-semibold leading-tight text-card-foreground sm:text-xs">{label}</span>
            </button>
          ))}
        </div>
      </div>

      <section className="mx-auto mt-12 max-w-3xl px-4">
        <div className="mb-6 text-center">
          <h2 className="text-xl font-bold text-foreground">How It Works</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">Three simple steps to get started</p>
        </div>
        <div className="space-y-4">
          {howItWorks.map(({ step, icon: Icon, title, description }) => (
            <div key={step} className="flex items-start gap-4 rounded-xl border border-border bg-card p-5 shadow-sm animate-fade-in">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-bold">{step}</div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <Icon className="h-5 w-5 text-primary" />
                  <h3 className="text-base font-semibold text-card-foreground">{title}</h3>
                </div>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {listings.length > 0 && (
        <section className="mx-auto mt-12 max-w-3xl px-4">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-foreground">Featured Listings</h2>
            <button onClick={() => go('/listings')} className="flex items-center gap-1 text-sm font-medium text-primary">
              View all <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <div className="space-y-3">
            {listings.map((listing) => (
              <div
                key={listing.id}
                className="animate-fade-in rounded-lg border border-border bg-card p-4 shadow-sm"
              >
                <div className="mb-2 flex items-start justify-between gap-2">
                  <h3 className="text-base font-semibold leading-tight text-card-foreground line-clamp-2 flex-1">
                    {listing.title}
                  </h3>
                  <span className="shrink-0 text-base font-bold text-primary">{formatNaira(listing.price)}</span>
                </div>
                <p className="mb-3 text-sm text-muted-foreground">{listing.school} · {listing.location}</p>
                <div className="flex items-center justify-between">
                  <button
                    onClick={() => go(`/listings/${listing.id}`)}
                    className="text-sm font-medium text-primary"
                  >
                    View details →
                  </button>
                  <button
                    onClick={() => requireAuth(
                      () => window.open(`https://wa.me/${listing.whatsapp.replace('+', '')}`, '_blank'),
                      '/listings',
                    )}
                    className="rounded-full bg-success px-4 py-2 text-sm font-medium text-success-foreground"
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
        <section className="mx-auto mt-10 max-w-3xl px-4">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-foreground">Popular Past Questions</h2>
            <button onClick={() => go('/past-questions')} className="flex items-center gap-1 text-sm font-medium text-primary">
              View all <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <div className="space-y-3">
            {pqs.map((pq) => (
              <div key={pq.id} className="animate-fade-in rounded-lg border border-border bg-card p-4 shadow-sm">
                <div className="mb-2 flex items-start justify-between gap-2">
                  <h3 className="text-base font-semibold text-card-foreground leading-tight flex-1">{pq.course}</h3>
                  <span className="shrink-0 text-base font-bold text-primary">{formatNaira(pq.price)}</span>
                </div>
                <p className="mb-3 text-sm text-muted-foreground">{pq.school} · {pq.year} · {pq.downloads} downloads</p>
                <button
                  onClick={() => go(`/buy/${pq.id}`)}
                  className="w-full rounded-lg bg-primary py-2.5 text-sm font-medium text-primary-foreground"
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
