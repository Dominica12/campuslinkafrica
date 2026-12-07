import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, CircleHelp, Mail, Search, ThumbsDown, ThumbsUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { useAuth } from '@/contexts/AuthContext';
import { searchFaq, SUPPORT_EMAIL } from '@/content/faq';
import Seo from '@/components/Seo';

export default function Faq() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const [query, setQuery] = useState('');
  const [feedback, setFeedback] = useState<Record<string, 'yes' | 'no'>>({});
  const categories = useMemo(() => searchFaq(query), [query]);
  const close = () => {
    if (location.state?.faqReturnTo) navigate(-1);
    else navigate('/');
  };
  const support = <Button asChild variant="outline" size="sm"><a href={`mailto:${SUPPORT_EMAIL}`}><Mail className="h-4 w-4" />Contact support</a></Button>;
  return (
    <main className="mx-auto max-w-3xl px-4 py-6 pb-24 text-foreground">
      <Seo title="CampusLink Help & Frequently Asked Questions" description="Find answers about CampusLink accommodation, roommates, uploads, purchases, payments, exam preparation and account support." path="/faq" />
      <Button variant="ghost" size="sm" onClick={close} className="mb-5"><ArrowLeft className="h-4 w-4" />Back</Button>
      <div className="mb-6">
        <CircleHelp className="mb-3 h-8 w-8 text-primary" aria-hidden="true" />
        <h1 className="text-2xl font-bold">How can we help you?</h1>
        <p className="mt-2 text-sm text-muted-foreground">Find answers to common questions about using CampusLink.</p>
      </div>
      <div className="relative mb-6">
        <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input aria-label="Search FAQ" placeholder="Search questions…" value={query} onChange={event => setQuery(event.target.value)} className="pl-9" type="search" />
      </div>
      <div aria-live="polite" className="mb-4 text-sm text-muted-foreground">{query.trim() ? `${categories.reduce((count, category) => count + category.questions.length, 0)} matching questions` : 'Browse by category'}</div>
      {!categories.length && <p className="border-y border-border py-6 text-sm text-muted-foreground">No matching questions. Try a different keyword or contact support below.</p>}
      {categories.map(category => (
        <section key={category.id} aria-labelledby={`category-${category.id}`} className="mb-8">
          <h2 id={`category-${category.id}`} className="mb-2 text-lg font-semibold">{category.title}</h2>
          <Accordion type="single" collapsible>
            {category.questions.map(item => (
              <AccordionItem key={item.id} value={item.id}>
                <AccordionTrigger className="gap-3 text-left text-sm hover:no-underline">{item.question}</AccordionTrigger>
                <AccordionContent>
                  <p className="text-sm leading-relaxed text-foreground">{item.answer}</p>
                  {item.steps && <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed">{item.steps.map(step => <li key={step}>{step}</li>)}</ol>}
                  {item.id === 'refund' && <Button asChild variant="link" className="mt-2 h-auto px-0"><Link to="/about?policy=refund">Read Refund &amp; Cancellation Policy</Link></Button>}
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
                    <span className="mr-1 text-xs text-muted-foreground">Was this helpful?</span>
                    <Button size="sm" variant={feedback[item.id] === 'yes' ? 'default' : 'outline'} aria-pressed={feedback[item.id] === 'yes'} onClick={() => setFeedback(current => ({ ...current, [item.id]: 'yes' }))}><ThumbsUp className="h-3.5 w-3.5" />Yes</Button>
                    <Button size="sm" variant={feedback[item.id] === 'no' ? 'default' : 'outline'} aria-pressed={feedback[item.id] === 'no'} onClick={() => setFeedback(current => ({ ...current, [item.id]: 'no' }))}><ThumbsDown className="h-3.5 w-3.5" />No</Button>
                  </div>
                  {feedback[item.id] === 'yes' && <p role="status" className="mt-3 text-xs text-muted-foreground">Thank you for your feedback.</p>}
                  {feedback[item.id] === 'no' && <div className="mt-3 flex flex-wrap items-center gap-3"><p className="text-xs text-muted-foreground">Need more help?</p>{support}</div>}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      ))}
      <section className="border-t border-border pt-6">
        <h2 className="text-lg font-semibold">Still need help? Contact our support team.</h2>
        <a className="mt-3 block break-all text-sm text-primary underline underline-offset-4" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
        {isAuthenticated && <Button asChild variant="outline" className="mt-4"><Link to="/support"><Mail className="h-4 w-4" />Open Contact Support</Link></Button>}
      </section>
    </main>
  );
}
