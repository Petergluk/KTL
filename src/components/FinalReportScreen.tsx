import React, { useState, useEffect } from 'react';
import { AnalystReport, KtlSettings, TurnEntry } from '../types/ktl';
import {
  formatFullExportMarkdown,
  formatTranscriptMarkdown,
} from '../utils/ktlLogic';
import { Copy, Check, Loader2, RefreshCw, Download } from 'lucide-react';

interface FinalReportScreenProps {
  clientContext: string;
  act1Turns: TurnEntry[];
  act2Turns: TurnEntry[];
  act1Summary: string;
  report: AnalystReport | null;
  settings: KtlSettings;
  onUpdateReport: (report: AnalystReport) => void;
}

type ReportTab = 'breakdown' | 'transcript' | 'article';

export const FinalReportScreen: React.FC<FinalReportScreenProps> = ({
  clientContext,
  act1Turns,
  act2Turns,
  act1Summary,
  report,
  settings,
  onUpdateReport,
}) => {
  const [activeTab, setActiveTab] = useState<ReportTab>('breakdown');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedType, setCopiedType] = useState<'current' | 'full' | null>(null);

  const generateReport = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ktl/final-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientContext,
          act1Turns,
          act2Turns,
          act1Summary,
          settings,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Не удалось подготовить итоговый разбор');
      }
      onUpdateReport(data.report);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Ошибка генерации отчёта');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!report && !isLoading) {
      generateReport();
    }
  }, []);

  const transcriptMarkdown = formatTranscriptMarkdown(
    clientContext,
    act1Turns,
    act2Turns,
    act1Summary
  );

  const fullExportMarkdown = formatFullExportMarkdown(
    clientContext,
    act1Turns,
    act2Turns,
    act1Summary,
    report
  );

  const handleCopyMarkdown = async (mode: 'current' | 'full') => {
    let textToCopy = fullExportMarkdown;
    if (mode === 'current' && report) {
      if (activeTab === 'transcript') {
        textToCopy = transcriptMarkdown;
      } else if (activeTab === 'article') {
        textToCopy = report.case_article_markdown;
      }
    }
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedType(mode);
      window.setTimeout(() => setCopiedType(null), 2200);
    } catch {
      const el = document.createElement('textarea');
      el.value = textToCopy;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopiedType(mode);
      window.setTimeout(() => setCopiedType(null), 2200);
    }
  };

  const handleDownloadMarkdown = () => {
    const blob = new Blob([fullExportMarkdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `session-report.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="max-w-4xl mx-auto px-6 py-10">
      {/* Header & Export Actions */}
      <div className="flex flex-wrap items-center justify-between gap-6 pb-6 mb-8 border-b border-[#E5DEC9] dark:border-slate-800">
        <h1 className="text-3xl lg:text-4xl font-editorial font-semibold text-stone-900 dark:text-slate-100">
          Итоги расстановки
        </h1>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => handleCopyMarkdown('full')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#9A3412] dark:bg-indigo-600 hover:bg-[#7C2D12] dark:hover:bg-indigo-500 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedType === 'full' ? (
              <>
                <Check className="w-4 h-4" />
                <span>Скопировано</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Копировать всё (.md)</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-stone-800 dark:text-slate-200 bg-[#FFFDF9] dark:bg-[#1B1F2E] hover:bg-[#F3ECE0] dark:hover:bg-[#24293D] border border-[#DFD5C0] dark:border-slate-700 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Скачать</span>
          </button>

          <button
            type="button"
            onClick={generateReport}
            disabled={isLoading}
            title="Обновить разбор"
            aria-label="Обновить разбор"
            className="p-2.5 text-stone-700 dark:text-slate-300 bg-[#EFE7D6] dark:bg-[#1B1F2E] hover:bg-[#E5DEC9] dark:hover:bg-[#24293D] border border-[#DFD5C0] dark:border-slate-700 rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Three Tabs */}
      <div
        role="tablist"
        aria-label="Разделы отчёта"
        className="flex items-center gap-1.5 p-1.5 bg-[#EFE7D6] dark:bg-[#1B1F2E] border border-[#DFD5C0] dark:border-slate-800 rounded-xl mb-8 w-fit"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'breakdown'}
          onClick={() => setActiveTab('breakdown')}
          className={`px-5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'breakdown'
              ? 'bg-[#FFFDF9] dark:bg-indigo-600 text-stone-900 dark:text-white shadow-xs font-semibold'
              : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-200'
          }`}
        >
          Разбор сессии
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'transcript'}
          onClick={() => setActiveTab('transcript')}
          className={`px-5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'transcript'
              ? 'bg-[#FFFDF9] dark:bg-indigo-600 text-stone-900 dark:text-white shadow-xs font-semibold'
              : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-200'
          }`}
        >
          Стенограмма
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'article'}
          onClick={() => setActiveTab('article')}
          className={`px-5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'article'
              ? 'bg-[#FFFDF9] dark:bg-indigo-600 text-stone-900 dark:text-white shadow-xs font-semibold'
              : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-200'
          }`}
        >
          Кейс-статья
        </button>
      </div>

      {isLoading && (
        <div className="bg-[#FFFDF9] dark:bg-[#1B1F2E] border border-[#E5DEC9] dark:border-slate-800 rounded-2xl p-12 text-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#9A3412] dark:text-indigo-400 mx-auto mb-3" />
          <p className="text-lg font-medium text-stone-900 dark:text-slate-100">
            Формируется итоговый разбор сессии...
          </p>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="mb-6 p-4 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 rounded-xl text-sm text-amber-900 dark:text-amber-200"
        >
          {errorMsg}
        </div>
      )}

      {/* TAB 1: Session Breakdown */}
      {!isLoading && report && activeTab === 'breakdown' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="bg-[#FFFDF9] dark:bg-[#1B1F2E] border border-[#E5DEC9] dark:border-slate-800 rounded-2xl p-7">
              <h2 className="text-2xl font-editorial font-semibold text-stone-900 dark:text-slate-100 mb-3">
                Цена и Ценность
              </h2>
              <p className="text-base text-stone-700 dark:text-slate-300 leading-relaxed">
                {report.session_breakdown.core_conflict_act1}
              </p>
            </section>

            <section className="bg-[#FFFDF9] dark:bg-[#1B1F2E] border border-[#E5DEC9] dark:border-slate-800 rounded-2xl p-7">
              <h2 className="text-2xl font-editorial font-semibold text-stone-900 dark:text-slate-100 mb-3">
                Потенциал и Реальность
              </h2>
              <p className="text-base text-stone-700 dark:text-slate-300 leading-relaxed">
                {report.session_breakdown.core_conflict_act2}
              </p>
            </section>
          </div>

          <section className="bg-[#FFFDF9] dark:bg-[#1B1F2E] border border-[#E5DEC9] dark:border-slate-800 rounded-2xl p-7">
            <h2 className="text-2xl font-editorial font-semibold text-stone-900 dark:text-slate-100 mb-4">
              Точки разворота
            </h2>
            <ul className="space-y-3.5 text-base text-stone-800 dark:text-slate-200">
              {report.session_breakdown.turning_points.map((pt, i) => (
                <li
                  key={i}
                  className="flex items-start gap-3.5 pb-3.5 border-b border-[#E5DEC9]/60 dark:border-slate-800 last:border-none last:pb-0"
                >
                  <span className="font-mono text-sm text-[#9A3412] dark:text-indigo-400 font-semibold mt-0.5">
                    {i + 1}.
                  </span>
                  <span className="leading-relaxed">{pt}</span>
                </li>
              ))}
            </ul>
          </section>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <section className="md:col-span-7 bg-[#F3ECE0] dark:bg-[#1B1F2E] border border-[#DFD5C0] dark:border-slate-800 rounded-2xl p-7">
              <h2 className="text-2xl font-editorial font-semibold text-stone-900 dark:text-slate-100 mb-4">
                Разрешающие фразы
              </h2>
              <div className="space-y-3.5">
                {report.session_breakdown.resolving_phrases.map((phrase, i) => (
                  <blockquote
                    key={i}
                    className="p-4 bg-[#FFFDF9] dark:bg-[#131620] border border-[#E5DEC9] dark:border-slate-800 rounded-xl text-lg font-editorial italic text-stone-900 dark:text-slate-100"
                  >
                    «{phrase}»
                  </blockquote>
                ))}
              </div>
            </section>

            <section className="md:col-span-5 bg-[#FFFDF9] dark:bg-[#1B1F2E] border border-[#E5DEC9] dark:border-slate-800 rounded-2xl p-7">
              <h2 className="text-2xl font-editorial font-semibold text-stone-900 dark:text-slate-100 mb-4">
                Шаги на 15 минут
              </h2>
              <ol className="space-y-4 text-base text-stone-800 dark:text-slate-200">
                {report.session_breakdown.concrete_steps_15min.map((step, i) => (
                  <li
                    key={i}
                    className="p-4 bg-[#FAF6EE] dark:bg-[#131620] border border-[#E5DEC9] dark:border-slate-800 rounded-xl leading-relaxed"
                  >
                    <span className="font-semibold text-[#9A3412] dark:text-indigo-400 mr-2">
                      {i + 1}.
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: Full Session Transcript */}
      {!isLoading && activeTab === 'transcript' && (
        <section className="bg-[#FFFDF9] dark:bg-[#1B1F2E] border border-[#E5DEC9] dark:border-slate-800 rounded-2xl p-7 lg:p-10">
          <div className="flex items-center justify-between gap-4 pb-4 mb-6 border-b border-[#E5DEC9] dark:border-slate-800">
            <h2 className="text-2xl font-editorial font-semibold text-stone-900 dark:text-slate-100">
              Полная стенограмма
            </h2>
            <button
              type="button"
              onClick={() => handleCopyMarkdown('current')}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-stone-700 dark:text-slate-200 bg-[#F3ECE0] dark:bg-[#252A3C] hover:bg-[#E5DEC9] dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
            >
              <Copy className="w-4 h-4" />
              <span>
                {copiedType === 'current' ? 'Скопировано' : 'Копировать'}
              </span>
            </button>
          </div>

          <div className="space-y-8">
            <div className="p-5 bg-[#FAF6EE] dark:bg-[#131620] border border-[#E5DEC9] dark:border-slate-800 rounded-xl">
              <div className="text-sm font-medium text-stone-500 dark:text-slate-400 mb-1.5">
                Запрос
              </div>
              <p className="text-base text-stone-800 dark:text-slate-200 leading-relaxed">
                {clientContext}
              </p>
            </div>

            <div>
              <h3 className="text-2xl font-editorial font-semibold text-stone-900 dark:text-slate-100 pb-2 mb-4 border-b border-[#E5DEC9] dark:border-slate-800">
                Акт I. Цена и Ценность
              </h3>
              <div className="space-y-5">
                {act1Turns.map((t) => (
                  <div key={t.id} className="text-base leading-relaxed">
                    {t.type === 'deputy' && t.deputyData && (
                      <div>
                        <p className="font-semibold text-stone-900 dark:text-slate-100">
                          {t.roleName}{' '}
                          <span className="font-normal text-sm text-stone-500 dark:text-slate-400">
                            ({t.deputyData.distance_to_partner} · {t.deputyData.gaze} · образ: «
                            {t.deputyData.metaphor_or_image}»)
                          </span>
                        </p>
                        <p className="mt-1 text-lg text-stone-800 dark:text-slate-200">
                          — {t.deputyData.speech}
                        </p>
                      </div>
                    )}
                    {t.type === 'facilitator' && t.facilitatorData && (
                      <div className="p-4 bg-[#F3ECE0] dark:bg-[#222738] rounded-xl text-base text-stone-800 dark:text-slate-200">
                        <span className="font-semibold text-stone-900 dark:text-indigo-300">
                          Расстановщик:
                        </span>{' '}
                        {t.facilitatorData.observation} — «{t.facilitatorData.instruction}»
                      </div>
                    )}
                    {t.type === 'client' && (
                      <div className="p-4 bg-stone-100 dark:bg-slate-800 rounded-xl text-base text-stone-800 dark:text-slate-200">
                        <span className="font-semibold">
                          Клиент{' '}
                          {t.clientAssumedRole ? `(с места «${t.clientAssumedRole}»)` : ''}:
                        </span>{' '}
                        — {t.clientText}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-2xl font-editorial font-semibold text-stone-900 dark:text-slate-100 pb-2 mb-4 border-b border-[#E5DEC9] dark:border-slate-800">
                Акт II. Потенциал и Реальность
              </h3>
              <div className="space-y-5">
                {act2Turns.map((t) => (
                  <div key={t.id} className="text-base leading-relaxed">
                    {t.type === 'deputy' && t.deputyData && (
                      <div>
                        <p className="font-semibold text-stone-900 dark:text-slate-100">
                          {t.roleName}{' '}
                          <span className="font-normal text-sm text-stone-500 dark:text-slate-400">
                            ({t.deputyData.distance_to_partner} · {t.deputyData.gaze} · образ: «
                            {t.deputyData.metaphor_or_image}»)
                          </span>
                        </p>
                        <p className="mt-1 text-lg text-stone-800 dark:text-slate-200">
                          — {t.deputyData.speech}
                        </p>
                      </div>
                    )}
                    {t.type === 'facilitator' && t.facilitatorData && (
                      <div className="p-4 bg-[#F3ECE0] dark:bg-[#222738] rounded-xl text-base text-stone-800 dark:text-slate-200">
                        <span className="font-semibold text-stone-900 dark:text-indigo-300">
                          Расстановщик:
                        </span>{' '}
                        {t.facilitatorData.observation} — «{t.facilitatorData.instruction}»
                      </div>
                    )}
                    {t.type === 'client' && (
                      <div className="p-4 bg-stone-100 dark:bg-slate-800 rounded-xl text-base text-stone-800 dark:text-slate-200">
                        <span className="font-semibold">
                          Клиент{' '}
                          {t.clientAssumedRole ? `(с места «${t.clientAssumedRole}»)` : ''}:
                        </span>{' '}
                        — {t.clientText}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: Short Editorial Case Article */}
      {!isLoading && report && activeTab === 'article' && (
        <article className="bg-[#FFFDF9] dark:bg-[#1B1F2E] border border-[#E5DEC9] dark:border-slate-800 rounded-2xl p-8 lg:p-12">
          <div className="max-w-2xl mx-auto">
            <div className="flex items-center justify-end pb-4 mb-6 border-b border-[#E5DEC9] dark:border-slate-800">
              <button
                type="button"
                onClick={() => handleCopyMarkdown('current')}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-stone-700 dark:text-slate-200 bg-[#F3ECE0] dark:bg-[#252A3C] hover:bg-[#E5DEC9] dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
              >
                <Copy className="w-4 h-4" />
                <span>
                  {copiedType === 'current' ? 'Скопировано' : 'Копировать статью'}
                </span>
              </button>
            </div>

            <div className="space-y-4 text-lg text-stone-800 dark:text-slate-200 leading-relaxed whitespace-pre-line font-sans">
              {report.case_article_markdown}
            </div>
          </div>
        </article>
      )}
    </main>
  );
};
