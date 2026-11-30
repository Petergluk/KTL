import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Loader2, ArrowRight, RotateCcw } from 'lucide-react';
import { KtlSettings } from '../types/ktl';
import { DEMO_PRESETS } from '../utils/presets';

interface IntakeScreenProps {
  clientContext: string;
  settings: KtlSettings;
  onChangeContext: (value: string) => void;
  onStartAct1: () => void;
}

export const IntakeScreen: React.FC<IntakeScreenProps> = ({
  clientContext,
  settings,
  onChangeContext,
  onStartAct1,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const handleStartRecording = async () => {
    setAudioError(null);
    setValidationError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size === 0) return;
        await transcribeAudioBlob(blob, recorder.mimeType || 'audio/webm');
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);

      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => {
          if (prev >= 600) {
            handleStopRecording();
            return 600;
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      setAudioError(
        'Не удалось получить доступ к микрофону. Проверьте разрешения браузера или введите текст вручную.'
      );
    }
  };

  const handleStopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const transcribeAudioBlob = async (blob: Blob, mimeType: string) => {
    setIsTranscribing(true);
    setAudioError(null);
    try {
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve, reject) => {
        reader.onloadend = () => {
          const result = reader.result as string;
          const base64 = result.split(',')[1] || '';
          resolve(base64);
        };
        reader.onerror = reject;
      });
      reader.readAsDataURL(blob);
      const audioBase64 = await base64Promise;

      const res = await fetch('/api/ktl/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audioBase64, mimeType, settings }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Не удалось расшифровать аудиозапись');
      }
      if (data.transcript) {
        const nextText = clientContext.trim()
          ? `${clientContext.trim()}\n\n${data.transcript}`
          : data.transcript;
        onChangeContext(nextText);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Ошибка расшифровки аудио';
      setAudioError(message);
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientContext || clientContext.trim().length < 15) {
      setValidationError(
        'Пожалуйста, напишите несколько предложений о вашей ситуации или выберите один из примеров ниже.'
      );
      return;
    }
    setValidationError(null);
    onStartAct1();
  };

  return (
    <main className="max-w-3xl mx-auto px-6 py-12 lg:py-16">
      <div className="mb-8">
        <h1 className="text-4xl lg:text-5xl font-editorial font-semibold text-stone-900 dark:text-slate-100 tracking-tight leading-tight">
          Расскажите о своих проблемах творческой реализации
        </h1>
        <p className="mt-4 text-lg text-stone-600 dark:text-slate-300 leading-relaxed">
          Опишите своими словами, где сейчас застревает энергия: между заработком и живым делом,
          между масштабом замысла и рутиной, или страхом показать работу людям.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-[#FFFDF9] dark:bg-[#1B1F2E] border border-[#E5DEC9] dark:border-slate-800 rounded-2xl p-6 lg:p-8 transition-colors"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <label
            htmlFor="client-context-input"
            className="text-base font-medium text-stone-800 dark:text-slate-200"
          >
            Ваш запрос
          </label>

          <div className="flex items-center gap-3">
            {!isRecording ? (
              <button
                type="button"
                onClick={handleStartRecording}
                disabled={isTranscribing}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-stone-800 dark:text-slate-200 bg-[#F3ECE0] dark:bg-[#252A3C] hover:bg-[#E5DEC9] dark:hover:bg-slate-700 border border-[#DFD5C0] dark:border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
              >
                <Mic className="w-4 h-4 text-[#9A3412] dark:text-indigo-400" />
                <span>Наговорить голосом</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStopRecording}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#9A3412] dark:bg-indigo-600 hover:bg-[#7C2D12] dark:hover:bg-indigo-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Square className="w-4 h-4 fill-current" />
                <span className="font-mono tabular-nums">
                  Остановить ({formatTimer(recordingSeconds)})
                </span>
              </button>
            )}

            {clientContext.trim().length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onChangeContext('');
                  setValidationError(null);
                }}
                aria-label="Очистить текст"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-sm text-stone-500 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-200 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Очистить</span>
              </button>
            )}
          </div>
        </div>

        {isTranscribing && (
          <div className="mb-4 p-4 bg-[#F3ECE0] dark:bg-[#252A3C] border border-[#DFD5C0] dark:border-slate-700 rounded-xl flex items-center gap-3 text-sm text-stone-700 dark:text-slate-200">
            <Loader2 className="w-4 h-4 animate-spin text-[#9A3412] dark:text-indigo-400" />
            <span>Расшифровка голосовой записи...</span>
          </div>
        )}

        {audioError && (
          <div
            role="alert"
            className="mb-4 p-4 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/80 rounded-xl text-sm text-amber-900 dark:text-amber-200"
          >
            {audioError}
          </div>
        )}

        <textarea
          id="client-context-input"
          rows={7}
          value={clientContext}
          onChange={(e) => {
            onChangeContext(e.target.value);
            if (validationError) setValidationError(null);
          }}
          placeholder="Опишите вашу ситуацию своими словами..."
          className="w-full p-4 text-lg text-stone-900 dark:text-slate-100 placeholder:text-stone-400 dark:placeholder:text-slate-500 bg-[#FAF6EE] dark:bg-[#131620] border border-[#DFD5C0] dark:border-slate-700/90 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#9A3412] dark:focus:ring-indigo-500 focus:border-transparent leading-relaxed resize-y transition-colors"
        />

        {validationError && (
          <p role="alert" className="mt-3 text-sm font-medium text-[#9A3412] dark:text-amber-400">
            {validationError}
          </p>
        )}

        <div className="mt-6 flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2.5 px-7 py-3.5 text-base font-semibold text-white bg-[#9A3412] dark:bg-indigo-600 hover:bg-[#7C2D12] dark:hover:bg-indigo-500 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Начать расстановку</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </form>

      {/* Clean, anonymous example requests */}
      <div className="mt-10">
        <div className="text-sm font-medium text-stone-500 dark:text-slate-400 mb-3">
          Примеры запросов
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {DEMO_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                onChangeContext(preset.clientContext);
                setValidationError(null);
              }}
              className="text-left p-4 bg-[#FFFDF9] dark:bg-[#1B1F2E] hover:bg-[#F3ECE0] dark:hover:bg-[#24293D] border border-[#E5DEC9] dark:border-slate-800 hover:border-[#D5CBB4] dark:hover:border-slate-700 rounded-xl transition-colors cursor-pointer"
            >
              <div className="text-base font-semibold text-stone-900 dark:text-slate-100 mb-1.5">
                {preset.title}
              </div>
              <p className="text-sm text-stone-600 dark:text-slate-400 leading-snug">
                {preset.subtitle}
              </p>
            </button>
          ))}
        </div>
      </div>
    </main>
  );
};
