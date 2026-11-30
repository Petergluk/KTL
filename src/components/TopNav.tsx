import React from 'react';
import { Sun, Moon, Settings } from 'lucide-react';
import { ScreenId } from '../types/ktl';

interface TopNavProps {
  currentScreen: ScreenId;
  canAccessAct1: boolean;
  canAccessAct2: boolean;
  canAccessReport: boolean;
  theme: 'warm-light' | 'indigo-dark';
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  onSelectScreen: (screen: ScreenId) => void;
  onResetSession: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  currentScreen,
  canAccessAct1,
  canAccessAct2,
  canAccessReport,
  theme,
  onToggleTheme,
  onOpenSettings,
  onSelectScreen,
  onResetSession,
}) => {
  return (
    <header className="flex items-center justify-between gap-8 px-6 lg:px-10 py-4 border-b border-[#E5DEC9] dark:border-slate-800 bg-[#FAF6EE]/95 dark:bg-[#131620]/95 sticky top-0 z-30 transition-colors">
      {/* Zone 1: Brand Title */}
      <a
        href="#top"
        onClick={(e) => {
          e.preventDefault();
          onSelectScreen('intake');
        }}
        className="text-2xl font-bold tracking-tight text-stone-900 dark:text-slate-100 font-editorial whitespace-nowrap shrink-0"
      >
        Нейрорасстановка
      </a>

      {/* Zone 2: Navigation links */}
      <nav aria-label="Этапы сессии" className="flex items-center gap-5 sm:gap-8 text-base font-medium">
        <button
          type="button"
          onClick={() => onSelectScreen('intake')}
          className={`transition-colors whitespace-nowrap shrink-0 pb-1 cursor-pointer ${
            currentScreen === 'intake'
              ? 'text-[#9A3412] dark:text-slate-100 border-b-2 border-[#9A3412] dark:border-indigo-400 font-semibold'
              : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-200'
          }`}
        >
          Запрос
        </button>

        <button
          type="button"
          disabled={!canAccessAct1}
          onClick={() => canAccessAct1 && onSelectScreen('act1')}
          className={`transition-colors whitespace-nowrap shrink-0 pb-1 ${
            currentScreen === 'act1'
              ? 'text-[#9A3412] dark:text-slate-100 border-b-2 border-[#9A3412] dark:border-indigo-400 font-semibold'
              : canAccessAct1
              ? 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-200 cursor-pointer'
              : 'text-stone-400 dark:text-slate-600 cursor-not-allowed'
          }`}
        >
          Цена и Ценность
        </button>

        <button
          type="button"
          disabled={!canAccessAct2}
          onClick={() => canAccessAct2 && onSelectScreen('act2')}
          className={`transition-colors whitespace-nowrap shrink-0 pb-1 ${
            currentScreen === 'act2'
              ? 'text-[#9A3412] dark:text-slate-100 border-b-2 border-[#9A3412] dark:border-indigo-400 font-semibold'
              : canAccessAct2
              ? 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-200 cursor-pointer'
              : 'text-stone-400 dark:text-slate-600 cursor-not-allowed'
          }`}
        >
          Потенциал и Реальность
        </button>

        <button
          type="button"
          disabled={!canAccessReport}
          onClick={() => canAccessReport && onSelectScreen('report')}
          className={`transition-colors whitespace-nowrap shrink-0 pb-1 ${
            currentScreen === 'report'
              ? 'text-[#9A3412] dark:text-slate-100 border-b-2 border-[#9A3412] dark:border-indigo-400 font-semibold'
              : canAccessReport
              ? 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-200 cursor-pointer'
              : 'text-stone-400 dark:text-slate-600 cursor-not-allowed'
          }`}
        >
          Разбор
        </button>
      </nav>

      {/* Zone 3: Settings + Theme Icon Button + New Session */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Настройки"
          title="Настройки моделей и промптов"
          className="p-2.5 text-stone-700 dark:text-slate-300 bg-[#EFE7D6] dark:bg-[#1C202E] hover:bg-[#E5DEC9] dark:hover:bg-[#252A3C] border border-[#DFD5C0] dark:border-slate-700/80 rounded-lg transition-colors cursor-pointer"
        >
          <Settings className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label="Сменить тему"
          title="Сменить тему"
          className="p-2.5 text-stone-700 dark:text-slate-300 bg-[#EFE7D6] dark:bg-[#1C202E] hover:bg-[#E5DEC9] dark:hover:bg-[#252A3C] border border-[#DFD5C0] dark:border-slate-700/80 rounded-lg transition-colors cursor-pointer"
        >
          {theme === 'warm-light' ? (
            <Moon className="w-4 h-4" />
          ) : (
            <Sun className="w-4 h-4 text-amber-300" />
          )}
        </button>

        <button
          type="button"
          onClick={onResetSession}
          className="px-4 py-2 text-sm font-medium text-stone-800 dark:text-slate-200 bg-[#EFE7D6] dark:bg-[#1C202E] hover:bg-[#E5DEC9] dark:hover:bg-[#252A3C] border border-[#DFD5C0] dark:border-slate-700/80 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Сначала
        </button>
      </div>
    </header>
  );
};
