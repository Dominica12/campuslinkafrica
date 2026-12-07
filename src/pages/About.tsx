import { useNavigate, useSearchParams } from 'react-router-dom';
import { Building2, Users, FileText, Upload, Shield, MessageCircle, ArrowLeft, ArrowRight, ChevronRight, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import aboutHero from '@/assets/about-hero.jpg';
import { policies } from '@/content/policies';
import PolicyDocument from '@/components/PolicyDocument';
import Seo from '@/components/Seo';

const About = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const selectedPolicy = policies.find(policy => policy.id === searchParams.get('policy'));

  if (selectedPolicy) return <><Seo title={selectedPolicy.title} description={selectedPolicy.description} path={`/about?policy=${selectedPolicy.id}`} /><PolicyDocument policy={selectedPolicy} /></>;

  const features = [
    { icon: Building2, title: 'Find Accommodation', desc: 'Browse verified off-campus apartments near your university.' },
    { icon: Users, title: 'Connect with Roommates', desc: 'Match with compatible roommates who share your budget and lifestyle.' },
    { icon: FileText, title: 'Buy Verified Past Questions', desc: 'Access past questions uploaded by fellow students to prepare for exams.' },
    { icon: Upload, title: 'Earn by Uploading Materials', desc: 'Upload past questions and earn money every time someone downloads.' },
  ];

  const trustPoints = [
    { icon: MessageCircle, title: 'WhatsApp Communication', desc: 'Connect with landlords and roommates directly via WhatsApp — no middlemen.' },
    { icon: Shield, title: 'No In-App Accommodation Payments', desc: 'We never collect rent or accommodation fees. You deal directly with property owners.' },
    { icon: FileText, title: 'Secure Past Question Purchases', desc: 'Past question payments are handled securely through our platform.' },
    { icon: Shield, title: 'Verify Before You Pay', desc: 'Always verify listings and transactions before making any payments outside the platform.' },
  ];

  return (
    <div className="min-h-screen pb-20">
      <Seo title="About CampusLink" description="Learn how CampusLink helps Nigerian students find accommodation, compatible roommates, academic resources and exam-preparation products." path="/about" />
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img src={aboutHero} alt="Nigerian university students on campus" width={1920} height={1080} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-image-overlay/70 via-image-overlay/60 to-image-overlay/80" />
        </div>
        <div className="relative px-5 pb-12 pt-14">
          <button onClick={() => navigate(-1)} className="mb-6 flex items-center gap-1.5 text-sm text-image-foreground hover:text-image-foreground/90">
            <ArrowLeft className="h-4 w-4" /> Back
          </button>
          <h1 className="text-2xl font-extrabold leading-tight text-image-foreground sm:text-3xl">
            About CampusLink
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-image-foreground">
            Helping students find accommodation, connect with roommates, and access academic resources with ease.
          </p>
        </div>
      </section>

      {/* What We Do */}
      <section className="mt-8 px-4">
        <h2 className="text-lg font-bold text-foreground">What We Do</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          CampusLink is a student-focused platform designed to solve the biggest challenges Nigerian university students face — finding safe, affordable off-campus housing, connecting with compatible roommates, and accessing quality academic materials like past questions. We bridge the gap between students and the resources they need to thrive in school.
        </p>
      </section>

      {/* Our Mission */}
      <section className="mt-8 px-4">
        <div className="rounded-xl border border-border bg-primary/5 p-5">
          <h2 className="text-lg font-bold text-foreground">Our Mission</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground italic">
            "To make university transition easier, safer, and more affordable for students."
          </p>
        </div>
      </section>

      {/* What You Can Do */}
      <section className="mt-8 px-4">
        <h2 className="text-lg font-bold text-foreground text-center">What You Can Do on CampusLink</h2>
        <p className="mt-1 text-xs text-muted-foreground text-center">Everything you need in one place</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {features.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="flex flex-col items-start gap-2 rounded-xl bg-card p-4 border border-border shadow-sm"
            >
              <div className="rounded-lg bg-primary/10 p-2">
                <Icon className="h-5 w-5 text-primary" />
              </div>
              <h3 className="text-[13px] font-semibold text-card-foreground leading-tight">{title}</h3>
              <p className="text-[11px] leading-snug text-muted-foreground">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Trust & Safety */}
      <section className="mt-8 px-4">
        <h2 className="text-lg font-bold text-foreground text-center">Trust & Safety</h2>
        <p className="mt-1 text-xs text-muted-foreground text-center">Your safety is our priority</p>
        <div className="mt-4 space-y-3">
          {trustPoints.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex items-start gap-3 rounded-xl bg-card p-4 border border-border shadow-sm">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
                <Icon className="h-4 w-4 text-primary" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-card-foreground">{title}</h3>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mt-10 px-4 text-center">
        <div className="rounded-xl bg-primary/5 border border-primary/20 p-6">
          <h2 className="text-lg font-bold text-foreground">Ready to Get Started?</h2>
          <p className="mt-1 text-xs text-muted-foreground">Join thousands of students already using CampusLink</p>
          <Button onClick={() => navigate('/listings')} size="lg" className="mt-4 rounded-full bg-secondary font-semibold text-secondary-foreground shadow-lg hover:bg-secondary/90">
            Get Started <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </section>
      <section className="mt-8 px-4" aria-labelledby="policy-heading">
        <h2 id="policy-heading" className="text-lg font-bold text-foreground">Policies</h2>
        <div className="mt-4 space-y-3">
          {policies.map((policy, index) => {
            const Icon = [FileText, Shield, RotateCcw][index];
            return (
              <Button key={policy.id} variant="outline" onClick={() => navigate(`/about?policy=${policy.id}`)} className="h-auto w-full justify-start gap-3 whitespace-normal rounded-lg p-4 text-left">
                <span className="shrink-0 rounded-lg bg-primary/10 p-2 text-primary"><Icon className="h-5 w-5" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{policy.title}</span>
                  <span className="mt-1 block text-xs font-normal leading-relaxed text-muted-foreground">{policy.description}</span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </Button>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export default About;
