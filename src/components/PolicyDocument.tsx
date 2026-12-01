import { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { policies } from '@/content/policies';

// Render the supplied Markdown as text, never as executable HTML.
function inlineText(text: string) {
  const normalized = text.replace(/\\@/g, '@').replace(/\\:/g, ':');
  return normalized.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\(mailto:[^)]+\))/g).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index} className="font-semibold">{part.slice(2, -2)}</strong>;
    }
    const link = part.match(/^\[([^\]]+)\]\((mailto:[^)]+)\)$/);
    if (link) {
      return <a key={index} href={link[2]} className="font-medium text-primary underline">{link[1]}</a>;
    }
    return part;
  });
}

export default function PolicyDocument({ policy }: { policy: typeof policies[number] }) {
  const navigate = useNavigate();
  useEffect(() => { window.scrollTo(0, 0); }, [policy.id]);

  return (
    <main className="mx-auto max-w-3xl px-4 pb-24 pt-6 sm:px-6">
      <Button variant="ghost" onClick={() => navigate('/about')} className="mb-5 gap-2">
        <ArrowLeft className="h-4 w-4" /> Back to About CampusLink
      </Button>
      <h1 className="mb-6 text-2xl font-bold text-foreground">{policy.title}</h1>
      {policy.content ? (
        <article aria-label={policy.title} className="space-y-5 break-words text-base leading-relaxed text-foreground">
          {policy.content.trim().split(/\r?\n\s*\r?\n/).map((block, index) => {
            const lines = block.split(/\r?\n/);
            if (lines.every(line => line.startsWith('# '))) {
              // The complete original document titles remain visible below the screen title.
              return <div key={index} className="space-y-1 font-bold">{lines.map((line, i) => <p key={i}>{inlineText(line.slice(2))}</p>)}</div>;
            }
            if (block.startsWith('## ')) return <h2 key={index} className="pt-4 text-lg font-bold">{inlineText(block.slice(3))}</h2>;
            if (lines.every(line => line.startsWith('- '))) return (
              <ul key={index} className="list-disc space-y-2 pl-6">{lines.map((line, i) => <li key={i}>{inlineText(line.slice(2))}</li>)}</ul>
            );
            if (lines.every(line => /^\d+\. /.test(line))) return (
              <ol key={index} className="list-decimal space-y-2 pl-6">{lines.map((line, i) => <li key={i}>{inlineText(line.replace(/^\d+\. /, ''))}</li>)}</ol>
            );
            return <p key={index}>{lines.map((line, i) => <span key={i}>{i > 0 && <br />}{inlineText(line)}</span>)}</p>;
          })}
        </article>
      ) : (
        <p className="text-base leading-relaxed text-muted-foreground">This document is awaiting approved content.</p>
      )}
    </main>
  );
}