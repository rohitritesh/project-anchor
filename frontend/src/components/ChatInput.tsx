import { useState, useRef, type KeyboardEvent } from 'react';
import { useTheme } from '../theme';
interface Props {
  onSubmit: (message: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

export default function ChatInput({ onSubmit, disabled, placeholder }: Props) {
  const [value, setValue] = useState('');
  const ref = useRef<HTMLTextAreaElement>(null);

  const submit = () => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSubmit(trimmed);
    setValue('');
    if (ref.current) ref.current.style.height = 'auto';
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); }
  };

  const handleInput = () => {
    if (ref.current) {
      ref.current.style.height = 'auto';
      ref.current.style.height = `${Math.min(ref.current.scrollHeight, 140)}px`;
    }
  };

  const active = !!value.trim() && !disabled;
  const { theme } = useTheme();
  const btnBg = active
    ? (theme === 'high-contrast' ? 'linear-gradient(135deg, #ffffff, #cccccc)' : 'linear-gradient(135deg, var(--color-coral), var(--color-ember))')
    : 'var(--color-elevated)';
  const arrowColor = active
    ? (theme === 'high-contrast' ? '#000000' : '#ffffff')
    : 'var(--color-muted)';

  return (
    <div className="flex items-end gap-3 px-4 py-3 rounded-2xl"
         style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
      <textarea
        ref={ref}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        onInput={handleInput}
        placeholder={placeholder ?? "Ask about Sudan conflict data…"}
        rows={1}
        disabled={disabled}
        className="flex-1 resize-none bg-transparent font-sans text-sm placeholder:opacity-50 outline-none leading-relaxed disabled:opacity-50"
        style={{ maxHeight: 140, color: 'var(--color-text)' }}
      />
      <button
        onClick={submit}
        disabled={!active}
        className="shrink-0 w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-150 disabled:opacity-30 send-btn"
        aria-label="Submit"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M14 8L2 2l2 6-2 6 12-6z" className="send-arrow" />
        </svg>
      </button>
    </div>
  );
}
