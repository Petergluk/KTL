import { GoogleGenAI, Type } from '@google/genai';
import {
  AnalystReport,
  DeputyResponse,
  FacilitatorResponse,
  KtlSettings,
  TurnEntry,
} from '../types/ktl';
import {
  buildIsolatedVisibleLog,
  getRoleName,
  normalizeDeputyResponse,
  sanitizePsychologisms,
} from './ktlLogic';
import {
  composeAnalystSystemPrompt,
  composeDeputySystemPrompt,
  composeFacilitatorSystemPrompt,
  DEFAULT_KTL_SETTINGS,
} from './defaultSettings';

function getBrowserAiClient(): GoogleGenAI | null {
  const envKey = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
  if (!envKey || envKey === 'MY_GEMINI_API_KEY' || envKey.trim() === '') {
    return null;
  }
  return new GoogleGenAI({ apiKey: envKey.trim() });
}

function extractMeaningfulNouns(clientContext: string): [string, string] {
  const stopWords = new Set([
    'двенадцать',
    'проектирую',
    'типовые',
    'крупном',
    'стабильный',
    'понятный',
    'последние',
    'полтора',
    'открываю',
    'рабочий',
    'вечерам',
    'вырезаю',
    'собираю',
    'старого',
    'акустические',
    'светильники',
    'чувствую',
    'говорят',
    'выстави',
    'перехватывает',
    'кажется',
    'повешу',
    'единственную',
    'очередную',
    'которые',
    'которой',
    'которого',
    'ничего',
    'просто',
    'сейчас',
    'только',
    'всегда',
    'большинство',
    'окружающих',
    'занимаясь',
    'пытаюсь',
  ]);
  const words = clientContext
    .replace(/[.,!?;:()«»"—-]/g, ' ')
    .split(/\s+/)
    .map((w) => w.toLowerCase())
    .filter((w) => w.length >= 5 && !stopWords.has(w));

  return [words[0] || 'дело', words[Math.min(3, words.length - 1)] || 'мастерская'];
}

export function generateContextualDeputyFallback(
  act: 1 | 2,
  agentId: 'A' | 'B',
  round: number,
  clientContext: string,
  turns: TurnEntry[]
): DeputyResponse {
  const [anchorWord1, anchorWord2] = extractMeaningfulNouns(clientContext);

  const lastFacilitator = [...turns]
    .reverse()
    .find((t) => t.type === 'facilitator' && t.facilitatorData);

  if (act === 1) {
    if (agentId === 'A') {
      if (round <= 1) {
        return {
          distance_to_partner: 'далеко (3 м)',
          posture_and_body:
            'Настороженность, лёгкая досада и собранность — чувство того, кто выходит на открытую площадь называть стоимость',
          gaze: 'отводит взгляд',
          metaphor_or_image: `Витрина с открытым ценником напротив мастерской («${anchorWord1}»)`,
          impulse: 'Отойти на шаг и проверить, готовы ли со мной вообще считаться',
          speech:
            'Когда то, что мы делаем, выносят наружу к людям, именно мне приходится называть цифру и выдерживать чужую оценку. А ты смотришь на меня так, будто я тебя предаю самим фактом продажи.',
        };
      }
      return {
        distance_to_partner: 'близко (1 м)',
        posture_and_body:
          'Спокойный интерес и достоинство, ушла суета и необходимость оправдываться',
        gaze: 'смотрит в упор',
        metaphor_or_image: `Честный мост между мастерской и людьми («${anchorWord2}»)`,
        impulse: 'Подойти ближе и подать руку на равных',
        speech: lastFacilitator
          ? 'Я не умаляю тебя, когда перевожу наш труд на язык обмена с людьми. Наоборот — я защищаю твой вес в мире, чтобы тебя не раздавали за бесценок.'
          : 'Мне важно знать, что за моей цифрой стоит твоя настоящая глубина — тогда мне легко и спокойно встречаться с любым покупателем.',
      };
    } else {
      if (round <= 1) {
        return {
          distance_to_partner: 'далеко (3 м)',
          posture_and_body:
            'Тихое, бережное вдохновение вперемешку с тревогой, что живое переживание сейчас сведут к ярлыку',
          gaze: 'смотрит в потолок/окно',
          metaphor_or_image: `Живая музыкальная фраза («${anchorWord2}»), которую страшно петь на шумном базаре`,
          impulse: 'Прикрыть своё дело от посторонних глаз, пока в нём есть живое чувство',
          speech:
            'Пока я делаю это сама по себе, внутри столько живого смысла и радости. Но как только появляешься ты со своей внешней оценкой и деньгами, мне начинает казаться, что меня сейчас взвесят и признают ненужной.',
        };
      }
      return {
        distance_to_partner: 'близко (1 м)',
        posture_and_body: 'Тёплая уверенность, любопытство и готовность быть видимой',
        gaze: 'смотрит в упор',
        metaphor_or_image: `Светящийся фонарь («${anchorWord2}»), который не гаснет от того, что на него смотрят люди`,
        impulse: 'Сделать шаг навстречу и спокойно посмотреть в глаза',
        speech:
          'Кажется, я зря боялась, что ты превратишь меня в пустую цифру. Если ты помогаешь мне выйти к людям и не терять при этом душу — давай попробуем быть в этом вместе.',
      };
    }
  } else {
    if (agentId === 'A') {
      if (round <= 1) {
        return {
          distance_to_partner: 'далеко (3 м)',
          posture_and_body:
            'Воодушевление, нетерпеливый азарт и одновременно страх оказаться запертым в тесных буднях',
          gaze: 'смотрит в потолок/окно',
          metaphor_or_image: `Шумный весенний поток («${anchorWord2}»), которому хочется сразу затопить всю долину`,
          impulse: 'Широко размахнуться и перескочить через мелкие шаги',
          speech:
            'Во мне столько замыслов и воздуха, что любая конкретная задача на сегодня кажется слишком маленькой. Я боюсь, что если соглашусь на одно простое дело, то потеряю весь свой размах.',
        };
      }
      return {
        distance_to_partner: 'близко (1 м)',
        posture_and_body:
          'Сфокусированный азарт, доверие и радость от того, что энергия нашла русло',
        gaze: 'смотрит в упор',
        metaphor_or_image: `Поток воды, который с удовольствием крутит мельничное колесо («${anchorWord1}»)`,
        impulse: 'Вложиться в одно конкретное дело прямо сейчас',
        speech:
          'Когда ты не требуешь от меня отказаться от моих замыслов, а просто предлагаешь одну живую форму на сегодня — мне вдруг становится очень интересно попробовать.',
      };
    } else {
      if (round <= 1) {
        return {
          distance_to_partner: 'далеко (3 м)',
          posture_and_body: 'Трезвое спокойствие, немного усталой иронии и желание ясности',
          gaze: 'смотрит в упор',
          metaphor_or_image: `Мастерская с рабочим столом, инструментами и часами на стене («${anchorWord1}»)`,
          impulse: 'Пригласить партнёра спуститься с облаков за рабочий стол',
          speech:
            'Я очень уважаю твой масштаб, но пока ты летаешь в ста замыслах одновременно, на моём столе не появляется ни одной живой вещи. Дай мне что-нибудь одно, что можно сделать руками сегодня.',
        };
      }
      return {
        distance_to_partner: 'близко (1 м)',
        posture_and_body: 'Тёплая устойчивость, живой отклик и готовность поддержать',
        gaze: 'смотрит в упор',
        metaphor_or_image: `Прочная и красивая оправа («${anchorWord2}»), в которой замысел становится видимым`,
        impulse: 'Придвинуть стул ближе и открыть чистый лист',
        speech:
          'Нам не нужно делать всё за один день. Отмерь мне одну живую порцию на пятнадцать минут — я помогу ей стать настоящей.',
      };
    }
  }
}

export function generateContextualFacilitatorFallback(
  act: 1 | 2,
  round: number,
  turns: TurnEntry[]
): FacilitatorResponse {
  const facilitatorCount = turns.filter((t) => t.type === 'facilitator').length;
  if (facilitatorCount >= 1 || round >= 4) {
    return {
      tension_level: 'resolved',
      observation:
        act === 1
          ? 'Между Ценой и Ценностью появилось взаимное уважение: Ценность больше не боится обесценивания при выходе к людям, а Цена ощущает за собой живой смысл.'
          : 'Потенциал и Реальность нашли общий язык: большой замысел увидел в конкретных шагах не клетку, а способ воплотиться.',
      action_type: 'finish_act',
      target_role: 'both',
      instruction:
        act === 1
          ? 'Побудьте немного в этом новом контакте. Первый акт завершён — переходим ко второй паре: Потенциал и Реальность.'
          : 'Между замыслом и реальным действием появился живой договор. Завершаем второй акт и переходим к итоговому разбору.',
    };
  }

  return {
    tension_level: 'shifting',
    observation:
      act === 1
        ? 'Ценность переживает, что при выходе на рынок и оценке деньгами её живое чувство пропадёт, а Цена чувствует себя одиноко на границе с внешним миром.'
        : 'Потенциал опасается потерять свой масштаб в повседневных рамках, а Реальность ждёт хотя бы одного посильного шага для старта.',
    action_type: 'resolving_phrase',
    target_role: 'A',
    instruction:
      act === 1
        ? 'Предложите Цене подойти на шаг ближе к Ценности и примерить фразу: «Когда я называю цену людям, я не продаю твою душу — я помогаю нашему делу занять достойное место в мире».'
        : 'Предложите Потенциалу посмотреть на Реальность и примерить слова: «Только через твои конкретные шаги меня вообще можно увидеть и потрогать».',
  };
}

export function generateContextualReportFallback(
  clientContext: string,
  act1Turns: TurnEntry[],
  act2Turns: TurnEntry[]
): AnalystReport {
  const firstA1 = act1Turns.find((t) => t.agentId === 'A')?.deputyData;
  const firstB1 = act1Turns.find((t) => t.agentId === 'B')?.deputyData;
  const firstA2 = act2Turns.find((t) => t.agentId === 'A')?.deputyData;
  const firstB2 = act2Turns.find((t) => t.agentId === 'B')?.deputyData;

  return {
    session_breakdown: {
      core_conflict_act1: `В паре «Цена ↔ Ценность» встретились внутреннее переживание смысла и внешняя оценка при обмене с людьми. Ценность (${firstB1?.metaphor_or_image || 'живое переживание'}) боялась, что как только дело выносится на продажу, оно теряет свою подлинность, а Цена (${firstA1?.metaphor_or_image || 'внешняя оценка'}) чувствовала, что её стыдятся, хотя именно она выстраивает мост к другим людям.`,
      core_conflict_act2: `Во втором акте «Потенциал ↔ Реальность» встретились масштаб замысла и конкретика повседневной практики. Потенциал (${firstA2?.metaphor_or_image || 'большой поток'}) переживал, что простые шаги сузят его размах, а Реальность (${firstB2?.metaphor_or_image || 'рабочая мастерская'}) ждала соразмерной задачи, которую можно воплотить сегодня.`,
      turning_points: [
        'Признание того, что внутреннее переживание Ценности не исчезает, когда у результата появляется внешняя Цена.',
        'Переход Цены из роли «холодного оценщика» в роль проводника, который помогает делу встретиться с людьми.',
        'Согласие Потенциала доверить Реальности одну небольшую порцию замысла без страха потерять свою свободу.',
      ],
      resolving_phrases: [
        'То, что дорого мне внутри, остаётся живым, даже когда люди снаружи платят за это деньги.',
        'Цена — это не приговор моей ценности, а способ вступить в честный обмен с другими людьми.',
        'Мне не нужно вмещать весь замысел в один день — достаточно одного живого шага на сегодня.',
      ],
      concrete_steps_15min: [
        'Посвятить 15 минут тому аспекту дела, в котором сильнее всего ощущается живое переживание ценности и собственного интереса.',
        'Выбрать один небольшой готовый фрагмент работы и спокойно обозначить для него внешнюю форму или цену для показа людям.',
      ],
    },
    case_article_markdown: [
      '## Когда внутреннее переживание встречается с внешним миром',
      '',
      `История началась с живого запроса: «${clientContext.slice(0, 220)}${clientContext.length > 220 ? '...' : ''}». В пространстве расстановки этот вопрос развернулся через две пары фигур: сначала Цена и Ценность, а затем — Потенциал и Реальность.`,
      '',
      '### Акт первый. Цена и Ценность',
      '',
      `На старте Цена и Ценность держались на расстоянии друг от друга. Ценность жила как тонкое внутреннее переживание того, что по-настоящему дорого и интересно (${firstB1?.metaphor_or_image || 'живая музыкальная фраза'}), и с тревогой смотрела на момент, когда это дело нужно выносить к людям и оценивать. Цена же (${firstA1?.metaphor_or_image || 'витрина на границе с миром'}) стояла на пороге внешнего обмена и чувствовала досаду от того, что её воспринимают как угрозу, хотя её задача — переводить сделанное во встречу с другими людьми. Когда обе фигуры увидели, что внешняя цена не отменяет внутреннего переживания ценности, между ними появилось спокойное доверие.`,
      '',
      '### Акт второй. Потенциал и Реальность',
      '',
      `Во втором акте на сцену вышли Потенциал и Реальность. Потенциал (${firstA2?.metaphor_or_image || 'весенний поток'}) был полон азарта и масштаба, но опасался тесноты будней. Реальность же (${firstB2?.metaphor_or_image || 'рабочий стол с часами'}) спокойно напомнила, что именно через конкретное время и простые действия замысел вообще становится видимым. Вместо спора о масштабах они договорились о малом, но живом шаге на сегодня.`,
    ].join('\n'),
  };
}

export async function requestTranscription(params: {
  audioBase64: string;
  mimeType: string;
  settings: KtlSettings;
}): Promise<string> {
  try {
    const res = await fetch('/api/ktl/transcribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = await res.json();
      if (data.transcript) return data.transcript;
    }
  } catch {
    // Fallback to browser SDK below (e.g. when hosted on static GitHub Pages)
  }

  const ai = getBrowserAiClient();
  if (!ai) {
    throw new Error(
      'На статическом хостинге (GitHub Pages) для расшифровки аудио задайте секрет VITE_GEMINI_API_KEY при сборке или введите запрос текстом.'
    );
  }

  const selectedModel =
    params.settings?.models?.transcription || DEFAULT_KTL_SETTINGS.models.transcription;

  const response = await ai.models.generateContent({
    model: selectedModel,
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: params.mimeType || 'audio/webm',
            data: params.audioBase64,
          },
        },
        {
          text: 'Расшифруй эту голосовую запись клиента о сложностях его творческой реализации на русском языке. Выведи только чистый связный текст речи клиента без лишних комментариев.',
        },
      ],
    },
  });

  return (response.text || '').trim();
}

export async function requestDeputyTurn(params: {
  act: 1 | 2;
  agentId: 'A' | 'B';
  round: number;
  clientContext: string;
  turns: TurnEntry[];
  act1Summary?: string;
  settings: KtlSettings;
}): Promise<DeputyResponse> {
  try {
    const res = await fetch('/api/ktl/deputy-turn', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = await res.json();
      if (data.deputy) return data.deputy;
    }
  } catch {
    // Fallback to browser SDK or contextual fallback when running on static GitHub Pages
  }

  const ai = getBrowserAiClient();
  if (!ai) {
    return normalizeDeputyResponse(
      generateContextualDeputyFallback(
        params.act,
        params.agentId,
        params.round,
        params.clientContext,
        params.turns
      )
    );
  }

  try {
    const roleName = getRoleName(params.act, params.agentId);
    const systemInstruction = composeDeputySystemPrompt(
      params.act,
      params.agentId,
      roleName,
      params.settings
    );
    const selectedModel =
      params.settings?.models?.deputies || DEFAULT_KTL_SETTINGS.models.deputies;
    const visibleLog = buildIsolatedVisibleLog(params.turns || []);

    const userPromptParts = [
      `ИСХОДНЫЙ ЗАПРОС КЛИЕНТА:\n"""\n${params.clientContext.trim()}\n"""`,
    ];

    if (params.act === 2 && params.act1Summary) {
      userPromptParts.push(
        `КРАТКИЙ ИТОГ АКТА 1 (вы сейчас в новой роли второго акта):\n"""\n${params.act1Summary}\n"""`
      );
    }

    userPromptParts.push(
      `ВИДИМЫЙ ЛОГ ТЕКУЩЕГО АКТА ${params.act} (реплики, дистанция, взгляды и предложения Расстановщика):\n"""\n${visibleLog}\n"""`,
      `Сейчас Раунд ${params.round}. Ваш ход в роли фигуры «${roleName}». Прислушайтесь к тому, какое чувство, образ и отклик рождаются у вашей фигуры в этой истории, и ответьте в формате JSON.`
    );

    const response = await ai.models.generateContent({
      model: selectedModel,
      contents: userPromptParts.join('\n\n'),
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            distance_to_partner: {
              type: Type.STRING,
              description:
                'Дистанция до фигуры напротив: "вплотную" | "близко (1 м)" | "далеко (3 м)" | "за углом / вне контакта"',
            },
            posture_and_body: {
              type: Type.STRING,
              description:
                'Живая эмоция, внутреннее переживание и самочувствие в роли (какое чувство сейчас возникает к себе, к делу клиента и к фигуре напротив)',
            },
            gaze: {
              type: Type.STRING,
              description:
                'Направление взгляда: "смотрит в упор" | "отводит взгляд" | "смотрит в потолок/окно" | "не видит фигуру"',
            },
            metaphor_or_image: {
              type: Type.STRING,
              description:
                'Спонтанный образ или метафора: на что вы сейчас похожи в этой истории или какая картина рождается из контекста клиента',
            },
            impulse: {
              type: Type.STRING,
              description:
                'Внутреннее желание или движение: что вам сейчас хочется сделать, сказать или изменить в контакте с партнёром',
            },
            speech: {
              type: Type.STRING,
              description:
                'Живая прямая реплика от первого лица (1–4 предложения естественным человеческим языком)',
            },
          },
          required: [
            'distance_to_partner',
            'posture_and_body',
            'gaze',
            'metaphor_or_image',
            'impulse',
            'speech',
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim()) as Partial<DeputyResponse>;
    return normalizeDeputyResponse(parsed);
  } catch {
    return normalizeDeputyResponse(
      generateContextualDeputyFallback(
        params.act,
        params.agentId,
        params.round,
        params.clientContext,
        params.turns
      )
    );
  }
}

export async function requestFacilitatorTurn(params: {
  act: 1 | 2;
  round: number;
  clientContext: string;
  turns: TurnEntry[];
  act1Summary?: string;
  settings: KtlSettings;
}): Promise<FacilitatorResponse> {
  try {
    const res = await fetch('/api/ktl/facilitator-turn', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = await res.json();
      if (data.facilitator) return data.facilitator;
    }
  } catch {
    // Fallback to browser SDK or contextual fallback on static GitHub Pages
  }

  const ai = getBrowserAiClient();
  if (!ai) {
    return generateContextualFacilitatorFallback(params.act, params.round, params.turns);
  }

  try {
    const systemInstruction = composeFacilitatorSystemPrompt(params.act, params.settings);
    const selectedModel =
      params.settings?.models?.facilitator || DEFAULT_KTL_SETTINGS.models.facilitator;
    const visibleLog = buildIsolatedVisibleLog(params.turns || []);

    const promptParts = [
      `ИСХОДНЫЙ ЗАПРОС КЛИЕНТА:\n"""\n${params.clientContext}\n"""`,
      params.act === 2 && params.act1Summary
        ? `КРАТКИЙ ИТОГ АКТА 1:\n"""\n${params.act1Summary}\n"""`
        : '',
      `ТЕКУЩИЙ РАУНД: ${params.round} (лимит акта — 8 раундов).`,
      `ВИДИМЫЙ ЛОГ СЦЕНЫ:\n"""\n${visibleLog}\n"""`,
      'Оцените динамику пары и предложите следующий шаг (или завершите акт, если сдвиг достигнут).',
    ]
      .filter(Boolean)
      .join('\n\n');

    const response = await ai.models.generateContent({
      model: selectedModel,
      contents: promptParts,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            tension_level: {
              type: Type.STRING,
              description: '"high" | "shifting" | "resolved"',
            },
            observation: {
              type: Type.STRING,
              description: 'Краткое наблюдение за динамикой пары (1–2 предложения)',
            },
            action_type: {
              type: Type.STRING,
              description:
                '"continue_dialogue" | "spatial_intervention" | "resolving_phrase" | "ask_client" | "finish_act"',
            },
            target_role: {
              type: Type.STRING,
              description: '"both" | "A" | "B" | "client"',
            },
            instruction: {
              type: Type.STRING,
              description:
                'Конкретная команда: пространственная интервенция, текст разрешающей фразы для повторения или вопрос клиенту',
            },
          },
          required: [
            'tension_level',
            'observation',
            'action_type',
            'target_role',
            'instruction',
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim()) as FacilitatorResponse;
    const validTensions = ['high', 'shifting', 'resolved'];
    const validActions = [
      'continue_dialogue',
      'spatial_intervention',
      'resolving_phrase',
      'ask_client',
      'finish_act',
    ];
    const validTargets = ['both', 'A', 'B', 'client'];

    return {
      tension_level: validTensions.includes(parsed.tension_level)
        ? parsed.tension_level
        : 'shifting',
      observation: sanitizePsychologisms(
        parsed.observation || 'Фигуры находятся в поиске новой дистанции.'
      ),
      action_type:
        params.round >= 8
          ? 'finish_act'
          : validActions.includes(parsed.action_type)
          ? parsed.action_type
          : 'spatial_intervention',
      target_role: validTargets.includes(parsed.target_role) ? parsed.target_role : 'both',
      instruction: sanitizePsychologisms(
        parsed.instruction || 'Посмотрите друг на друга и прислушайтесь, что меняется в вашем чувстве.'
      ),
    };
  } catch {
    return generateContextualFacilitatorFallback(params.act, params.round, params.turns);
  }
}

export async function requestFinalReport(params: {
  clientContext: string;
  act1Turns: TurnEntry[];
  act2Turns: TurnEntry[];
  act1Summary?: string;
  settings: KtlSettings;
}): Promise<AnalystReport> {
  try {
    const res = await fetch('/api/ktl/final-report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = await res.json();
      if (data.report) return data.report;
    }
  } catch {
    // Fallback to browser SDK or contextual fallback on static GitHub Pages
  }

  const ai = getBrowserAiClient();
  if (!ai) {
    return generateContextualReportFallback(
      params.clientContext,
      params.act1Turns,
      params.act2Turns
    );
  }

  try {
    const systemInstruction = composeAnalystSystemPrompt(params.settings);
    const selectedModel =
      params.settings?.models?.analyst || DEFAULT_KTL_SETTINGS.models.analyst;
    const logAct1 = buildIsolatedVisibleLog(params.act1Turns || []);
    const logAct2 = buildIsolatedVisibleLog(params.act2Turns || []);

    const prompt = [
      `ИСХОДНЫЙ ЗАПРОС КЛИЕНТА:\n"""\n${params.clientContext}\n"""`,
      `ЛОГ АКТА 1 (Цена и Ценность):\n"""\n${logAct1}\n"""`,
      params.act1Summary ? `КРАТКИЙ ИТОГ АКТА 1:\n"""\n${params.act1Summary}\n"""` : '',
      `ЛОГ АКТА 2 (Потенциал и Реальность):\n"""\n${logAct2}\n"""`,
      'Сгенерируйте полный аналитический разбор сессии и журнальную кейс-статью строго по схеме JSON.',
    ]
      .filter(Boolean)
      .join('\n\n');

    const response = await ai.models.generateContent({
      model: selectedModel,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            session_breakdown: {
              type: Type.OBJECT,
              properties: {
                core_conflict_act1: { type: Type.STRING },
                core_conflict_act2: { type: Type.STRING },
                turning_points: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                resolving_phrases: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                concrete_steps_15min: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: [
                'core_conflict_act1',
                'core_conflict_act2',
                'turning_points',
                'resolving_phrases',
                'concrete_steps_15min',
              ],
            },
            case_article_markdown: {
              type: Type.STRING,
              description:
                'Короткая кейс-статья в журнальном стиле в формате Markdown (действующие лица: Клиент, Цена, Ценность, Потенциал, Реальность)',
            },
          },
          required: ['session_breakdown', 'case_article_markdown'],
        },
      },
    });

    return JSON.parse((response.text || '{}').trim()) as AnalystReport;
  } catch {
    return generateContextualReportFallback(
      params.clientContext,
      params.act1Turns,
      params.act2Turns
    );
  }
}
