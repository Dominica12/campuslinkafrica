import { useEffect, useState } from 'react';
import { Star, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { mapReview, type Review } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { toUserMessage } from '@/lib/errors';

interface Props {
  itemType: Review['itemType'];
  itemId: string;
}

const RatingStars = ({ value, onChange, size = 4 }: { value: number; onChange?: (n: number) => void; size?: number }) => (
  <div className="flex gap-0.5">
    {[1, 2, 3, 4, 5].map((n) => (
      <button
        key={n}
        type="button"
        onClick={() => onChange?.(n)}
        disabled={!onChange}
        className={onChange ? 'cursor-pointer' : 'cursor-default'}
        aria-label={`${n} star${n > 1 ? 's' : ''}`}
      >
        <Star
          className={`h-${size} w-${size} ${n <= value ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground'}`}
        />
      </button>
    ))}
  </div>
);

export default function ReviewsSection({ itemType, itemId }: Props) {
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('public_reviews')
      .select('*')
      .eq('item_type', itemType)
      .eq('item_id', itemId)
      .eq('status', 'approved')
      .order('created_at', { ascending: false });
    setReviews((data ?? []).map(mapReview));
    setLoading(false);
  };
  useEffect(() => { load(); }, [itemType, itemId]);

  const avg = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) : 0;

  const submit = async () => {
    if (!user) return;
    if (rating < 1) { toast({ title: 'Select a rating', variant: 'destructive' }); return; }
    setSubmitting(true);
    const { error } = await supabase.from('reviews').insert({
      user_id: user.id,
      user_name: user.name,
      item_type: itemType,
      item_id: itemId,
      rating,
      comment: comment.trim().slice(0, 500),
    });
    setSubmitting(false);
    if (error) { toast({ title: 'Could not submit', description: toUserMessage(error), variant: 'destructive' }); return; }
    setRating(0); setComment('');
    toast({ title: 'Review submitted', description: 'It will appear once an admin approves it.' });
  };

  return (
    <div className="mt-6 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">Student Reviews</h3>
        {reviews.length > 0 && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <RatingStars value={Math.round(avg)} />
            <span className="font-medium">{avg.toFixed(1)}</span>
            <span>({reviews.length})</span>
          </div>
        )}
      </div>

      {isAuthenticated && (
        <div className="rounded-xl border border-border bg-card p-3 space-y-2">
          <p className="text-xs font-medium text-foreground">Your rating</p>
          <RatingStars value={rating} onChange={setRating} size={5} />
          <Textarea
            placeholder="Share your experience (optional)"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={500}
            rows={2}
          />
          <div className="flex items-center justify-between">
            <p className="text-[10px] text-muted-foreground">Reviews are moderated before appearing publicly.</p>
            <Button size="sm" onClick={submit} disabled={submitting || rating === 0}>
              {submitting ? 'Sending…' : 'Post review'}
            </Button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {loading ? (
          <div className="flex justify-center py-4"><Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /></div>
        ) : reviews.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border py-4 text-center text-xs text-muted-foreground">No reviews yet — be the first!</p>
        ) : (
          reviews.map((r) => (
            <div key={r.id} className="rounded-xl border border-border bg-card p-3">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">{r.userName}</span>
                <RatingStars value={r.rating} />
              </div>
              {r.comment && <p className="text-xs text-muted-foreground">{r.comment}</p>}
              <p className="mt-1 text-[10px] text-muted-foreground">{new Date(r.createdAt).toLocaleDateString()}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
