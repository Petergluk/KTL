import {
  AnalystReport,
  DeputyResponse,
  DistanceType,
  FacilitatorResponse,
  GazeType,
  RoleName,
  TurnEntry,
} from '../types/ktl';

export const MAX_ROUNDS_PER_ACT = 8;

const FORBIDDEN_PSYCHOLOGISM_TERMS = [
  'проекция',
  'проекции',
  'невроз',
  'невроза',
  'триггер',
  'триггеры',
  'защитный механизм',
  'защитные механизмы',
  'самооценка',
  'самооценки',
  'травма',
  'травмы',
  'когнитивный диссонанс',
  'субличность',
];

const VALID_DISTANCES: DistanceType[] = [
  'вплотную',
  'близко (1 м)',
  'далеко (3 м)',
  'за углом / вне контакта',
];

const VALID_GAZES: GazeType[] = [
  'смотрит в упор',
  'отводит взгляд',
  'смотрит в потолок/окно',
  'не видит фигуру',
];

/**
 * Strips or replaces forbidden psychological jargon from deputy responses
 * to enforce pure somatic/spatial interoception rules.
 */
export function sanitizePsychologisms(text: string): string {
  if (!text) return '';
  let result = text;
  const replacements: Record<string, string> = {
    'когнитивный диссонанс': 'телесный разлад',
    'защитный механизм': 'глухой панцирь',
    'защитные механизмы': 'глухие заслоны',
    'проекция': 'тень',
    'проекции': 'тени',
    'невроз': 'зуд в теле',
    'невроза': 'внутреннего зуда',
    'триггер': 'укол',
    'триггеры': 'уколы',
    'самооценка': 'ощущение собственного веса',
    'самооценки': 'собственного веса',
    'травма': 'ссадина',
    'травмы': 'ссадины',
    'субличность': 'фигура',
  };

  for (const term of FORBIDDEN_PSYCHOLOGISM_TERMS) {
    const regex = new RegExp(term, 'gi');
    result = result.replace(regex, replacements[term.toLowerCase()] || 'напряжение');
  }
  return result;
}

export function normalizeDistance(raw: string): DistanceType {
  const lower = (raw || '').toLowerCase();
  if (lower.includes('вплотную')) return 'вплотную';
  if (lower.includes('за углом') || lower.includes('вне контакта')) return 'за углом / вне контакта';
  if (lower.includes('далеко') || lower.includes('3')) return 'далеко (3 м)';
  if (lower.includes('близко') || lower.includes('1')) return 'близко (1 м)';
  return VALID_DISTANCES.includes(raw as DistanceType) ? (raw as DistanceType) : 'близко (1 м)';
}

export function normalizeGaze(raw: string): GazeType {
  const lower = (raw || '').toLowerCase();
  if (lower.includes('упор')) return 'смотрит в упор';
  if (lower.includes('потолок') || lower.includes('окно')) return 'смотрит в потолок/окно';
  if (lower.includes('не видит')) return 'не видит фигуру';
  if (lower.includes('отводит')) return 'отводит взгляд';
  return VALID_GAZES.includes(raw as GazeType) ? (raw as GazeType) : 'отводит взгляд';
}

export function normalizeDeputyResponse(raw: Partial<DeputyResponse>): DeputyResponse {
  return {
    distance_to_partner: normalizeDistance(raw.distance_to_partner || 'близко (1 м)'),
    posture_and_body: sanitizePsychologisms(
      (raw.posture_and_body || 'Сидит напряжённо, плечи приподняты').trim()
    ),
    gaze: normalizeGaze(raw.gaze || 'отводит взгляд'),
    metaphor_or_image: sanitizePsychologisms(
      (raw.metaphor_or_image || 'Тяжёлый запертый сундук на сквозняке').trim()
    ),
    impulse: sanitizePsychologisms(
      (raw.impulse || 'Отодвинуться вместе со стулом на полшага назад').trim()
    ),
    speech: sanitizePsychologisms(
      (raw.speech || 'Мне здесь тесновато. Давай пока без резких движений.').trim()
    ),
  };
}

/**
 * Maps semantic distance strings to numeric percentage (0 to 100)
 * for the visual Spatial Distance & Gaze Stage indicator.
 */
export function distanceToPercentage(distance: DistanceType): number {
  switch (distance) {
    case 'вплотную':
      return 16;
    case 'близко (1 м)':
      return 38;
    case 'далеко (3 м)':
      return 72;
    case 'за углом / вне контакта':
      return 96;
    default:
      return 45;
  }
}

/**
 * Computes combined spatial gap between Figure A and Figure B on the stage (in % of track width).
 */
export function calculateStageSeparation(
  distA?: DistanceType,
  distB?: DistanceType
): {
  gapPercent: number;
  label: string;
  contactState: 'intimate' | 'near' | 'far' | 'disconnected';
} {
  const valA = distA ? distanceToPercentage(distA) : 38;
  const valB = distB ? distanceToPercentage(distB) : 38;
  const avg = Math.round((valA + valB) / 2);

  if (avg <= 22) {
    return {
      gapPercent: avg,
      label: 'Вплотную (сверхплотный контакт)',
      contactState: 'intimate',
    };
  }
  if (avg <= 48) {
    return {
      gapPercent: avg,
      label: 'Близкая дистанция (~1 м)',
      contactState: 'near',
    };
  }
  if (avg <= 80) {
    return {
      gapPercent: avg,
      label: 'Дальняя дистанция (~3 м)',
      contactState: 'far',
    };
  }
  return {
    gapPercent: avg,
    label: 'За углом / Вне прямого контакта',
    contactState: 'disconnected',
  };
}

/**
 * Determines which agent should act next in an act, or whether the act must conclude.
 */
export function getNextTurnAction(
  turns: TurnEntry[],
  currentRound: number,
  maxRounds: number = MAX_ROUNDS_PER_ACT
): {
  nextActor: 'A' | 'B' | 'C' | 'finish';
  reason: string;
} {
  const lastTurn = turns[turns.length - 1];
  if (
    lastTurn?.type === 'facilitator' &&
    lastTurn.facilitatorData?.action_type === 'finish_act'
  ) {
    return { nextActor: 'finish', reason: 'Расстановщик зафиксировал завершение акта' };
  }

  if (currentRound > maxRounds) {
    return { nextActor: 'finish', reason: `Достигнут лимит раундов (${maxRounds})` };
  }

  if (turns.length === 0) {
    return { nextActor: 'A', reason: 'Первичная настройка Фигуры А' };
  }

  // Count how many deputy exchanges happened since the last facilitator intervention
  let deputyTurnsSinceFacilitator = 0;
  for (let i = turns.length - 1; i >= 0; i--) {
    if (turns[i].type === 'facilitator') break;
    if (turns[i].type === 'deputy') deputyTurnsSinceFacilitator++;
  }

  // If 4 deputy turns (2 full exchanges A->B->A->B) occurred since last facilitator turn, call Agent C
  if (deputyTurnsSinceFacilitator >= 4) {
    return {
      nextActor: 'C',
      reason: 'После 2 обменов репликами включается Расстановщик',
    };
  }

  // Also after initial round 1 calibration (A and B both spoke once) and 1 more exchange, or if last facilitator specifically targeted A or B
  if (lastTurn.type === 'facilitator' && lastTurn.facilitatorData) {
    const target = lastTurn.facilitatorData.target_role;
    if (target === 'B') {
      return { nextActor: 'B', reason: 'Интервенция Расстановщика адресована Фигуре Б' };
    }
    return { nextActor: 'A', reason: 'Продолжение диалога после интервенции Расстановщика' };
  }

  // Alternate between A and B based on last deputy speaker
  for (let i = turns.length - 1; i >= 0; i--) {
    if (turns[i].type === 'deputy') {
      return turns[i].agentId === 'A'
        ? { nextActor: 'B', reason: 'Ответный ход Фигуры Б' }
        : { nextActor: 'A', reason: 'Ответный ход Фигуры А' };
    }
  }

  return { nextActor: 'A', reason: 'Ход Фигуры А' };
}

/**
 * Context Isolation Serializer:
 * Builds a pure, visible-only log of dialogue, spatial changes, and facilitator commands.
 * NEVER includes any system prompt or hidden reasoning of the opposite deputy.
 */
export function buildIsolatedVisibleLog(turns: TurnEntry[]): string {
  if (turns.length === 0) {
    return 'Сцена пуста. Вы входите в поле первым — прислушайтесь к тому, какое чувство и образ возникают у вашей роли.';
  }

  return turns
    .map((t, idx) => {
      if (t.type === 'deputy' && t.deputyData) {
        const d = t.deputyData;
        return [
          `[Ход ${idx + 1} | Фигура «${t.roleName}»]`,
          `  Дистанция: ${d.distance_to_partner} | Взгляд: ${d.gaze}`,
          `  Чувство и состояние: ${d.posture_and_body}`,
          `  Возникший образ: ${d.metaphor_or_image}`,
          `  Импульс: ${d.impulse}`,
          `  Прямая речь: «${d.speech}»`,
        ].join('\n');
      }
      if (t.type === 'facilitator' && t.facilitatorData) {
        const f = t.facilitatorData;
        return [
          `[Ход ${idx + 1} | Расстановщик (динамика: ${f.tension_level})]`,
          `  Наблюдение: ${f.observation}`,
          `  Интервенция (${f.action_type} → ${f.target_role}): «${f.instruction}»`,
        ].join('\n');
      }
      if (t.type === 'client') {
        const roleTag = t.clientAssumedRole
          ? `Клиент (с места фигуры «${t.clientAssumedRole}»)`
          : 'Клиент (реплика из зала)';
        return `[Ход ${idx + 1} | ${roleTag}]: «${t.clientText}»`;
      }
      return '';
    })
    .filter(Boolean)
    .join('\n\n');
}

/**
 * Summarizes Act 1 outcome to carry forward into Act 2 after clearing deputy role memory.
 */
export function summarizeAct1(turns: TurnEntry[]): string {
  if (turns.length === 0) return 'Акт 1 завершился без реплик.';
  const deputyTurns = turns.filter((t) => t.type === 'deputy' && t.deputyData);
  const firstA = deputyTurns.find((t) => t.agentId === 'A');
  const firstB = deputyTurns.find((t) => t.agentId === 'B');
  const lastA = [...deputyTurns].reverse().find((t) => t.agentId === 'A');
  const lastB = [...deputyTurns].reverse().find((t) => t.agentId === 'B');
  const lastFacilitator = [...turns]
    .reverse()
    .find((t) => t.type === 'facilitator' && t.facilitatorData);

  const parts: string[] = [];
  if (firstA?.deputyData && firstB?.deputyData) {
    parts.push(
      `В начале Акта 1 Цена находилась на дистанции «${firstA.deputyData.distance_to_partner}» (образ: ${firstA.deputyData.metaphor_or_image}), а Ценность — «${firstB.deputyData.distance_to_partner}» (образ: ${firstB.deputyData.metaphor_or_image}).`
    );
  }
  if (lastA?.deputyData && lastB?.deputyData) {
    parts.push(
      `К финалу Акта 1 Цена пришла к состоянию «${lastA.deputyData.posture_and_body}» с репликой: «${lastA.deputyData.speech}», а Ценность — к состоянию «${lastB.deputyData.posture_and_body}» с репликой: «${lastB.deputyData.speech}».`
    );
  }
  if (lastFacilitator?.facilitatorData) {
    parts.push(
      `Итоговое наблюдение Расстановщика: ${lastFacilitator.facilitatorData.observation}`
    );
  }
  return parts.join(' ');
}

/**
 * Formats the complete readable transcript in Markdown for Tab 2 & Markdown Export.
 */
export function formatTranscriptMarkdown(
  clientContext: string,
  act1Turns: TurnEntry[],
  act2Turns: TurnEntry[],
  act1Summary?: string
): string {
  const lines: string[] = [
    '# Полная стенограмма сессии «Нейрорасстановка КТЛ»',
    '',
    '## Запрос клиента',
    '',
    `> ${clientContext.trim()}`,
    '',
    '---',
    '',
    '## Акт I. Полярность «Цена и Ценность»',
    '',
  ];

  const renderTurn = (t: TurnEntry) => {
    if (t.type === 'deputy' && t.deputyData) {
      const d = t.deputyData;
      return [
        `### ${t.roleName} *(Раунд ${t.round})*`,
        `*(Дистанция: ${d.distance_to_partner} · Взгляд: ${d.gaze} · Чувство: ${d.posture_and_body} · Образ: ${d.metaphor_or_image} · Импульс: ${d.impulse})*`,
        '',
        `— ${d.speech}`,
        '',
      ].join('\n');
    }
    if (t.type === 'facilitator' && t.facilitatorData) {
      const f = t.facilitatorData;
      return [
        `> **Расстановщик** *(Напряжение: ${f.tension_level} · Интервенция: ${f.action_type})*`,
        `> *Наблюдение:* ${f.observation}`,
        `> *Команда:* «${f.instruction}»`,
        '',
      ].join('\n');
    }
    if (t.type === 'client') {
      const label = t.clientAssumedRole
        ? `**Клиент (с места фигуры «${t.clientAssumedRole}»)**`
        : '**Клиент (реплика)**';
      return `${label}: — ${t.clientText}\n`;
    }
    return '';
  };

  act1Turns.forEach((t) => lines.push(renderTurn(t)));

  if (act1Summary) {
    lines.push(`*Итог Акта I:* ${act1Summary}`, '');
  }

  lines.push('---', '', '## Акт II. Полярность «Потенциал и Реальность»', '');
  act2Turns.forEach((t) => lines.push(renderTurn(t)));

  return lines.join('\n');
}

/**
 * Formats the complete 3-part export bundle (Analysis, Transcript, Case Article) in Markdown.
 */
export function formatFullExportMarkdown(
  clientContext: string,
  act1Turns: TurnEntry[],
  act2Turns: TurnEntry[],
  act1Summary: string,
  report: AnalystReport | null
): string {
  const transcript = formatTranscriptMarkdown(clientContext, act1Turns, act2Turns, act1Summary);
  if (!report) return transcript;

  const b = report.session_breakdown;
  const breakdownMd = [
    '# Разбор сессии КТЛ',
    '',
    '## 1. Ядро конфликта: Цена ↔ Ценность',
    b.core_conflict_act1,
    '',
    '## 2. Ядро конфликта: Потенциал ↔ Реальность',
    b.core_conflict_act2,
    '',
    '## 3. Точки разворота сессии',
    ...b.turning_points.map((p) => `- ${p}`),
    '',
    '## 4. Разрешающие фразы',
    ...b.resolving_phrases.map((p) => `- «${p}»`),
    '',
    '## 5. Приземлённые шаги на 15 минут',
    ...b.concrete_steps_15min.map((p, idx) => `${idx + 1}. ${p}`),
    '',
    '---',
    '',
    '# Кейс-статья (Репортаж из лаборатории)',
    '',
    report.case_article_markdown,
    '',
    '---',
    '',
    transcript,
  ];

  return breakdownMd.join('\n');
}

export function getRoleName(act: 1 | 2, agentId: 'A' | 'B'): RoleName {
  if (act === 1) {
    return agentId === 'A' ? 'Цена' : 'Ценность';
  }
  return agentId === 'A' ? 'Потенциал' : 'Реальность';
}
