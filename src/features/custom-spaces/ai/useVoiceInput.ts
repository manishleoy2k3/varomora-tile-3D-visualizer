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
  const isManualStopRef = useRef<boolean>(false);
  const lastIndexRef = useRef<number>(-1);
  const supported = getSpeechRecognition() !== null;

  const stopListening = useCallback(() => {
    isManualStopRef.current = true;
    recognitionRef.current?.stop();
    setInterimTranscript('');
    setIsListening(false);
  }, []);

  const startListening = useCallback(() => {
    const SpeechRec = getSpeechRecognition();
    if (!SpeechRec) {
      setError('Voice input is not supported in this browser.');
      return;
    }

    setError(null);
    isManualStopRef.current = false;
    lastIndexRef.current = -1;
    const recognition = new SpeechRec();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-IN';

    recognition.onresult = (event: SpeechRecognitionEvent) => {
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
    };

    recognition.onerror = (event: Event & { error?: string }) => {
      if (event.error === 'no-speech' && !isManualStopRef.current) {
        // Ignore browser no-speech timeout when user is speaking slowly; onend will restart
        return;
      }
      isManualStopRef.current = true;
      setError(event.error === 'not-allowed' ? 'Microphone permission denied.' : 'Voice input error.');
      setIsListening(false);
    };

    recognition.onend = () => {
      if (!isManualStopRef.current) {
        lastIndexRef.current = -1;
        try {
          recognition.start();
          return;
        } catch {
          // Fall through to stop if restart fails
        }
      }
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
      isManualStopRef.current = true;
      recognitionRef.current?.abort();
    };
  }, []);

  return {
    supported,
    isListening,
    interimTranscript,
    error,
    toggleListening,
  };
}
