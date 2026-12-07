import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { School, Calendar, Download, FileText, Flag } from 'lucide-react';
import { type PastQuestion, formatNaira } from '@/lib/data';
import ReportDialog from '@/components/ReportDialog';
import { useRequireAuth } from '@/hooks/useRequireAuth';

interface PQCardProps {
  pq: PastQuestion;
}

const PQCard = ({ pq }: PQCardProps) => {
  const navigate = useNavigate();
  const requireAuth = useRequireAuth();
  const [reportOpen, setReportOpen] = useState(false);

  return (
    <>
      <div className="animate-fade-in rounded-lg border border-border bg-card p-4 shadow-sm">
        <div className="mb-1 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" />
            <span className="text-[10px] font-medium text-muted-foreground">{pq.year}</span>
          </div>
          <button
            onClick={() => requireAuth(() => setReportOpen(true), `/past-questions/${pq.id}`, 'Log in or create an account to report this past question.')}
            className="rounded-full p-1 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
            title="Report past question"
            aria-label="Report"
          >
            <Flag className="h-3.5 w-3.5" />
          </button>
        </div>

        <button onClick={() => navigate(`/past-questions/${pq.id}`)} className="mb-2 text-left text-sm font-semibold leading-tight text-card-foreground hover:text-primary">{pq.course}</button>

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
          <button
            onClick={() => requireAuth(() => navigate(`/buy/${pq.id}`), `/buy/${pq.id}`, 'Log in or create a free account to buy this past question. Your downloaded file remains protected after purchase.')}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-transform active:scale-95"
          >
            Buy Now
          </button>
        </div>

        <p className="mt-2 text-[10px] text-muted-foreground">Uploaded by {pq.uploaderName}</p>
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
