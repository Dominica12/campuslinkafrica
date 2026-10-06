import { useState } from 'react';
import { toUserMessage } from '@/lib/errors';
import { Flag } from 'lucide-react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

const REASONS = ['Scam', 'Fake listing', 'Inappropriate content', 'Wrong price', 'Already taken', 'Misleading photos', 'Harassment', 'Spam', 'Other'] as const;
type ReportReason = typeof REASONS[number];

export type ReportTargetType = 'listing' | 'roommate' | 'past-question' | 'user' | 'comment';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: {
    type: ReportTargetType;
    targetId: string;
    targetName: string;
    reportedUser: { name: string; email: string; phone: string; school: string };
    relatedContent?: {
      images?: string[];
      price?: string;
      location?: string;
      contentDescription?: string;
      fileName?: string;
      course?: string;
    };
  };
}

export default function ReportDialog({ open, onOpenChange, target }: Props) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [reason, setReason] = useState<ReportReason>('Scam');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const reset = () => {
    setReason('Scam');
    setDescription('');
    setSubmitting(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (description.trim().length < 10) {
      toast({ title: 'Please describe the issue (at least 10 characters)', variant: 'destructive' });
      return;
    }
    if (!user) {
      toast({ title: 'You must be logged in to report', variant: 'destructive' });
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.from('reports').insert({
      reporter_id: user.id,
      type: target.type,
      target_id: target.targetId,
      target_name: target.targetName,
      reason,
      description: description.trim(),
      reported_user: target.reportedUser,
      related_content: target.relatedContent ?? null,
      reporter_name: user.name,
      reporter_email: user.email,
      reporter_phone: user.phone || '—',
    });
    setSubmitting(false);
    if (error) {
      toast({ title: 'Could not submit report', description: toUserMessage(error), variant: 'destructive' });
      return;
    }
    toast({
      title: 'Report submitted successfully',
      description: 'Our admins will review your report shortly. Thank you for keeping CampusLink safe.',
    });
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) reset(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <Flag className="h-4 w-4" /> Report this {target.type === 'past-question' ? 'past question' : target.type}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Reporting: <span className="font-medium text-foreground">{target.targetName}</span>
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label className="text-xs">Reason</Label>
            <div className="grid grid-cols-2 gap-2">
              {REASONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setReason(r)}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                    reason === r
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border bg-card text-muted-foreground hover:border-primary/40'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label className="text-xs">Describe your complaint</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide as much detail as possible (what happened, when, etc.)"
              rows={4}
              className="text-sm"
              required
            />
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" variant="destructive" disabled={submitting}>
              <Flag className="mr-1 h-3.5 w-3.5" /> {submitting ? 'Submitting…' : 'Submit Report'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
