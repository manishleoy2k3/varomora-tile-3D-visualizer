import { useState } from 'react';
import { Mic, MicOff, Sparkles, Send } from 'lucide-react';
import { useTileStore } from '../../../store/useTileStore';
import { applyNaturalLanguageEdit } from '../ai/sceneEditorAI';
import { useVoiceInput } from '../ai/useVoiceInput';

export function AIEditBar() {
  const tiles = useTileStore((s) => s.catalogue);
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const voice = useVoiceInput((transcript) => {
    setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    const res = applyNaturalLanguageEdit(input.trim(), tiles);
    setFeedback(res.summary);
    if (res.applied) {
      setInput('');
    }
  };

  return (
    <div className="border-b border-border bg-surface-elevated/80 px-4 py-2">
      <form onSubmit={handleSubmit} className="mx-auto flex max-w-4xl items-center gap-2">
        <div className="flex items-center gap-1.5 text-xs font-medium text-amber-600 shrink-0">
          <Sparkles className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">AI Edit</span>
        </div>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='Ask AI to edit (e.g., "Change floor tile to white marble", "Make lighting warmer", "Rotate floor tiles 90 degrees")'
          data-testid="ai-edit-input"
          className="flex-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:border-amber-500 focus:outline-none"
        />
        {voice.supported && (
          <button
            type="button"
            onClick={voice.toggleListening}
            data-testid="ai-edit-voice-btn"
            title={voice.isListening ? 'Stop listening' : 'Speak edit command'}
            className={`inline-flex items-center justify-center rounded-lg border p-1.5 transition ${
              voice.isListening
                ? 'border-red-500 bg-red-500/15 text-red-600 animate-pulse'
                : 'border-border bg-surface text-ink hover:bg-surface-muted'
            }`}
          >
            {voice.isListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
          </button>
        )}
        <button
          type="submit"
          disabled={!input.trim()}
          data-testid="ai-edit-submit"
          className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-black hover:bg-amber-400 disabled:opacity-40"
        >
          <Send className="h-3 w-3" />
          Apply
        </button>
      </form>
      {feedback && (
        <p className="mx-auto mt-1 max-w-4xl text-[11px] text-ink-muted" data-testid="ai-edit-feedback">
          {feedback}
        </p>
      )}
    </div>
  );
}
