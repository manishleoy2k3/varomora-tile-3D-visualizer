import { useCallback, useEffect, useRef, useState } from 'react';
import { normalizeVoiceTranscript } from './voiceNormalizer';

interface SpeechRecognitionAlternative {
  transcript: string;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  0: SpeechRecognitionAlternative;
}

interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResult>;
}

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: Event & { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognition(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function useVoiceInput(onTranscript: (text: string) => void) {
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const silenceTimerRef = useRef<number | null>(null);
  const lastIndexRef = useRef<number>(-1);
  const supported = getSpeechRecognition() !== null;

  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const stopListening = useCallback(() => {
    clearSilenceTimer();
    recognitionRef.current?.stop();
    setInterimTranscript('');
    setIsListening(false);
  }, [clearSilenceTimer]);

  const startListening = useCallback(() => {
    const SpeechRec = getSpeechRecognition();
    if (!SpeechRec) {
      setError('Voice input is not supported in this browser.');
      return;
    }

    setError(null);
    lastIndexRef.current = -1;
    const recognition = new SpeechRec();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-IN';

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      clearSilenceTimer();
      let finalTranscript = '';
      let currentInterim = '';
      for (let i = Math.max(event.resultIndex, lastIndexRef.current + 1); i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) {
          finalTranscript += res[0].transcript;
          lastIndexRef.current = i;
        } else {
          currentInterim += res[0].transcript;
        }
      }
      setInterimTranscript(currentInterim.trim() ? normalizeVoiceTranscript(currentInterim) : '');
      if (finalTranscript.trim()) {
        const normalized = normalizeVoiceTranscript(finalTranscript);
        if (normalized) {
          onTranscript(normalized);
        }
      }
      // Auto-stop after 4s of silence so the user doesn't have to click Stop
      silenceTimerRef.current = window.setTimeout(() => {
        recognition.stop();
        setInterimTranscript('');
        setIsListening(false);
      }, 4000);
    };

    recognition.onerror = (event: Event & { error?: string }) => {
      setError(event.error === 'not-allowed' ? 'Microphone permission denied.' : 'Voice input error.');
      setIsListening(false);
    };

    recognition.onend = () => {
      setInterimTranscript('');
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  }, [onTranscript]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  useEffect(() => {
    return () => {
      clearSilenceTimer();
      recognitionRef.current?.abort();
    };
  }, [clearSilenceTimer]);

  return {
    supported,
    isListening,
    error,
    toggleListening,
  };
}
