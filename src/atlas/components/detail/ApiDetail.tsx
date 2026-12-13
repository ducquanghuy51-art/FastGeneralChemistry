import { ArrowLeft } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { runCodeInSandbox } from '../../runtime/workerRunner';
import type { JsApiItem, LiveRunOutput } from '../../types/atlas';
import { JsCodeBlock } from '../ui/JsCodeBlock';
import { JsLiveRunner } from '../ui/JsLiveRunner';

interface ApiDetailProps {
  readonly api: JsApiItem;
  readonly onSelectApi: (id: string | null) => void;
}

export function ApiDetail({ api, onSelectApi }: ApiDetailProps) {
  const [code, setCode] = useState<string>(api.exampleCode);
  const [output, setOutput] = useState<LiveRunOutput | null>(null);
  const [isRunning, setIsRunning] = useState<boolean>(false);

  const execute = useCallback(async (source: string) => {
    setIsRunning(true);
    const result = await runCodeInSandbox(source);
    setOutput(result);
    setIsRunning(false);
  }, []);

  // Reset editor and auto-run MWE whenever user selects a different API
  useEffect(() => {
    setCode(api.exampleCode);
    let cancelled = false;
    setIsRunning(true);
    void runCodeInSandbox(api.exampleCode).then((res) => {
      if (!cancelled) {
        setOutput(res);
        setIsRunning(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [api]);

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 lg:px-8 lg:py-8">
      {/* Header & Metadata */}
      <div className="space-y-2 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <button
            type="button"
            onClick={() => onSelectApi(null)}
            className="inline-flex items-center gap-1 font-medium text-sky-700 hover:underline dark:text-sky-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Tổng quan</span>
          </button>
          <span aria-hidden="true">·</span>
          <span className="font-mono">subpath: {api.subpath}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono">kind: {api.kind}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono">group: {api.groupId}</span>
        </div>

        <h1 className="text-balance font-mono text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-2xl">
          {api.title}
        </h1>

        <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{api.summary}</p>
        <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">{api.definition}</p>
      </div>

      {/* Live Sandbox Section (Focal Anchor) */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Chạy thử trực tiếp (Live Sandbox)
          </h2>
          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
            6 chế độ: SVG · Canvas · Metrics · Table · Swatches · JSON
          </span>
        </div>

        <JsLiveRunner output={output} isRunning={isRunning} />

        <JsCodeBlock
          code={code}
          defaultCode={api.exampleCode}
          onChange={setCode}
          onRun={() => void execute(code)}
          isRunning={isRunning}
          caption={api.exampleCaption}
        />
      </section>

      {/* Signature & Parameters */}
      <section className="space-y-3 border-t border-slate-200 pt-5 dark:border-slate-800">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Chữ ký &amp; Tham số</h2>

        <pre className="overflow-x-auto rounded-md border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
          {api.syntax.signature}
        </pre>

        {api.syntax.parameters.length > 0 && (
          <div className="overflow-x-auto rounded-md border border-slate-200 dark:border-slate-800">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
                  <th className="px-3.5 py-2 font-semibold text-slate-700 dark:text-slate-300">Tham số</th>
                  <th className="px-3.5 py-2 font-semibold text-slate-700 dark:text-slate-300">Kiểu</th>
                  <th className="px-3.5 py-2 font-semibold text-slate-700 dark:text-slate-300">Bắt buộc</th>
                  <th className="px-3.5 py-2 font-semibold text-slate-700 dark:text-slate-300">Mô tả</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
                {api.syntax.parameters.map((param) => (
                  <tr key={param.name}>
                    <td className="px-3.5 py-2 font-mono font-medium text-slate-900 dark:text-slate-100">
                      {param.name}
                    </td>
                    <td className="px-3.5 py-2 font-mono text-sky-700 dark:text-sky-400">{param.type}</td>
                    <td className="px-3.5 py-2 text-slate-600 dark:text-slate-400">
                      {param.required ? 'Bắt buộc' : 'Tùy chọn'}
                    </td>
                    <td className="px-3.5 py-2 text-slate-700 dark:text-slate-300">{param.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Related APIs */}
      {api.relatedApis.length > 0 && (
        <section className="space-y-2 border-t border-slate-200 pt-5 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">API liên quan</h2>
          <ul className="space-y-1.5 text-xs">
            {api.relatedApis.map((rel) => (
              <li key={rel.name} className="flex flex-wrap items-baseline gap-2">
                {rel.targetId ? (
                  <button
                    type="button"
                    onClick={() => onSelectApi(rel.targetId!)}
                    className="font-mono font-semibold text-sky-700 hover:underline dark:text-sky-400"
                  >
                    {rel.name}
                  </button>
                ) : (
                  <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">{rel.name}</span>
                )}
                <span className="text-slate-400" aria-hidden="true">
                  —
                </span>
                <span className="text-slate-600 dark:text-slate-400">{rel.note}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
