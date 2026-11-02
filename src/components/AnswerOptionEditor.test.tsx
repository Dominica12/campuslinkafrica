import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AnswerOptionEditor } from './AnswerOptionEditor';
import { OPTION_KEYS } from '@/lib/questionCollections';

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
afterEach(cleanup);

describe('direct answer-option input', () => {
  it.each(OPTION_KEYS)('accepts ordinary paste into %s without opening formatting', (option) => {
    const onChange = vi.fn();
    render(<AnswerOptionEditor option={option} value="" active={false} onActivate={vi.fn()}
      onFocus={vi.fn()} onChange={onChange} imageFolder="test" />);
    fireEvent.paste(screen.getByRole('textbox', { name: `Option ${option}` }), {
      clipboardData: { getData: (type: string) => type === 'text/plain' ? `Answer ${option}` : '<b>Answer</b>' },
    });
    expect(onChange).toHaveBeenLastCalledWith(`<p>Answer ${option}</p>`);
  });

  it('pasting into another option does not carry over existing bold formatting', () => {
    const a = vi.fn(); const b = vi.fn();
    render(<>
      <AnswerOptionEditor option="A" value="<p><strong>Bold A</strong></p>" active={false}
        onActivate={vi.fn()} onFocus={vi.fn()} onChange={a} imageFolder="test" />
      <AnswerOptionEditor option="B" value="" active={false}
        onActivate={vi.fn()} onFocus={vi.fn()} onChange={b} imageFolder="test" />
    </>);
    fireEvent.paste(screen.getByRole('textbox', { name: 'Option B' }), {
      clipboardData: { getData: () => 'Normal B' },
    });
    expect(b).toHaveBeenLastCalledWith('<p>Normal B</p>');
    expect(a).not.toHaveBeenCalled();
  });
});