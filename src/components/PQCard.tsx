import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { School, Calendar, Download, FileText, Flag } from 'lucide-react';
import { type PastQuestion, formatNaira } from '@/lib/data';
import ReportDialog from '@/components/ReportDialog';

interface PQCardProps {
  pq: PastQuestion;
}

const PQCard = ({ pq }: PQCardProps) => {
  const navigate = useNavigate();
  const [reportOpen, setReportOpen] = useState(false);

  return (
    <>
      <div className="group animate-fade-in rounded-2xl border border-border bg-card p-5 shadow-soft card-hover">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="rounded-lg gradient-primary p-1.5 shadow-glow">
              <FileText className="h-3.5 w-3.5 text-primary-foreground" />
            </div>
            <span className="text-[10px] font-semibold text-muted-foreground">{pq.year}</span>
          </div>
          <button
            onClick={() => setReportOpen(true)}
            className="rounded-full p-1.5 text-muted-foreground transition-colors hover:text-destructive hover:bg-destructive/10"
            title="Report past question"
            aria-label="Report"
          >
            <Flag className="h-3.5 w-3.5" />
          </button>
        </div>

        <h3 className="mb-3 text-sm font-semibold text-card-foreground leading-tight group-hover:text-primary transition-colors">{pq.course}</h3>

        <div className="mb-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <School className="h-3.5 w-3.5 text-primary/70" />
            <span>{pq.school}</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Download className="h-3.5 w-3.5 text-primary/70" />
            <span>{pq.downloads} downloads</span>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-border/60 pt-3">
          <span className="text-lg font-extrabold gradient-text">{formatNaira(pq.price)}</span>
          <button
            onClick={() => navigate(`/buy/${pq.id}`)}
            className="btn-shine rounded-full gradient-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-glow transition-transform hover:scale-105 active:scale-95"
          >
            Buy Now
          </button>
        </div>

        <p className="mt-2 text-[10px] text-muted-foreground/80">Uploaded by {pq.uploaderName}</p>
      </div>

      <ReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        target={{
          type: 'past-question',
          targetId: pq.id,
          targetName: pq.course,
          reportedUser: {
            name: pq.uploaderName,
            email: 'unknown@campuslink.ng',
            phone: '—',
            school: pq.school,
          },
          relatedContent: {
            course: pq.course,
            fileName: `${pq.course}_${pq.year}.pdf`,
            price: formatNaira(pq.price),
          },
        }}
      />
    </>
  );
};

export default PQCard;
