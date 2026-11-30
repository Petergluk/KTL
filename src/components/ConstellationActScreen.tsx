import React, { useState } from 'react';
import {
  DeputyResponse,
  FacilitatorResponse,
  KtlSettings,
  RoleName,
  TurnEntry,
} from '../types/ktl';
import {
  getNextTurnAction,
  getRoleName,
  MAX_ROUNDS_PER_ACT,
} from '../utils/ktlLogic';
import { SpatialStage } from './SpatialStage';
import {
  Play,
  FastForward,
  MessageSquarePlus,
  ArrowRight,
  Loader2,
  CheckCircle2,
  Send,
} from 'lucide-react';

interface ConstellationActScreenProps {
  act: 1 | 2;
  clientContext: string;
  turns: TurnEntry[];
  round: number;
  isFinished: boolean;
  act1Summary?: string;
  settings: KtlSettings;
  onAddTurn: (turn: TurnEntry, nextRound: number, markFinished: boolean) => void;
  onFinishActManually: () => void;
  onProceedNext: () => void;
}

export const ConstellationActScreen: React.FC<ConstellationActScreenProps> = ({
  act,
  clientContext,
  turns,
  round,
  isFinished,
  act1Summary,
  settings,
  onAddTurn,
  onFinishActManually,
  onProceedNext,
}) => {
  const roleA = getRoleName(act, 'A');
  const roleB = getRoleName(act, 'B');

  const [isLoading, setIsLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [showClientPanel, setShowClientPanel] = useState(false);
  const [clientText, setClientText] = useState('');
  const [clientAssumedRole, setClientAssumedRole] = useState<RoleName | null>(null);

  const latestA = [...turns]
    .reverse()
    .find((t) => t.type === 'deputy' && t.agentId === 'A')?.deputyData;
  const latestB = [...turns]
    .reverse()
    .find((t) => t.type === 'deputy' && t.agentId === 'B')?.deputyData;

  const nextPlan = getNextTurnAction(turns, round, MAX_ROUNDS_PER_ACT);

  const executeSingleStep = async (
    currentTurns: TurnEntry[],
    currentRound: number
  ): Promise<{
    updatedTurns: TurnEntry[];
    updatedRound: number;
    finished: boolean;
  }> => {
    const plan = getNextTurnAction(currentTurns, currentRound, MAX_ROUNDS_PER_ACT);
    if (plan.nextActor === 'finish') {
      onFinishActManually();
      return { updatedTurns: currentTurns, updatedRound: currentRound, finished: true };
    }

    const nowTime = new Date().toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
    });

    if (plan.nextActor === 'A' || plan.nextActor === 'B') {
      const targetRoleName = getRoleName(act, plan.nextActor);
      setLoadingLabel(`Говорит ${targetRoleName}...`);

      const res = await fetch('/api/ktl/deputy-turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          act,
          agentId: plan.nextActor,
          round: currentRound,
          clientContext,
          turns: currentTurns,
          act1Summary,
          settings,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Ошибка запроса');
      }

      const deputyData: DeputyResponse = data.deputy;
      const newEntry: TurnEntry = {
        id: `act${act}-r${currentRound}-${plan.nextActor}-${Date.now()}`,
        act,
        round: currentRound,
        type: 'deputy',
        agentId: plan.nextActor,
        roleName: targetRoleName,
        deputyData,
        timestamp: nowTime,
      };

      const nextRound = plan.nextActor === 'B' ? currentRound + 1 : currentRound;
      const reachedLimit = nextRound > MAX_ROUNDS_PER_ACT;
      onAddTurn(newEntry, nextRound, reachedLimit);

      return {
        updatedTurns: [...currentTurns, newEntry],
        updatedRound: nextRound,
        finished: reachedLimit,
      };
    } else {
      setLoadingLabel('Включается Расстановщик...');
      const res = await fetch('/api/ktl/facilitator-turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          act,
          round: currentRound,
          clientContext,
          turns: currentTurns,
          act1Summary,
          settings,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Ошибка запроса к Расстановщику');
      }

      const facilitatorData: FacilitatorResponse = data.facilitator;
      const shouldFinish =
        facilitatorData.action_type === 'finish_act' || currentRound >= MAX_ROUNDS_PER_ACT;

      const newEntry: TurnEntry = {
        id: `act${act}-r${currentRound}-C-${Date.now()}`,
        act,
        round: currentRound,
        type: 'facilitator',
        agentId: 'C',
        roleName: 'Расстановщик',
        facilitatorData,
        timestamp: nowTime,
      };

      onAddTurn(newEntry, currentRound, shouldFinish);

      if (facilitatorData.action_type === 'ask_client') {
        setShowClientPanel(true);
      }

      return {
        updatedTurns: [...currentTurns, newEntry],
        updatedRound: currentRound,
        finished: shouldFinish,
      };
    }
  };

  const handleNextStep = async () => {
    if (isLoading || isFinished) return;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      await executeSingleStep(turns, round);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Произошла ошибка при выполнении шага');
    } finally {
      setIsLoading(false);
      setLoadingLabel('');
    }
  };

  const handleRunCycle = async () => {
    if (isLoading || isFinished) return;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      let currTurns = [...turns];
      let currRound = round;
      let currFinished: boolean = isFinished;

      for (let step = 0; step < 5; step++) {
        if (currFinished) break;
        const result = await executeSingleStep(currTurns, currRound);
        currTurns = result.updatedTurns;
        currRound = result.updatedRound;
        currFinished = result.finished;
        const lastEntry = currTurns[currTurns.length - 1];
        if (lastEntry?.type === 'facilitator') break;
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Ошибка выполнения раунда');
    } finally {
      setIsLoading(false);
      setLoadingLabel('');
    }
  };

  const handleClientInterventionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientText.trim()) return;
    const nowTime = new Date().toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const newEntry: TurnEntry = {
      id: `act${act}-client-${Date.now()}`,
      act,
      round,
      type: 'client',
      agentId: 'client',
      roleName: 'Клиент',
      clientText: clientText.trim(),
      clientAssumedRole,
      timestamp: nowTime,
    };

    onAddTurn(newEntry, round, false);
    setClientText('');
    setShowClientPanel(false);
  };

  const getNextButtonLabel = () => {
    if (nextPlan.nextActor === 'A') return `Ход: ${roleA}`;
    if (nextPlan.nextActor === 'B') return `Ход: ${roleB}`;
    if (nextPlan.nextActor === 'C') return 'Слово Расстановщику';
    return 'Завершить акт';
  };

  return (
    <main className="max-w-5xl mx-auto px-6 py-10">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-6 mb-8">
        <h1 className="text-3xl lg:text-4xl font-editorial font-semibold text-stone-900 dark:text-slate-100">
          {act === 1 ? 'Акт I. Цена и Ценность' : 'Акт II. Потенциал и Реальность'}
        </h1>

        <div className="flex flex-wrap items-center gap-3">
          {!isFinished && (
            <>
              <button
                type="button"
                onClick={handleNextStep}
                disabled={isLoading}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#9A3412] dark:bg-indigo-600 hover:bg-[#7C2D12] dark:hover:bg-indigo-500 rounded-xl transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-4 h-4 fill-current" />
                )}
                <span>{getNextButtonLabel()}</span>
              </button>

              <button
                type="button"
                onClick={handleRunCycle}
                disabled={isLoading}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-stone-800 dark:text-slate-200 bg-[#FFFDF9] dark:bg-[#1B1F2E] hover:bg-[#F3ECE0] dark:hover:bg-[#24293D] border border-[#DFD5C0] dark:border-slate-700 rounded-xl transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
              >
                <FastForward className="w-4 h-4 text-[#9A3412] dark:text-indigo-400" />
                <span>Проиграть раунд</span>
              </button>

              <button
                type="button"
                onClick={() => setShowClientPanel((prev) => !prev)}
                disabled={isLoading}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-stone-700 dark:text-slate-300 bg-[#EFE7D6] dark:bg-[#1B1F2E] hover:bg-[#E5DEC9] dark:hover:bg-[#24293D] border border-[#DFD5C0] dark:border-slate-700 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MessageSquarePlus className="w-4 h-4" />
                <span>Сказать реплику</span>
              </button>
            </>
          )}

          {(turns.length >= 2 || isFinished) && (
            <button
              type="button"
              onClick={onProceedNext}
              disabled={isLoading}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-stone-900 dark:bg-slate-700 hover:bg-stone-800 dark:hover:bg-slate-600 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{act === 1 ? 'К Акту II' : 'К разбору'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Visual Stage */}
      <SpatialStage
        roleA={roleA}
        roleB={roleB}
        latestA={latestA}
        latestB={latestB}
        round={round}
        maxRounds={MAX_ROUNDS_PER_ACT}
      />

      {isLoading && (
        <div className="mb-6 p-4 bg-[#FFFDF9] dark:bg-[#1B1F2E] border border-[#E5DEC9] dark:border-slate-800 rounded-xl flex items-center gap-3 text-base text-stone-700 dark:text-slate-200">
          <Loader2 className="w-5 h-5 animate-spin text-[#9A3412] dark:text-indigo-400" />
          <span>{loadingLabel || 'Обработка хода...'}</span>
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

      {/* Client Intervention Panel */}
      {showClientPanel && (
        <form
          onSubmit={handleClientInterventionSubmit}
          className="mb-8 bg-[#FFFDF9] dark:bg-[#1B1F2E] border border-[#DFD5C0] dark:border-slate-700 rounded-2xl p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <label
              htmlFor="client-intervention-input"
              className="text-base font-semibold text-stone-900 dark:text-slate-100"
            >
              Ваша реплика
            </label>

            <div className="flex items-center gap-1 p-1 bg-[#F3ECE0] dark:bg-[#131620] rounded-lg text-sm">
              <button
                type="button"
                onClick={() => setClientAssumedRole(null)}
                className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  clientAssumedRole === null
                    ? 'bg-[#FFFDF9] dark:bg-[#252A3C] text-stone-900 dark:text-slate-100 font-medium shadow-xs'
                    : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-200'
                }`}
              >
                От себя
              </button>
              <button
                type="button"
                onClick={() => setClientAssumedRole(roleA)}
                className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  clientAssumedRole === roleA
                    ? 'bg-[#FFFDF9] dark:bg-[#252A3C] text-stone-900 dark:text-slate-100 font-medium shadow-xs'
                    : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-200'
                }`}
              >
                С места «{roleA}»
              </button>
              <button
                type="button"
                onClick={() => setClientAssumedRole(roleB)}
                className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  clientAssumedRole === roleB
                    ? 'bg-[#FFFDF9] dark:bg-[#252A3C] text-stone-900 dark:text-slate-100 font-medium shadow-xs'
                    : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-200'
                }`}
              >
                С места «{roleB}»
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              id="client-intervention-input"
              type="text"
              value={clientText}
              onChange={(e) => setClientText(e.target.value)}
              placeholder={
                clientAssumedRole
                  ? `Реплика с места фигуры «${clientAssumedRole}»...`
                  : 'Ваш комментарий или вопрос фигурам...'
              }
              className="flex-1 px-4 py-3 text-base text-stone-900 dark:text-slate-100 placeholder:text-stone-400 dark:placeholder:text-slate-500 bg-[#FAF6EE] dark:bg-[#131620] border border-[#DFD5C0] dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#9A3412] dark:focus:ring-indigo-500"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#9A3412] dark:bg-indigo-600 hover:bg-[#7C2D12] dark:hover:bg-indigo-500 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Отправить</span>
            </button>
          </div>
        </form>
      )}

      {/* Dialogue Stream */}
      <section aria-label="Диалог в поле" className="space-y-4">
        {turns.length === 0 ? (
          <div className="bg-[#FFFDF9] dark:bg-[#1B1F2E] border border-[#E5DEC9] dark:border-slate-800 rounded-2xl p-10 text-center">
            <p className="text-xl font-editorial text-stone-800 dark:text-slate-100 mb-2">
              Фигуры «{roleA}» и «{roleB}» на сцене
            </p>
            <p className="text-base text-stone-600 dark:text-slate-400 max-w-md mx-auto mb-6">
              Запустите первый раунд, чтобы фигуры поделились своими чувствами, взглядом друг на
              друга и возникшим образом.
            </p>
            <button
              type="button"
              onClick={handleRunCycle}
              disabled={isLoading}
              className="inline-flex items-center gap-2.5 px-6 py-3 text-base font-semibold text-white bg-[#9A3412] dark:bg-indigo-600 hover:bg-[#7C2D12] dark:hover:bg-indigo-500 rounded-xl transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Начать диалог</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {turns.map((turn) => {
              if (turn.type === 'deputy' && turn.deputyData) {
                const d = turn.deputyData;
                const isA = turn.agentId === 'A';
                return (
                  <article
                    key={turn.id}
                    className="bg-[#FFFDF9] dark:bg-[#1B1F2E] border border-[#E5DEC9] dark:border-slate-800 rounded-2xl p-6 lg:p-7 transition-all"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <span
                        className={`font-semibold text-lg ${
                          isA
                            ? 'text-[#9A3412] dark:text-indigo-300'
                            : 'text-stone-800 dark:text-slate-200'
                        }`}
                      >
                        {turn.roleName}
                      </span>
                      <span className="text-sm text-stone-500 dark:text-slate-400">
                        {d.distance_to_partner} · {d.gaze}
                      </span>
                    </div>

                    <p className="text-xl lg:text-2xl font-editorial text-stone-900 dark:text-slate-100 leading-relaxed mb-4">
                      — {d.speech}
                    </p>

                    <div className="text-sm text-stone-600 dark:text-slate-300 bg-[#FAF6EE] dark:bg-[#141722] border border-[#E5DEC9] dark:border-slate-800 rounded-xl p-4 space-y-1.5">
                      <div>{d.posture_and_body}</div>
                      <div className="text-stone-700 dark:text-slate-300">
                        Образ: <span className="font-medium">«{d.metaphor_or_image}»</span> · Импульс:{' '}
                        {d.impulse}
                      </div>
                    </div>
                  </article>
                );
              }

              if (turn.type === 'facilitator' && turn.facilitatorData) {
                const f = turn.facilitatorData;
                return (
                  <article
                    key={turn.id}
                    className="bg-[#F3ECE0] dark:bg-[#222738] border border-[#DFD5C0] dark:border-slate-700 rounded-2xl p-6 lg:p-7"
                  >
                    <div className="text-sm font-semibold text-stone-800 dark:text-indigo-300 mb-2">
                      Расстановщик
                    </div>

                    <p className="text-base text-stone-600 dark:text-slate-300 italic mb-2.5">
                      {f.observation}
                    </p>
                    <p className="text-lg font-medium text-stone-900 dark:text-slate-100 leading-relaxed">
                      «{f.instruction}»
                    </p>
                  </article>
                );
              }

              if (turn.type === 'client') {
                return (
                  <article
                    key={turn.id}
                    className="bg-stone-900 dark:bg-slate-800 text-stone-100 dark:text-slate-100 rounded-2xl p-6"
                  >
                    <div className="text-sm text-stone-400 dark:text-slate-400 mb-1.5">
                      Клиент{' '}
                      {turn.clientAssumedRole ? `(с места «${turn.clientAssumedRole}»)` : ''}
                    </div>
                    <p className="text-lg leading-relaxed">— {turn.clientText}</p>
                  </article>
                );
              }

              return null;
            })}
          </div>
        )}

        {isFinished && (
          <div className="mt-6 p-6 bg-[#FFFDF9] dark:bg-[#1B1F2E] border border-[#DFD5C0] dark:border-slate-700 rounded-2xl flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-[#14532D] dark:text-emerald-400 shrink-0" />
              <div>
                <h3 className="text-lg font-semibold text-stone-900 dark:text-slate-100">
                  {act === 1 ? 'Первый акт завершён' : 'Второй акт завершён'}
                </h3>
                <p className="text-sm text-stone-600 dark:text-slate-400">
                  {act === 1
                    ? 'Можно переходить к паре Потенциал и Реальность.'
                    : 'Сессия завершена. Переходите к итоговому разбору.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onProceedNext}
              className="inline-flex items-center gap-2 px-6 py-3 text-base font-semibold text-white bg-[#9A3412] dark:bg-indigo-600 hover:bg-[#7C2D12] dark:hover:bg-indigo-500 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{act === 1 ? 'Перейти к Акту II' : 'Открыть разбор'}</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        )}
      </section>
    </main>
  );
};
