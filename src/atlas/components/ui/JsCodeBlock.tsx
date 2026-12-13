import { Check, Copy, Play, RotateCcw } from 'lucide-react';
import { useState } from 'react';

interface JsCodeBlockProps {
  readonly code: string;
  readonly defaultCode: string;
  readonly onChange: (next: string) => void;
  readonly onRun: () => void;
  readonly isRunning: boolean;
  readonly caption?: string | undefined;
}

export function JsCodeBlock({
  code,
  defaultCode,
  onChange,
  onRun,
  isRunning,
  caption,
}: JsCodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard API may be blocked in restricted iframes
    }
  };

  const isModified = code !== defaultCode;

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3.5 py-2 dark:border-slate-800 dark:bg-slate-900/80">
        <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
          {caption ?? 'Mã ví dụ tối thiểu (MWE) — chỉnh sửa trực tiếp và chạy thử'}
        </div>

        <div className="flex items-center gap-1.5">
          {isModified && (
            <button
              type="button"
              onClick={() => onChange(defaultCode)}
              className="inline-flex h-7 items-center gap-1 rounded px-2 text-xs font-medium text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Khôi phục</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex h-7 items-center gap-1 rounded px-2 text-xs font-medium text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
            <span>{copied ? 'Đã sao chép' : 'Sao chép'}</span>
          </button>

          <button
            type="button"
            onClick={onRun}
            disabled={isRunning}
            className="inline-flex h-7 items-center gap-1.5 rounded bg-sky-700 px-2.5 text-xs font-semibold text-white transition-colors hover:bg-sky-800 disabled:opacity-60 dark:bg-sky-600 dark:hover:bg-sky-500 whitespace-nowrap"
          >
            <Play className="h-3 w-3 fill-current" />
            <span>{isRunning ? 'Đang chạy...' : 'Chạy mã'}</span>
          </button>
        </div>
      </div>

      <label htmlFor="jsatlas-code-editor" className="sr-only">
        Trình chỉnh sửa mã MWE
      </label>
      <textarea
        id="jsatlas-code-editor"
        value={code}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
        rows={Math.min(18, Math.max(8, code.split('\n').length + 1))}
        className="block w-full resize-y bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100 focus:outline-none"
      />
    </div>
  );
}
