import React from 'react';
import { DeputyResponse, GazeType, RoleName } from '../types/ktl';
import { calculateStageSeparation } from '../utils/ktlLogic';
import { Eye, EyeOff, MoveHorizontal } from 'lucide-react';

interface SpatialStageProps {
  roleA: RoleName;
  roleB: RoleName;
  latestA?: DeputyResponse;
  latestB?: DeputyResponse;
  round: number;
  maxRounds: number;
}

function renderGazeDescription(gaze?: GazeType, isLeft: boolean = true) {
  if (!gaze) return { label: 'Настраивается', arrow: '·' };
  switch (gaze) {
    case 'смотрит в упор':
      return {
        label: 'Смотрит в упор',
        arrow: isLeft ? '⟶' : '⟵',
      };
    case 'отводит взгляд':
      return {
        label: 'Отводит взгляд',
        arrow: isLeft ? '↘' : '↙',
      };
    case 'смотрит в потолок/окно':
      return {
        label: 'Смотрит в окно',
        arrow: '↑',
      };
    case 'не видит фигуру':
      return {
        label: 'Не видит фигуру',
        arrow: '⊘',
      };
  }
}

export const SpatialStage: React.FC<SpatialStageProps> = ({
  roleA,
  roleB,
  latestA,
  latestB,
  round,
  maxRounds,
}) => {
  const separation = calculateStageSeparation(
    latestA?.distance_to_partner,
    latestB?.distance_to_partner
  );

  const halfSpan = Math.max(12, Math.min(40, Math.round(separation.gapPercent * 0.42)));
  const leftPosPercent = 50 - halfSpan;
  const rightPosPercent = 50 + halfSpan;

  const gazeA = renderGazeDescription(latestA?.gaze, true);
  const gazeB = renderGazeDescription(latestB?.gaze, false);

  return (
    <section
      aria-label="Сцена расстановки"
      className="bg-[#FFFDF9] dark:bg-[#1B1F2E] border border-[#E5DEC9] dark:border-slate-800 rounded-2xl p-6 lg:p-8 mb-8 transition-colors"
    >
      {/* Visual Spatial Distance Track */}
      <div
        data-testid="spatial-distance-track"
        className="relative h-32 bg-[#F3ECE0] dark:bg-[#131620] border border-[#DFD5C0] dark:border-slate-800 rounded-xl mb-6 px-6 flex items-center overflow-hidden transition-colors"
      >
        <div className="absolute inset-x-8 top-1/2 h-px bg-[#D5CBB4] dark:bg-slate-800" />

        <div
          style={{
            left: `${leftPosPercent}%`,
            width: `${rightPosPercent - leftPosPercent}%`,
          }}
          className="absolute top-1/2 -translate-y-1/2 h-1 bg-[#9A3412]/30 dark:bg-indigo-400/35 transition-all duration-300"
        />

        {/* Figure A Chair Node */}
        <div
          style={{ left: `${leftPosPercent}%` }}
          className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center transition-all duration-300"
        >
          <div className="px-4 py-2 rounded-xl bg-[#9A3412] dark:bg-indigo-600 text-white font-editorial font-semibold text-xl shadow-xs whitespace-nowrap">
            {roleA} {gazeA.arrow}
          </div>
        </div>

        {/* Center distance callout */}
        <div className="mx-auto z-10 bg-[#FAF6EE] dark:bg-[#1B1F2E] border border-[#DFD5C0] dark:border-slate-700 px-3.5 py-1.5 rounded-lg text-sm text-stone-700 dark:text-slate-300 flex items-center gap-2">
          <MoveHorizontal className="w-4 h-4 text-[#9A3412] dark:text-indigo-400" />
          <span>{latestA || latestB ? separation.label : `Раунд ${round} из ${maxRounds}`}</span>
        </div>

        {/* Figure B Chair Node */}
        <div
          style={{ left: `${rightPosPercent}%` }}
          className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center transition-all duration-300"
        >
          <div className="px-4 py-2 rounded-xl bg-stone-800 dark:bg-slate-700 text-white font-editorial font-semibold text-xl shadow-xs whitespace-nowrap">
            {gazeB.arrow} {roleB}
          </div>
        </div>
      </div>

      {/* Two Polarity Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        {/* Card A */}
        <div className="bg-[#FAF6EE] dark:bg-[#151824] border border-[#E5DEC9] dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between transition-colors">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-[#E5DEC9] dark:border-slate-800">
              <h3 className="text-2xl font-editorial font-semibold text-stone-900 dark:text-slate-100">
                {roleA}
              </h3>
              <div className="text-sm text-stone-600 dark:text-slate-400 flex items-center gap-1.5">
                {latestA?.gaze === 'не видит фигуру' ? (
                  <EyeOff className="w-4 h-4 text-stone-400 dark:text-slate-500" />
                ) : (
                  <Eye className="w-4 h-4 text-[#9A3412] dark:text-indigo-400" />
                )}
                <span>{gazeA.label}</span>
              </div>
            </div>

            {latestA ? (
              <div className="space-y-3 text-base">
                <p className="text-stone-800 dark:text-slate-200 leading-relaxed">
                  {latestA.posture_and_body}
                </p>
                <p className="text-stone-900 dark:text-indigo-200 font-medium">
                  Образ: «{latestA.metaphor_or_image}»
                </p>
                <p className="text-sm text-stone-600 dark:text-slate-400">
                  Импульс: {latestA.impulse}
                </p>
              </div>
            ) : (
              <p className="text-base text-stone-500 dark:text-slate-400 italic py-4">
                Ожидает первого хода...
              </p>
            )}
          </div>
        </div>

        {/* Card B */}
        <div className="bg-[#FAF6EE] dark:bg-[#151824] border border-[#E5DEC9] dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between transition-colors">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-[#E5DEC9] dark:border-slate-800">
              <h3 className="text-2xl font-editorial font-semibold text-stone-900 dark:text-slate-100">
                {roleB}
              </h3>
              <div className="text-sm text-stone-600 dark:text-slate-400 flex items-center gap-1.5">
                {latestB?.gaze === 'не видит фигуру' ? (
                  <EyeOff className="w-4 h-4 text-stone-400 dark:text-slate-500" />
                ) : (
                  <Eye className="w-4 h-4 text-stone-700 dark:text-slate-300" />
                )}
                <span>{gazeB.label}</span>
              </div>
            </div>

            {latestB ? (
              <div className="space-y-3 text-base">
                <p className="text-stone-800 dark:text-slate-200 leading-relaxed">
                  {latestB.posture_and_body}
                </p>
                <p className="text-stone-900 dark:text-indigo-200 font-medium">
                  Образ: «{latestB.metaphor_or_image}»
                </p>
                <p className="text-sm text-stone-600 dark:text-slate-400">
                  Импульс: {latestB.impulse}
                </p>
              </div>
            ) : (
              <p className="text-base text-stone-500 dark:text-slate-400 italic py-4">
                Ожидает первого хода...
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
