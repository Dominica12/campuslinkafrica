import { useNavigate } from 'react-router-dom';
import { Building2, Users, FileText, ArrowRight, Search, Upload, Download, CheckCircle, Star, Info as InfoIcon } from 'lucide-react';
import { mockListings, mockPastQuestions } from '@/lib/mock-data';
import ListingCard from '@/components/ListingCard';
import PQCard from '@/components/PQCard';
import { Button } from '@/components/ui/button';
import heroCampus from '@/assets/hero-campus.jpg';

const Index = () => {
  const navigate = useNavigate();

  const quickLinks = [
    { icon: Building2, label: 'Find Accommodation', path: '/listings', color: 'bg-primary/10 text-primary' },
    { icon: Users, label: 'Find Roommates', path: '/listings?tab=roommates', color: 'bg-accent/10 text-accent' },
    { icon: FileText, label: 'Past Questions', path: '/past-questions', color: 'bg-success/10 text-success' },
  ];

  const howItWorks = [
    { step: '01', icon: Search, title: 'Browse', description: 'Search listings, roommates, or past questions from your school.' },
    { step: '02', icon: CheckCircle, title: 'Connect', description: 'Reach out directly via WhatsApp — no middlemen, no delays.' },
    { step: '03', icon: Star, title: 'Thrive', description: 'Settle in, study smarter, and help others by uploading resources.' },
  ];

  const features = [
    { icon: Building2, title: 'Find Accommodation', desc: 'Browse verified off-campus apartments near your university.', path: '/listings' },
    { icon: Users, title: 'Get a Roommate', desc: 'Match with compatible roommates who share your budget and lifestyle.', path: '/listings?tab=roommates' },
    { icon: Upload, title: 'Sell Past Questions', desc: 'Upload past questions and earn money every time someone downloads.', path: '/past-questions' },
    { icon: Download, title: 'Buy Past Questions', desc: 'Access verified past questions to prepare better for your exams.', path: '/past-questions' },
  ];

  return (
    <div className="min-h-screen pb-20">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img src={heroCampus} alt="Nigerian university students on campus" width={1920} height={1080} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-foreground/70 via-foreground/60 to-foreground/80" />
        </div>
        <div className="relative px-5 pb-12 pt-14 text-center">
          <span className="mb-3 inline-block rounded-full bg-primary/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-primary-foreground backdrop-blur-sm">
            🎓 Built for Nigerian Students
          </span>
          <h1 className="mx-auto max-w-md text-2xl font-extrabold leading-tight text-primary-foreground sm:text-3xl">
            Find a Place. Find Your People. <span className="text-accent">Succeed in School.</span>
          </h1>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-primary-foreground/80">
            Your one-stop platform for off-campus accommodation, roommate matching, and past question resources across Nigerian universities.
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <Button onClick={() => navigate('/listings')} size="lg" className="rounded-full font-semibold shadow-lg">
              <Search className="h-4 w-4" /> Explore Listings
            </Button>
            <Button onClick={() => navigate('/about')} variant="outline" size="lg" className="rounded-full border-primary-foreground/30 font-semibold text-primary-foreground backdrop-blur-sm hover:bg-primary-foreground/10 hover:text-primary-foreground">
              <InfoIcon className="h-4 w-4" /> About Us
            </Button>
          </div>
        </div>
      </section>

      {/* Quick Links */}
      <div className="px-4 -mt-5 relative z-10">
        <div className="grid grid-cols-3 gap-3">
          {quickLinks.map(({ icon: Icon, label, path, color }) => (
            <button
              key={path}
              onClick={() => navigate(path)}
              className="flex flex-col items-center gap-2 rounded-xl bg-card p-4 shadow-md border border-border transition-transform active:scale-95"
            >
              <div className={`rounded-full p-2.5 ${color}`}>
                <Icon className="h-5 w-5" />
              </div>
              <span className="text-[11px] font-medium text-card-foreground text-center leading-tight">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* How It Works */}
      <section className="mt-10 px-4">
        <div className="mb-5 text-center">
          <h2 className="text-lg font-bold text-foreground">How It Works</h2>
          <p className="mt-1 text-xs text-muted-foreground">Three simple steps to get started</p>
        </div>
        <div className="space-y-4">
          {howItWorks.map(({ step, icon: Icon, title, description }) => (
            <div key={step} className="flex items-start gap-4 rounded-xl bg-card p-4 border border-border shadow-sm animate-fade-in">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">
                {step}
              </div>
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

      {/* What You Can Do */}
      <section className="mt-10 px-4">
        <div className="mb-5 text-center">
          <h2 className="text-lg font-bold text-foreground">What You Can Do on CampusLink</h2>
          <p className="mt-1 text-xs text-muted-foreground">Everything you need in one place</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {features.map(({ icon: Icon, title, desc, path }) => (
            <button
              key={title}
              onClick={() => navigate(path)}
              className="flex flex-col items-start gap-2 rounded-xl bg-card p-4 border border-border shadow-sm text-left transition-all active:scale-[0.97] hover:shadow-md"
            >
              <div className="rounded-lg bg-primary/10 p-2">
                <Icon className="h-5 w-5 text-primary" />
              </div>
              <h3 className="text-[13px] font-semibold text-card-foreground leading-tight">{title}</h3>
              <p className="text-[11px] leading-snug text-muted-foreground">{desc}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Featured Listings */}
      <section className="mt-10 px-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold text-foreground">Featured Listings</h2>
          <button onClick={() => navigate('/listings')} className="flex items-center gap-0.5 text-xs font-medium text-primary">
            View all <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="space-y-3">
          {mockListings.slice(0, 2).map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      </section>

      {/* Popular Past Questions */}
      <section className="mt-8 px-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold text-foreground">Popular Past Questions</h2>
          <button onClick={() => navigate('/past-questions')} className="flex items-center gap-0.5 text-xs font-medium text-primary">
            View all <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="space-y-3">
          {mockPastQuestions.slice(0, 2).map((pq) => (
            <PQCard key={pq.id} pq={pq} />
          ))}
        </div>
      </section>
    </div>
  );
};

export default Index;
