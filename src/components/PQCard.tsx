import { School, Calendar, Download, FileText } from 'lucide-react';
import { type PastQuestion, formatNaira } from '@/lib/mock-data';

interface PQCardProps {
  pq: PastQuestion;
}

const PQCard = ({ pq }: PQCardProps) => {
  return (
    <div className="animate-fade-in rounded-lg border border-border bg-card p-4 shadow-sm">
      <div className="mb-1 flex items-center gap-2">
        <FileText className="h-4 w-4 text-primary" />
        <span className="text-[10px] font-medium text-muted-foreground">{pq.year}</span>
      </div>

      <h3 className="mb-2 text-sm font-semibold text-card-foreground leading-tight">{pq.course}</h3>

      <div className="mb-3 space-y-1">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <School className="h-3.5 w-3.5" />
          <span>{pq.school}</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Download className="h-3.5 w-3.5" />
          <span>{pq.downloads} downloads</span>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-base font-bold text-primary">{formatNaira(pq.price)}</span>
        <button className="rounded-lg bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-transform active:scale-95">
          Buy Now
        </button>
      </div>

      <p className="mt-2 text-[10px] text-muted-foreground">Uploaded by {pq.uploaderName}</p>
    </div>
  );
};

export default PQCard;
