import { useState } from 'react';
import { Mic, MicOff, Sparkles, Send } from 'lucide-react';
import { useTileStore } from '../../../store/useTileStore';
import { applyNaturalLanguageEdit } from '../ai/sceneEditorAI';
import { useVoiceInput } from '../ai/useVoiceInput';

interface AIEditBarProps {
  onEditAction?: () => void;
}

export function AIEditBar({ onEditAction }: AIEditBarProps) {
  const tiles = useTileStore((s) => s.catalogue);
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const voice = useVoiceInput((transcript) => {
    setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
  });

  const applyEdit = (textToApply: string) => {
    const trimmed = textToApply.trim();
    if (!trimmed) return;
    onEditAction?.();
    const res = applyNaturalLanguageEdit(trimmed, tiles);
    setFeedback(res.summary);
    if (res.applied) {
      setInput('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    applyEdit(input);
  };

  const handleVoiceToggle = () => {
    if (voice.isListening) {
      const combined = voice.interimTranscript
        ? `${input} ${voice.interimTranscript}`.trim()
        : input.trim();
      voice.toggleListening();
      if (combined) {
        applyEdit(combined);
      }
    } else {
      onEditAction?.();
      voice.toggleListening();
    }
  };

  return (
    <div className="border-b border-[#E6E1D8] bg-[#F7F5F0]/95 px-4 py-2.5">
      <form onSubmit={handleSubmit} className="mx-auto flex max-w-4xl items-center gap-2.5">
        <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#D6B477]/60 bg-[#F5EBDD] px-2.5 py-1.5 text-xs font-semibold text-[#A96F32] shrink-0">
          <Sparkles className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Edit with AI</span>
        </div>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='Ask AI to edit (e.g., "Change floor tile to white marble", "Make lighting warmer", "Rotate floor tiles 90 degrees")'
          data-testid="ai-edit-input"
          className="flex-1 rounded-xl border border-[#E6E1D8] bg-[#FFFFFF] px-3.5 py-2 text-xs text-[#292B2D] placeholder:text-[#77746E]/70 focus:border-[#A96F32] focus:ring-2 focus:ring-[#D6B477]/40 focus:outline-none transition"
        />
        {voice.supported && (
          <button
            type="button"
            onClick={handleVoiceToggle}
            data-testid="ai-edit-voice-btn"
            title={voice.isListening ? 'Stop listening' : 'Speak edit command'}
            className={`inline-flex items-center justify-center rounded-xl border p-2 transition ${
              voice.isListening
                ? 'border-red-300 bg-red-50 text-red-600 animate-pulse'
                : 'border-[#E6E1D8] bg-[#FFFFFF] text-[#A96F32] hover:bg-[#F5EBDD] hover:border-[#D6B477]'
            }`}
          >
            {voice.isListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
          </button>
        )}
        <button
          type="submit"
          disabled={!input.trim()}
          data-testid="ai-edit-submit"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#A96F32] px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#8F5B25] disabled:opacity-45 transition"
        >
          <Send className="h-3 w-3" />
          Apply
        </button>
      </form>
      {(voice.error || feedback) && (
        <p
          className={`mx-auto mt-1 max-w-4xl text-[11px] ${voice.error ? 'text-red-600' : 'text-ink-muted'}`}
          data-testid="ai-edit-feedback"
        >
          {voice.error ?? feedback}
        </p>
      )}
    </div>
  );
}
