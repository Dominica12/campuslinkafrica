import { Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { RichTextEditor } from '@/components/RichTextEditor';
import { RichTextView } from '@/components/RichTextView';
import type { OptionKey } from '@/lib/questionCollections';

/** One shared option editor; only the selected option mounts the full editor. */
export function AnswerOptionEditor({ option, value, active, onActivate, onChange, imageFolder }: {
  option: OptionKey; value: string; active: boolean; onActivate: () => void;
  onChange: (value: string) => void; imageFolder: string;
}) {
  return (
    <div className="min-w-0 flex-1">
      {active ? (
        <RichTextEditor id={`opt-${option}`} ariaLabel={`Option ${option}`} value={value}
          onChange={onChange} imageFolder={imageFolder} minHeight={48} />
      ) : (
        <div className="flex min-w-0 items-center gap-2 rounded-md border border-input bg-background px-3 py-1">
          <RichTextView value={value || `Option ${option}${option > 'B' ? ' (optional)' : ''}`}
            className="min-w-0 flex-1 overflow-x-auto break-words text-sm" />
          <Button type="button" size="icon" variant="ghost" className="h-8 w-8 shrink-0"
            aria-label={`Edit option ${option}`} title={`Edit option ${option}`} onClick={onActivate}>
            <Pencil className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}