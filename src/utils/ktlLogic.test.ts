import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildIsolatedVisibleLog,
  calculateStageSeparation,
  distanceToPercentage,
  formatTranscriptMarkdown,
  getNextTurnAction,
  getRoleName,
  MAX_ROUNDS_PER_ACT,
  normalizeDeputyResponse,
  sanitizePsychologisms,
} from './ktlLogic';
import { TurnEntry } from '../types/ktl';

test('sanitizePsychologisms removes forbidden psychological jargon', () => {
  const input =
    'Я чувствую когнитивный диссонанс, сработал защитный механизм и детская травма, страдает самооценка и невроз.';
  const cleaned = sanitizePsychologisms(input);
  assert.equal(cleaned.toLowerCase().includes('когнитивный диссонанс'), false);
  assert.equal(cleaned.toLowerCase().includes('защитный механизм'), false);
  assert.equal(cleaned.toLowerCase().includes('травма'), false);
  assert.equal(cleaned.toLowerCase().includes('самооценка'), false);
  assert.equal(cleaned.toLowerCase().includes('невроз'), false);
});

test('normalizeDeputyResponse guarantees valid enum values for distance and gaze', () => {
  const normalized = normalizeDeputyResponse({
    distance_to_partner: 'далеко (3 м)',
    gaze: 'смотрит в потолок/окно',
    posture_and_body: 'Это проекция и триггер в плечах',
    metaphor_or_image: 'Старый маяк',
    impulse: 'Отойти к стене',
    speech: 'Не подходи ко мне.',
  });

  assert.equal(normalized.distance_to_partner, 'далеко (3 м)');
  assert.equal(normalized.gaze, 'смотрит в потолок/окно');
  assert.equal(normalized.posture_and_body.toLowerCase().includes('проекция'), false);
  assert.equal(normalized.posture_and_body.toLowerCase().includes('триггер'), false);
});

test('distanceToPercentage and calculateStageSeparation compute visual distance accurately', () => {
  assert.equal(distanceToPercentage('вплотную'), 16);
  assert.equal(distanceToPercentage('за углом / вне контакта'), 96);

  const stageClose = calculateStageSeparation('вплотную', 'вплотную');
  assert.equal(stageClose.contactState, 'intimate');

  const stageFar = calculateStageSeparation('далеко (3 м)', 'за углом / вне контакта');
  assert.equal(stageFar.contactState, 'disconnected');
});

test('getNextTurnAction orchestrates deputy alternation, facilitator interval, and max round limits', () => {
  const emptyTurns: TurnEntry[] = [];
  assert.equal(getNextTurnAction(emptyTurns, 1).nextActor, 'A');

  const sampleDeputyTurn = (agentId: 'A' | 'B', round: number): TurnEntry => ({
    id: `${agentId}-${round}`,
    act: 1,
    round,
    type: 'deputy',
    agentId,
    roleName: getRoleName(1, agentId),
    deputyData: {
      distance_to_partner: 'близко (1 м)',
      posture_and_body: 'Тяжесть в груди',
      gaze: 'отводит взгляд',
      metaphor_or_image: 'Камень',
      impulse: 'Отвернуться',
      speech: 'Мне тесно.',
    },
    timestamp: '12:00',
  });

  // After A speaks, B should speak
  const afterA = [sampleDeputyTurn('A', 1)];
  assert.equal(getNextTurnAction(afterA, 1).nextActor, 'B');

  // After A, B, A, B (4 deputy turns = 2 exchanges), Facilitator C should step in
  const afterTwoExchanges = [
    sampleDeputyTurn('A', 1),
    sampleDeputyTurn('B', 1),
    sampleDeputyTurn('A', 2),
    sampleDeputyTurn('B', 2),
  ];
  assert.equal(getNextTurnAction(afterTwoExchanges, 2).nextActor, 'C');

  // If facilitator says finish_act, nextActor is finish
  const withFinish: TurnEntry[] = [
    ...afterTwoExchanges,
    {
      id: 'fac-1',
      act: 1,
      round: 2,
      type: 'facilitator',
      agentId: 'C',
      roleName: 'Расстановщик',
      facilitatorData: {
        tension_level: 'resolved',
        observation: 'Напряжение спало, контакт установлен.',
        action_type: 'finish_act',
        target_role: 'both',
        instruction: 'Завершаем первый акт.',
      },
      timestamp: '12:05',
    },
  ];
  assert.equal(getNextTurnAction(withFinish, 2).nextActor, 'finish');

  // Hard limit of MAX_ROUNDS_PER_ACT
  assert.equal(
    getNextTurnAction(afterA, MAX_ROUNDS_PER_ACT + 1).nextActor,
    'finish'
  );
});

test('buildIsolatedVisibleLog includes only observable speech, body, and spatial markers', () => {
  const turns: TurnEntry[] = [
    {
      id: 't1',
      act: 1,
      round: 1,
      type: 'deputy',
      agentId: 'A',
      roleName: 'Цена',
      deputyData: {
        distance_to_partner: 'далеко (3 м)',
        posture_and_body: 'Сжаты челюсти',
        gaze: 'смотрит в упор',
        metaphor_or_image: 'Чугунная гиря',
        impulse: 'Скрестить руки',
        speech: 'Я плачу за каждый твой шаг.',
      },
      timestamp: '12:00',
    },
  ];

  const log = buildIsolatedVisibleLog(turns);
  assert.equal(log.includes('Фигура «Цена»'), true);
  assert.equal(log.includes('Чугунная гиря'), true);
  assert.equal(log.includes('Я плачу за каждый твой шаг.'), true);

  const md = formatTranscriptMarkdown('Хочу запустить свой проект', turns, []);
  assert.equal(md.includes('Хочу запустить свой проект'), true);
  assert.equal(md.includes('Чугунная гиря'), true);
});
