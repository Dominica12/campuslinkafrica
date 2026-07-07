import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Users, FileText, BookOpen, ArrowRight, Search, Star, CheckCircle, Sparkles, Shield, Zap } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { mapListing, mapPQ, formatNaira, type Listing, type PastQuestion } from '@/lib/data';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import heroCampus from '@/assets/hero-campus.jpg';

const Index = () => {
  const navigate = useNavigate();
  const requireAuth = useRequireAuth();
  const { isAuthenticated } = useAuth();
  const [listings, setListings] = useState<Listing[]>([]);
  const [pqs, setPqs] = useState<PastQuestion[]>([]);

  useEffect(() => {
    (async () => {
      const [{ data: l }, { data: p }] = await Promise.all([
        supabase.from('listings').select('*').eq('status', 'approved').eq('available', true).eq('type', 'accommodation').order('created_at', { ascending: false }).limit(3),
        supabase.from('past_questions').select('*').eq('status', 'approved').order('downloads', { ascending: false }).limit(3),
      ]);
      setListings((l ?? []).map(mapListing));
      setPqs((p ?? []).map(mapPQ));
    })();
  }, []);

  const quickLinks = [
    { icon: Building2, label: 'Accommodation', path: '/listings', gradient: 'from-primary/20 to-primary/5', iconColor: 'text-primary' },
    { icon: Users, label: 'Roommates', path: '/listings?tab=roommates', gradient: 'from-secondary/30 to-secondary/5', iconColor: 'text-secondary-foreground' },
    { icon: FileText, label: 'Past Questions', path: '/past-questions', gradient: 'from-success/20 to-success/5', iconColor: 'text-success' },
    { icon: BookOpen, label: 'Materials', path: '/materials', gradient: 'from-accent/20 to-accent/5', iconColor: 'text-accent' },
  ];

  const howItWorks = [
    { step: '01', icon: Search, title: 'Browse', description: 'Search listings, roommates, past questions or materials from your school.' },
    { step: '02', icon: CheckCircle, title: 'Connect', description: 'Reach out directly via WhatsApp — no middlemen, no delays.' },
    { step: '03', icon: Star, title: 'Thrive', description: 'Settle in, study smarter, and help others by uploading resources.' },
  ];

  const features = [
    { icon: Shield, title: 'Verified & Safe', desc: 'Every listing reviewed by our admin team before going live.' },
    { icon: Zap, title: 'Fast & Free', desc: 'Browse and connect instantly — no fees to find your next home.' },
    { icon: Sparkles, title: 'Student-First', desc: 'Built by Nigerian students, for Nigerian students.' },
  ];

  const go = (path: string) => requireAuth(() => navigate(path), path);

  return (
    <div className="min-h-screen pb-24 md:pb-10">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img src={heroCampus} alt="Nigerian university students on campus" width={1920} height={1080} className="h-full w-full object-cover" />
          <div className="absolute inset-0 gradient-hero" />
          <div className="absolute inset-0 bg-gradient-glow opacity-70" />
        </div>
        <div className="relative mx-auto max-w-5xl px-5 pb-20 pt-16 text-center md:pb-32 md:pt-24">
          <span className="mb-4 inline-flex items-center gap-1.5 rounded-full glass-dark px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-white animate-fade-in">
            <Sparkles className="h-3.5 w-3.5 text-secondary" /> Built for Nigerian Students
          </span>
          <h1 className="mx-auto max-w-3xl text-3xl font-extrabold leading-[1.15] tracking-tight text-white sm:text-5xl md:text-6xl animate-slide-up">
            Find a Place. Find Your People.{' '}
            <span className="bg-gradient-to-r from-secondary via-secondary to-yellow-300 bg-clip-text text-transparent">
              Succeed in School.
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base md:text-lg animate-fade-in">
            Your one-stop platform for off-campus accommodation, roommate matching, past questions and academic materials across Nigerian institutions.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3 animate-fade-in">
            {!isAuthenticated && (
              <Button
                onClick={() => navigate('/auth')}
                size="lg"
                className="btn-shine rounded-full gradient-primary font-semibold shadow-glow hover:scale-105 transition-transform border-0"
              >
                <Sparkles className="h-4 w-4" /> Get Started Free
              </Button>
            )}
            <Button
              onClick={() => go('/listings')}
              size="lg"
              variant={isAuthenticated ? 'default' : 'outline'}
              className={
                isAuthenticated
                  ? 'btn-shine rounded-full gradient-primary font-semibold shadow-glow hover:scale-105 transition-transform border-0'
                  : 'rounded-full border-white/30 bg-white/10 font-semibold text-white backdrop-blur-md hover:bg-white/20 hover:text-white'
              }
            >
              <Building2 className="h-4 w-4" /> Find Accommodation
            </Button>
            <Button
              onClick={() => go('/listings?tab=roommates')}
              size="lg"
              variant="outline"
              className="rounded-full border-white/30 bg-white/10 font-semibold text-white backdrop-blur-md hover:bg-white/20 hover:text-white"
            >
              <Users className="h-4 w-4" /> Find a Roommate
            </Button>
            <Button
              onClick={() => go('/materials')}
              size="lg"
              variant="outline"
              className="rounded-full border-white/30 bg-white/10 font-semibold text-white backdrop-blur-md hover:bg-white/20 hover:text-white"
            >
              <BookOpen className="h-4 w-4" /> Browse Materials
            </Button>
            <Button
              onClick={() => go('/past-questions')}
              size="lg"
              variant="outline"
              className="rounded-full border-white/30 bg-white/10 font-semibold text-white backdrop-blur-md hover:bg-white/20 hover:text-white"
            >
              <FileText className="h-4 w-4" /> Past Questions
            </Button>
          </div>
        </div>
      </section>

      {/* Quick links */}
      <div className="mx-auto max-w-5xl px-4 -mt-8 relative z-10">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {quickLinks.map(({ icon: Icon, label, path, gradient, iconColor }, i) => (
            <button
              key={path}
              onClick={() => go(path)}
              style={{ animationDelay: `${i * 80}ms` }}
              className={`group animate-scale-in flex flex-col items-center gap-3 rounded-2xl glass p-5 shadow-elevated card-hover bg-gradient-to-br ${gradient}`}
            >
              <div className={`rounded-2xl bg-card p-3 shadow-soft transition-transform group-hover:scale-110 group-hover:rotate-3`}>
                <Icon className={`h-6 w-6 ${iconColor}`} />
              </div>
              <span className="text-xs font-semibold text-foreground text-center leading-tight sm:text-sm">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Why CampusLink */}
      <section className="mx-auto max-w-5xl mt-16 px-4">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold text-foreground sm:text-3xl">Why CampusLink</h2>
          <p className="mt-2 text-sm text-muted-foreground">Everything you need for student life, in one trusted place.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {features.map(({ icon: Icon, title, desc }, i) => (
            <div
              key={title}
              style={{ animationDelay: `${i * 100}ms` }}
              className="group animate-fade-in rounded-2xl border border-border bg-card p-6 shadow-soft card-hover"
            >
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl gradient-primary shadow-glow transition-transform group-hover:scale-110">
                <Icon className="h-6 w-6 text-primary-foreground" />
              </div>
              <h3 className="mb-1.5 text-base font-bold text-card-foreground">{title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-5xl mt-16 px-4">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold text-foreground sm:text-3xl">How It Works</h2>
          <p className="mt-2 text-sm text-muted-foreground">Three simple steps to get started</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {howItWorks.map(({ step, icon: Icon, title, description }, i) => (
            <div
              key={step}
              style={{ animationDelay: `${i * 100}ms` }}
              className="relative animate-slide-up rounded-2xl bg-card p-6 border border-border shadow-soft card-hover"
            >
              <div className="absolute -top-3 -right-3 flex h-10 w-10 items-center justify-center rounded-full gradient-primary text-xs font-bold text-primary-foreground shadow-glow">
                {step}
              </div>
              <Icon className="mb-3 h-7 w-7 text-primary" />
              <h3 className="mb-1.5 text-base font-bold text-card-foreground">{title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
            </div>
          ))}
        </div>
      </section>

      {listings.length > 0 && (
        <section className="mx-auto max-w-5xl mt-16 px-4">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-bold text-foreground sm:text-2xl">Featured Listings</h2>
            <button onClick={() => go('/listings')} className="group flex items-center gap-1 text-sm font-semibold text-primary hover:gap-2 transition-all">
              View all <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((listing, i) => (
              <div
                key={listing.id}
                style={{ animationDelay: `${i * 80}ms` }}
                className="animate-fade-in rounded-2xl border border-border bg-card p-5 shadow-soft card-hover cursor-pointer"
                onClick={() => go(`/listings/${listing.id}`)}
              >
                <div className="mb-3 flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold leading-tight text-card-foreground line-clamp-2 flex-1">
                    {listing.title}
                  </h3>
                  <span className="shrink-0 text-base font-extrabold gradient-text">{formatNaira(listing.price)}</span>
                </div>
                <p className="mb-4 text-xs text-muted-foreground">{listing.school} · {listing.location}</p>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-primary group-hover:underline">View details →</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      requireAuth(
                        () => window.open(`https://wa.me/${listing.whatsapp.replace('+', '')}`, '_blank'),
                        '/listings',
                      );
                    }}
                    className="rounded-full bg-success px-3 py-1.5 text-xs font-semibold text-success-foreground shadow-soft hover:scale-105 transition-transform"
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
        <section className="mx-auto max-w-5xl mt-12 px-4">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-bold text-foreground sm:text-2xl">Popular Past Questions</h2>
            <button onClick={() => go('/past-questions')} className="group flex items-center gap-1 text-sm font-semibold text-primary hover:gap-2 transition-all">
              View all <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pqs.map((pq, i) => (
              <div key={pq.id} style={{ animationDelay: `${i * 80}ms` }} className="animate-fade-in rounded-2xl border border-border bg-card p-5 shadow-soft card-hover">
                <div className="mb-3 flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-card-foreground leading-tight flex-1">{pq.course}</h3>
                  <span className="shrink-0 text-base font-extrabold gradient-text">{formatNaira(pq.price)}</span>
                </div>
                <p className="mb-4 text-xs text-muted-foreground">{pq.school} · {pq.year} · {pq.downloads} downloads</p>
                <button
                  onClick={() => go(`/buy/${pq.id}`)}
                  className="btn-shine w-full rounded-xl gradient-primary py-2.5 text-xs font-semibold text-primary-foreground shadow-glow hover:scale-[1.02] transition-transform"
                >
                  Buy Now
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Bottom CTA */}
      <section className="mx-auto max-w-5xl mt-16 px-4">
        <div className="relative overflow-hidden rounded-3xl gradient-primary p-8 text-center shadow-glow sm:p-12">
          <div className="absolute inset-0 bg-gradient-glow opacity-40" />
          <div className="relative">
            <h2 className="text-2xl font-extrabold text-primary-foreground sm:text-3xl">
              Ready to make campus life easier?
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm text-primary-foreground/90 sm:text-base">
              Join thousands of students already using CampusLink to find homes, study smarter, and connect.
            </p>
            <Button
              onClick={() => (isAuthenticated ? go('/listings') : navigate('/auth'))}
              size="lg"
              className="btn-shine mt-6 rounded-full bg-white text-primary font-semibold hover:bg-white/95 hover:scale-105 transition-transform border-0 shadow-elevated"
            >
              {isAuthenticated ? 'Explore Now' : 'Create Free Account'} <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Index;
