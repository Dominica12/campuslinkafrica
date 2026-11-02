import { Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { RichTextEditor } from '@/components/RichTextEditor';
import type { OptionKey } from '@/lib/questionCollections';

/** Every option is editable; only the selected option shows formatting controls. */
export function AnswerOptionEditor({ option, value, active, onActivate, onFocus, onChange, imageFolder }: {
  option: OptionKey; value: string; active: boolean; onActivate: () => void;
  onFocus: () => void; onChange: (value: string) => void; imageFolder: string;
}) {
  return (
    <div className="flex min-w-0 flex-1 items-end gap-2">
      <div className="min-w-0 flex-1">
        <RichTextEditor id={`opt-${option}`} ariaLabel={`Option ${option}`} value={value}
          onChange={onChange} imageFolder={imageFolder} minHeight={48}
          compactOption showToolbar={active} onFocus={onFocus} />
      </div>
          <Button type="button" size="icon" variant={active ? 'secondary' : 'ghost'} className="mb-2 h-8 w-8 shrink-0"
            aria-label={`Format option ${option}`} title={`Format option ${option}`} aria-expanded={active}
            onMouseDown={(e) => e.preventDefault()} onClick={onActivate}>
            <Pencil className="h-4 w-4" />
          </Button>
    </div>
  );
}