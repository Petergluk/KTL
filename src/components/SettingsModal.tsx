import React, { useState } from 'react';
import { X, RotateCcw, Check } from 'lucide-react';
import { KtlSettings } from '../types/ktl';
import {
  AUDIO_MODEL_OPTIONS,
  DEFAULT_KTL_SETTINGS,
  TEXT_MODEL_OPTIONS,
} from '../utils/defaultSettings';

interface SettingsModalProps {
  isOpen: boolean;
  settings: KtlSettings;
  onSaveSettings: (next: KtlSettings) => void;
  onClose: () => void;
}

type PromptKey = keyof KtlSettings['prompts'];

const PROMPT_SECTIONS: { key: PromptKey; title: string; subtitle: string; rows: number }[] = [
  {
    key: 'deputyCommonRules',
    title: 'Общие ориентиры заместителей',
    subtitle: 'Открытые вопросы к роли: эмоции, дистанция, свободная метафора и живая прямая речь',
    rows: 8,
  },
  {
    key: 'rolePrice',
    title: 'Фигура «Цена» (Акт I)',
    subtitle: 'Свободный ориентир для роли «Цена» через открытые вопросы',
    rows: 5,
  },
  {
    key: 'roleValue',
    title: 'Фигура «Ценность» (Акт I)',
    subtitle: 'Свободный ориентир для роли «Ценность» как живого переживания',
    rows: 5,
  },
  {
    key: 'rolePotential',
    title: 'Фигура «Потенциал» (Акт II)',
    subtitle: 'Свободный ориентир для роли «Потенциал» во втором акте',
    rows: 5,
  },
  {
    key: 'roleReality',
    title: 'Фигура «Реальность» (Акт II)',
    subtitle: 'Свободный ориентир для роли «Реальность» во втором акте',
    rows: 5,
  },
  {
    key: 'facilitator',
    title: 'Расстановщик',
    subtitle: 'Сопровождение диалога, внимание к эмоциям пары и поиск следующего шага',
    rows: 8,
  },
  {
    key: 'analyst',
    title: 'Аналитик и редактор',
    subtitle: 'Разбор динамики пар, точки разворота, опорные фразы, шаги на 15 минут и кейс-статья',
    rows: 9,
  },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  settings,
  onSaveSettings,
  onClose,
}) => {
  const [draft, setDraft] = useState<KtlSettings>(settings);
  const [activePromptKey, setActivePromptKey] = useState<PromptKey>('deputyCommonRules');

  if (!isOpen) return null;

  const handleModelChange = (role: keyof KtlSettings['models'], value: string) => {
    setDraft((prev) => ({
      ...prev,
      models: {
        ...prev.models,
        [role]: value,
      },
    }));
  };

  const handlePromptChange = (key: PromptKey, value: string) => {
    setDraft((prev) => ({
      ...prev,
      prompts: {
        ...prev.prompts,
        [key]: value,
      },
    }));
  };

  const handleResetDefaults = () => {
    setDraft(DEFAULT_KTL_SETTINGS);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(draft);
    onClose();
  };

  const currentPromptMeta =
    PROMPT_SECTIONS.find((s) => s.key === activePromptKey) || PROMPT_SECTIONS[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-stone-950/60 dark:bg-black/75 backdrop-blur-xs"
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-[#FAF6EE] dark:bg-[#1B1F2E] border border-[#E5DEC9] dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-5 border-b border-[#E5DEC9] dark:border-slate-800 bg-[#FFFDF9] dark:bg-[#161926]">
          <div>
            <h2
              id="settings-modal-title"
              className="text-2xl font-editorial font-semibold text-stone-900 dark:text-slate-100"
            >
              Настройки моделей и промптов
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть настройки"
            className="p-2 text-stone-500 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-8">
          {/* Section 1: Models */}
          <section aria-labelledby="models-heading">
            <h3
              id="models-heading"
              className="text-lg font-semibold text-stone-900 dark:text-slate-100 mb-4"
            >
              Модели
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 bg-[#FFFDF9] dark:bg-[#131620] border border-[#E5DEC9] dark:border-slate-800 rounded-xl">
                <label
                  htmlFor="model-deputies"
                  className="block text-sm font-medium text-stone-800 dark:text-slate-200 mb-2"
                >
                  Заместители (Цена, Ценность, Потенциал, Реальность)
                </label>
                <select
                  id="model-deputies"
                  value={draft.models.deputies}
                  onChange={(e) => handleModelChange('deputies', e.target.value)}
                  className="w-full px-3.5 py-2.5 text-base text-stone-900 dark:text-slate-100 bg-[#FAF6EE] dark:bg-[#1B1F2E] border border-[#DFD5C0] dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9A3412] dark:focus:ring-indigo-500"
                >
                  {TEXT_MODEL_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-4 bg-[#FFFDF9] dark:bg-[#131620] border border-[#E5DEC9] dark:border-slate-800 rounded-xl">
                <label
                  htmlFor="model-facilitator"
                  className="block text-sm font-medium text-stone-800 dark:text-slate-200 mb-2"
                >
                  Расстановщик
                </label>
                <select
                  id="model-facilitator"
                  value={draft.models.facilitator}
                  onChange={(e) => handleModelChange('facilitator', e.target.value)}
                  className="w-full px-3.5 py-2.5 text-base text-stone-900 dark:text-slate-100 bg-[#FAF6EE] dark:bg-[#1B1F2E] border border-[#DFD5C0] dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9A3412] dark:focus:ring-indigo-500"
                >
                  {TEXT_MODEL_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-4 bg-[#FFFDF9] dark:bg-[#131620] border border-[#E5DEC9] dark:border-slate-800 rounded-xl">
                <label
                  htmlFor="model-analyst"
                  className="block text-sm font-medium text-stone-800 dark:text-slate-200 mb-2"
                >
                  Аналитик (Итоговый разбор и статья)
                </label>
                <select
                  id="model-analyst"
                  value={draft.models.analyst}
                  onChange={(e) => handleModelChange('analyst', e.target.value)}
                  className="w-full px-3.5 py-2.5 text-base text-stone-900 dark:text-slate-100 bg-[#FAF6EE] dark:bg-[#1B1F2E] border border-[#DFD5C0] dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9A3412] dark:focus:ring-indigo-500"
                >
                  {TEXT_MODEL_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-4 bg-[#FFFDF9] dark:bg-[#131620] border border-[#E5DEC9] dark:border-slate-800 rounded-xl">
                <label
                  htmlFor="model-transcription"
                  className="block text-sm font-medium text-stone-800 dark:text-slate-200 mb-2"
                >
                  Распознавание голоса
                </label>
                <select
                  id="model-transcription"
                  value={draft.models.transcription}
                  onChange={(e) => handleModelChange('transcription', e.target.value)}
                  className="w-full px-3.5 py-2.5 text-base text-stone-900 dark:text-slate-100 bg-[#FAF6EE] dark:bg-[#1B1F2E] border border-[#DFD5C0] dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9A3412] dark:focus:ring-indigo-500"
                >
                  {AUDIO_MODEL_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Section 2: Prompts */}
          <section aria-labelledby="prompts-heading">
            <h3
              id="prompts-heading"
              className="text-lg font-semibold text-stone-900 dark:text-slate-100 mb-4"
            >
              Системные промпты
            </h3>

            <div className="flex flex-wrap gap-2 mb-4">
              {PROMPT_SECTIONS.map((sec) => {
                const isSelected = sec.key === activePromptKey;
                return (
                  <button
                    key={sec.key}
                    type="button"
                    onClick={() => setActivePromptKey(sec.key)}
                    className={`px-3.5 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#9A3412] dark:bg-indigo-600 text-white'
                        : 'bg-[#EFE7D6] dark:bg-[#131620] text-stone-700 dark:text-slate-300 hover:bg-[#E5DEC9] dark:hover:bg-[#252A3C]'
                    }`}
                  >
                    {sec.title}
                  </button>
                );
              })}
            </div>

            <div className="p-5 bg-[#FFFDF9] dark:bg-[#131620] border border-[#E5DEC9] dark:border-slate-800 rounded-xl">
              <div className="mb-3">
                <label
                  htmlFor="prompt-editor-textarea"
                  className="block text-base font-semibold text-stone-900 dark:text-slate-100"
                >
                  {currentPromptMeta.title}
                </label>
                <p className="text-sm text-stone-500 dark:text-slate-400 mt-0.5">
                  {currentPromptMeta.subtitle}
                </p>
              </div>

              <textarea
                id="prompt-editor-textarea"
                rows={currentPromptMeta.rows}
                value={draft.prompts[activePromptKey]}
                onChange={(e) => handlePromptChange(activePromptKey, e.target.value)}
                className="w-full p-4 text-base text-stone-900 dark:text-slate-100 bg-[#FAF6EE] dark:bg-[#1B1F2E] border border-[#DFD5C0] dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#9A3412] dark:focus:ring-indigo-500 leading-relaxed resize-y"
              />
            </div>
          </section>

          {/* Modal Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#E5DEC9] dark:border-slate-800">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-stone-700 dark:text-slate-300 bg-[#EFE7D6] dark:bg-[#131620] hover:bg-[#E5DEC9] dark:hover:bg-[#252A3C] border border-[#DFD5C0] dark:border-slate-700 rounded-xl transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Сбросить по умолчанию</span>
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-sm font-medium text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-200 transition-colors cursor-pointer"
              >
                Отмена
              </button>

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#9A3412] dark:bg-indigo-600 hover:bg-[#7C2D12] dark:hover:bg-indigo-500 rounded-xl transition-colors cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Сохранить</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
