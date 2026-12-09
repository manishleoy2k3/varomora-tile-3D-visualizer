import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Edit3,
  Layers,
  Loader2,
  Mic,
  MicOff,
  Package,
  Ruler,
  Save,
  ShieldCheck,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { useTileStore } from '../../../store/useTileStore';
import { useCustomSpaceStore } from '../store/useCustomSpaceStore';
import type { MeasurementUnit, SpaceCategory } from '../types';
import { extractDesignRequirements } from '../ai/requirementExtractor';
import { applyAISceneSpecToStore, planAIScene, type PlannedAIDesign } from '../ai/scenePlanner';
import type { AIDesignRequirements } from '../ai/types';
import { useVoiceInput } from '../ai/useVoiceInput';

interface DesignWithAIModalProps {
  open: boolean;
  onClose: () => void;
}

interface ExampleCardItem {
  title: string;
  subtitle: string;
  image: string;
  prompt: string;
}

const EXAMPLE_CARDS: ExampleCardItem[] = [
  {
    title: 'Luxury Bathroom',
    subtitle: 'Beige marble · Gold fittings · Spa-inspired',
    image: '/rooms/bathroom.jpg',
    prompt:
      'Create a 10 × 8 ft luxury bathroom with a 9 ft ceiling. Use beige marble-look tiles on the floor, light marble tiles on three walls, and a dark marble feature wall behind the vanity. Add a glass shower enclosure, floating vanity, wall-mounted commode, large mirror and brushed-gold fittings. Give the bathroom a premium five-star hotel appearance with warm lighting.',
  },
  {
    title: 'Modern Bedroom',
    subtitle: 'Warm wood · Premium finishes · Soft lighting',
    image: '/rooms/bedroom.jpg',
    prompt: 'Design a 12 × 10 ft modern bedroom with wooden flooring and warm lighting.',
  },
  {
    title: 'Premium Living Room',
    subtitle: 'Large-format marble · Contemporary furniture',
    image: '/rooms/living.jpg',
    prompt: 'Create a 16 × 14 ft premium living room with marble flooring and soft daylight.',
  },
  {
    title: 'Modular Kitchen',
    subtitle: 'Modern cabinetry · Stylish backsplash',
    image: '/rooms/kitchen.jpg',
    prompt: 'Design a 10 × 9 ft modular kitchen with a dark tile backsplash.',
  },
  {
    title: 'Modern House Elevation',
    subtitle: 'Stone cladding · Contemporary facade',
    image: '/rooms/elevation.jpg',
    prompt: 'Create a 20 × 12 ft modern house elevation with stone cladding.',
  },
  {
    title: 'Covered Parking',
    subtitle: 'Durable flooring · Modern lighting',
    image: '/rooms/parking.jpg',
    prompt: 'Design a 18 × 10 ft covered parking area with matte anti-skid tiles.',
  },
];

const SPACE_OPTIONS: { value: SpaceCategory; label: string }[] = [
  { value: 'bathroom', label: 'Bathroom' },
  { value: 'bedroom', label: 'Bedroom' },
  { value: 'living', label: 'Living Room' },
  { value: 'kitchen', label: 'Kitchen' },
  { value: 'elevation', label: 'Elevation' },
  { value: 'parking', label: 'Parking' },
  { value: 'balcony', label: 'Balcony / Terrace' },
  { value: 'office', label: 'Office' },
];

const UNIT_LABELS: Record<MeasurementUnit, string> = {
  ft_in: 'ft',
  m: 'm',
  cm: 'cm',
  mm: 'mm',
  in: 'in',
};

export function DesignWithAIModal({ open, onClose }: DesignWithAIModalProps) {
  const tiles = useTileStore((s) => s.catalogue);
  const libraryAssets = useCustomSpaceStore((s) => s.assetLibrary);
  const loadLibrary = useCustomSpaceStore((s) => s.loadAssetLibrary);

  const [mode, setMode] = useState<'describe' | 'dimensions'>('describe');
  const [prompt, setPrompt] = useState('');
  const [spaceType, setSpaceType] = useState<SpaceCategory>('bathroom');
  const [lengthInput, setLengthInput] = useState('10');
  const [widthInput, setWidthInput] = useState('8');
  const [heightInput, setHeightInput] = useState('9');
  const [unit, setUnit] = useState<MeasurementUnit>('ft_in');

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [clarificationMsg, setClarificationMsg] = useState<string | null>(null);
  const [requirements] = useState<AIDesignRequirements | null>(null);
  const [plannedDesign, setPlannedDesign] = useState<PlannedAIDesign | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const voice = useVoiceInput((transcript) => {
    setPrompt((prev) => (prev ? `${prev} ${transcript}` : transcript));
  });

  if (!open) return null;

  const handleAnalyze = async (promptOverride?: string) => {
    if (isAnalyzing) return;
    setIsAnalyzing(true);
    setErrorMsg(null);
    setClarificationMsg(null);

    try {
      if (!libraryAssets.length) {
        await loadLibrary();
      }
      const latestAssets = useCustomSpaceStore.getState().assetLibrary;
      const activePrompt = (promptOverride ?? prompt).trim();

      const overrides =
        mode === 'dimensions'
          ? {
              spaceType,
              length: parseFloat(lengthInput) || undefined,
              width: parseFloat(widthInput) || undefined,
              height: parseFloat(heightInput) || undefined,
              unit,
            }
          : undefined;

      const req = extractDesignRequirements(activePrompt || `${spaceType} design`, overrides);

      if (req.missingRequired.includes('dimensions')) {
        setClarificationMsg(
          `I can create this ${req.designStyle} ${req.spaceType}. What dimensions (length × width) should I use? You can include them in your prompt (e.g. "10 x 8 ft") or switch to "Enter Dimensions First".`
        );
        return;
      }

      const planned = planAIScene(req, tiles, latestAssets);
      const result = applyAISceneSpecToStore(planned.spec, tiles, latestAssets);
      if (!result.success) {
        setErrorMsg(result.errors.join(' '));
        return;
      }
      onClose();
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleVoiceToggle = () => {
    if (voice.isListening) {
      const combinedPrompt = voice.interimTranscript
        ? `${prompt} ${voice.interimTranscript}`.trim()
        : prompt.trim();
      if (voice.interimTranscript) {
        setPrompt(combinedPrompt);
      }
      voice.toggleListening();
      if (combinedPrompt || mode === 'dimensions') {
        void handleAnalyze(combinedPrompt);
      }
    } else {
      voice.toggleListening();
    }
  };

  const handleSelectTileAlternative = (
    surfaceType: 'floor' | 'wall' | 'feature-wall',
    productId: string
  ) => {
    if (!plannedDesign) return;
    const updatedSurfaces = plannedDesign.spec.surfaces.map((s) =>
      s.surfaceType === surfaceType ? { ...s, productId } : s
    );
    setPlannedDesign({
      ...plannedDesign,
      spec: {
        ...plannedDesign.spec,
        surfaces: updatedSurfaces,
      },
    });
  };

  const handleGenerateRoom = () => {
    if (!plannedDesign) return;
    const latestAssets = useCustomSpaceStore.getState().assetLibrary;
    const result = applyAISceneSpecToStore(plannedDesign.spec, tiles, latestAssets);
    if (!result.success) {
      setErrorMsg(result.errors.join(' '));
      return;
    }
    onClose();
  };

  const isGenerateDisabled = isAnalyzing || (!prompt.trim() && mode === 'describe');

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#292B2D]/35 backdrop-blur-sm sm:p-4 md:p-6 motion-safe:transition-opacity"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-studio-title"
    >
      <div
        style={{ fontFamily: 'var(--ai-font-studio)' }}
        className="relative flex flex-col w-full h-[100dvh] sm:h-auto sm:max-h-[90vh] max-w-4xl overflow-hidden sm:rounded-[22px] border border-[#E6E1D8] bg-[#FFFFFF] text-[#292B2D] shadow-[0_24px_60px_-15px_rgba(41,43,45,0.18)]"
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between border-b border-[#E6E1D8] bg-[#FFFFFF] px-5 py-4 sm:px-7 sm:py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D6B477]/50 bg-[#F5EBDD] text-[#A96F32]">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="ai-studio-title" className="text-[16px] font-semibold tracking-tight text-[#292B2D]">
                Design with AI
              </h2>
              <p className="text-[12px] text-[#77746E]">
                Varmora 3D Room Design Assistant
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            title="Close Design with AI"
            aria-label="Close Design with AI"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-[#77746E] hover:bg-[#F0EDE6] hover:text-[#292B2D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A96F32] transition-colors"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-7 sm:py-7 space-y-6 bg-[#FFFFFF]">
          {!plannedDesign ? (
            <>
              {/* Welcome Section */}
              <div className="space-y-2 max-w-2xl">
                <h1 className="text-[24px] sm:text-[30px] font-semibold leading-[1.2] tracking-tight text-[#292B2D]">
                  Imagine your space. We&apos;ll bring it to life.
                </h1>
                <p className="text-[14px] sm:text-[15px] leading-relaxed text-[#77746E]">
                  Describe your dream interior and let AI transform your ideas into a beautiful,
                  fully editable 3D experience using the Varmora tile collection and interior asset
                  library.
                </p>
              </div>

              {/* Input Mode Selector (Segmented Control) */}
              <div
                role="tablist"
                aria-label="Design input mode"
                className="inline-flex w-full sm:w-auto rounded-xl border border-[#E6E1D8] bg-[#F0EDE6] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'describe'}
                  onClick={() => setMode('describe')}
                  className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-[10px] px-4 py-2.5 min-h-[40px] text-[13px] sm:text-[14px] font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A96F32] ${
                    mode === 'describe'
                      ? 'bg-[#FFFFFF] text-[#292B2D] shadow-sm ring-1 ring-[#D6B477]/60'
                      : 'text-[#77746E] hover:text-[#292B2D]'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full transition-colors ${
                      mode === 'describe' ? 'bg-[#A96F32]' : 'bg-transparent'
                    }`}
                    aria-hidden="true"
                  />
                  Describe Your Room
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'dimensions'}
                  onClick={() => setMode('dimensions')}
                  className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-[10px] px-4 py-2.5 min-h-[40px] text-[13px] sm:text-[14px] font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A96F32] ${
                    mode === 'dimensions'
                      ? 'bg-[#FFFFFF] text-[#292B2D] shadow-sm ring-1 ring-[#D6B477]/60'
                      : 'text-[#77746E] hover:text-[#292B2D]'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full transition-colors ${
                      mode === 'dimensions' ? 'bg-[#A96F32]' : 'bg-transparent'
                    }`}
                    aria-hidden="true"
                  />
                  Enter Dimensions First
                </button>
              </div>

              {/* Dimensions-First Mode */}
              {mode === 'dimensions' && (
                <div className="rounded-2xl border border-[#E6E1D8] bg-[#F7F5F0] p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[#292B2D] flex items-center gap-1.5">
                      <Ruler className="h-4 w-4 text-[#A96F32]" aria-hidden="true" />
                      Room Specifications
                    </span>
                    <span className="inline-flex items-center rounded-full border border-[#D6B477]/50 bg-[#F5EBDD] px-2.5 py-0.5 text-[12px] font-medium text-[#A96F32]">
                      {lengthInput || '0'} × {widthInput || '0'} × {heightInput || '0'}{' '}
                      {UNIT_LABELS[unit]}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    <div className="col-span-2 sm:col-span-1">
                      <label
                        htmlFor="ai-room-type"
                        className="block text-[12px] font-medium text-[#77746E] mb-1.5"
                      >
                        Room Type
                      </label>
                      <select
                        id="ai-room-type"
                        value={spaceType}
                        onChange={(e) => setSpaceType(e.target.value as SpaceCategory)}
                        className="w-full min-h-[42px] rounded-xl border border-[#E6E1D8] bg-[#FFFFFF] px-3 py-2 text-[14px] text-[#292B2D] focus:border-[#A96F32] focus:ring-2 focus:ring-[#D6B477]/40 focus:outline-none transition"
                      >
                        {SPACE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="ai-room-length"
                        className="block text-[12px] font-medium text-[#77746E] mb-1.5"
                      >
                        Length
                      </label>
                      <input
                        id="ai-room-length"
                        type="number"
                        min="1"
                        step="0.5"
                        value={lengthInput}
                        onChange={(e) => setLengthInput(e.target.value)}
                        className="w-full min-h-[42px] rounded-xl border border-[#E6E1D8] bg-[#FFFFFF] px-3 py-2 text-[14px] text-[#292B2D] focus:border-[#A96F32] focus:ring-2 focus:ring-[#D6B477]/40 focus:outline-none transition"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="ai-room-width"
                        className="block text-[12px] font-medium text-[#77746E] mb-1.5"
                      >
                        Width
                      </label>
                      <input
                        id="ai-room-width"
                        type="number"
                        min="1"
                        step="0.5"
                        value={widthInput}
                        onChange={(e) => setWidthInput(e.target.value)}
                        className="w-full min-h-[42px] rounded-xl border border-[#E6E1D8] bg-[#FFFFFF] px-3 py-2 text-[14px] text-[#292B2D] focus:border-[#A96F32] focus:ring-2 focus:ring-[#D6B477]/40 focus:outline-none transition"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="ai-room-height"
                        className="block text-[12px] font-medium text-[#77746E] mb-1.5"
                      >
                        Height
                      </label>
                      <input
                        id="ai-room-height"
                        type="number"
                        min="1"
                        step="0.5"
                        value={heightInput}
                        onChange={(e) => setHeightInput(e.target.value)}
                        className="w-full min-h-[42px] rounded-xl border border-[#E6E1D8] bg-[#FFFFFF] px-3 py-2 text-[14px] text-[#292B2D] focus:border-[#A96F32] focus:ring-2 focus:ring-[#D6B477]/40 focus:outline-none transition"
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <label
                        htmlFor="ai-room-unit"
                        className="block text-[12px] font-medium text-[#77746E] mb-1.5"
                      >
                        Unit
                      </label>
                      <select
                        id="ai-room-unit"
                        value={unit}
                        onChange={(e) => setUnit(e.target.value as MeasurementUnit)}
                        className="w-full min-h-[42px] rounded-xl border border-[#E6E1D8] bg-[#FFFFFF] px-3 py-2 text-[14px] text-[#292B2D] focus:border-[#A96F32] focus:ring-2 focus:ring-[#D6B477]/40 focus:outline-none transition"
                      >
                        <option value="ft_in">Feet (ft)</option>
                        <option value="m">Meters (m)</option>
                        <option value="cm">Centimeters (cm)</option>
                        <option value="in">Inches (in)</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Main Prompt Input */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <label
                      htmlFor="ai-dream-prompt"
                      className="block text-[15px] font-semibold text-[#292B2D]"
                    >
                      Describe your dream space
                    </label>
                    <p className="text-[13px] text-[#77746E] mt-0.5">
                      Tell us about the room, tiles, furniture, fittings and lighting you want.
                    </p>
                  </div>
                  {voice.supported && (
                    <button
                      type="button"
                      onClick={handleVoiceToggle}
                      data-testid="ai-voice-input-btn"
                      aria-pressed={voice.isListening}
                      className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 min-h-[40px] text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A96F32] ${
                        voice.isListening
                          ? 'border-red-300 bg-red-50 text-red-700 motion-safe:animate-pulse'
                          : 'border-[#E6E1D8] bg-[#F7F5F0] text-[#292B2D] hover:bg-[#F5EBDD] hover:border-[#D6B477]'
                      }`}
                    >
                      {voice.isListening ? (
                        <>
                          <MicOff className="h-4 w-4 text-red-600" aria-hidden="true" />
                          <span>Listening... (Stop)</span>
                        </>
                      ) : (
                        <>
                          <Mic className="h-4 w-4 text-[#A96F32]" aria-hidden="true" />
                          <span>Voice input</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                <div className="relative">
                  <textarea
                    id="ai-dream-prompt"
                    rows={4}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="e.g., Create a 10 × 8 ft luxury bathroom with a 9 ft ceiling. Use beige marble-look tiles on the floor, light marble tiles on three walls, and a dark marble feature wall behind the vanity..."
                    className="w-full min-h-[124px] rounded-[15px] border border-[#E6E1D8] bg-[#FFFFFF] px-4 pt-3.5 pb-8 text-[15px] sm:text-[16px] leading-relaxed text-[#292B2D] placeholder:text-[#77746E]/65 hover:border-[#D6B477] focus:border-[#A96F32] focus:ring-2 focus:ring-[#D6B477]/45 focus:outline-none transition"
                  />
                  <div className="pointer-events-none absolute bottom-2.5 right-3.5 text-[12px] text-[#77746E]">
                    {prompt.length} / 2000 characters
                  </div>
                </div>

                {voice.isListening && voice.interimTranscript && (
                  <p className="text-[12px] text-[#A96F32] italic flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#A96F32] animate-pulse" aria-hidden="true" />
                    Hearing: &ldquo;{voice.interimTranscript}&rdquo;
                  </p>
                )}

                {voice.error && (
                  <p className="text-[12px] text-red-700 flex items-center gap-1.5" role="alert">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {voice.error}
                  </p>
                )}
              </div>

              {/* Clarification / Error States */}
              {clarificationMsg && (
                <div
                  role="status"
                  className="flex items-start gap-3 rounded-2xl border border-[#D6B477] bg-[#F5EBDD] p-4 text-[#292B2D]"
                >
                  <AlertCircle className="h-5 w-5 shrink-0 text-[#A96F32] mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-[14px] font-semibold">Clarification Needed</p>
                    <p className="text-[13px] text-[#77746E] mt-1 leading-relaxed">
                      {clarificationMsg}
                    </p>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-[13px] text-red-800"
                >
                  <AlertCircle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" aria-hidden="true" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Example Prompt Cards */}
              <div className="space-y-3">
                <h3 className="text-[14px] sm:text-[15px] font-semibold text-[#292B2D]">
                  Need inspiration? Start with an example
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {EXAMPLE_CARDS.map((card) => (
                    <button
                      key={card.title}
                      type="button"
                      onClick={() => setPrompt(card.prompt)}
                      className="group flex items-center gap-3.5 rounded-2xl border border-[#E6E1D8] bg-[#FFFFFF] p-2.5 text-left hover:border-[#D6B477] hover:bg-[#F7F5F0] hover:shadow-[0_6px_20px_-8px_rgba(169,111,50,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A96F32] transition-all"
                    >
                      <img
                        src={card.image}
                        alt={card.title}
                        loading="lazy"
                        className="h-14 w-16 sm:h-16 sm:w-20 rounded-xl object-cover shrink-0 bg-[#F0EDE6]"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[14px] font-semibold text-[#292B2D] truncate">
                          {card.title}
                        </p>
                        <p className="text-[12px] text-[#77746E] truncate mt-0.5">
                          {card.subtitle}
                        </p>
                      </div>
                      <ArrowRight
                        className="h-4 w-4 shrink-0 text-[#77746E] group-hover:text-[#A96F32] group-hover:translate-x-0.5 transition-all mr-1"
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Desktop CTA & Trust Indicators */}
              <div className="hidden sm:flex flex-col gap-3 pt-2 border-t border-[#E6E1D8]">
                <div className="flex items-center justify-between gap-4 pt-3">
                  <div className="space-y-1.5">
                    <p className="text-[13px] font-medium text-[#292B2D]">
                      Your design will be fully editable in the Varmora 3D Studio.
                    </p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-[#77746E]">
                      <span className="inline-flex items-center gap-1.5">
                        <Layers className="h-3.5 w-3.5 text-[#A96F32]" aria-hidden="true" />
                        Real Varmora Tiles
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <ShieldCheck className="h-3.5 w-3.5 text-[#A96F32]" aria-hidden="true" />
                        Editable 3D Assets
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Save className="h-3.5 w-3.5 text-[#A96F32]" aria-hidden="true" />
                        Save &amp; Share Your Design
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleAnalyze()}
                    disabled={isGenerateDisabled}
                    className="shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-[#A96F32] px-6 py-3 min-h-[46px] text-[15px] font-semibold text-white shadow-sm hover:bg-[#8F5B25] active:scale-[0.99] disabled:opacity-45 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A96F32] focus-visible:ring-offset-2 transition-all"
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Designing...</span>
                      </>
                    ) : (
                      <>
                        <Wand2 className="h-4 w-4" aria-hidden="true" />
                        <span>Generate My 3D Design</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </>
          ) : (
            /* Preview Before Generating */
            <div className="space-y-5">
              <div className="rounded-2xl border border-[#D6B477]/60 bg-[#F5EBDD] p-4 sm:p-5">
                <h3 className="text-[15px] font-semibold text-[#292B2D] capitalize">
                  Your AI {plannedDesign.spec.project.spaceType} Design
                </h3>
                <p className="text-[13px] text-[#77746E] mt-1 leading-relaxed">
                  {plannedDesign.explanation}
                </p>
              </div>

              {/* Room & Style Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl border border-[#E6E1D8] bg-[#F7F5F0] p-3.5">
                  <div className="flex items-center gap-1.5 text-[12px] text-[#77746E]">
                    <Ruler className="h-3.5 w-3.5 text-[#A96F32]" aria-hidden="true" /> Dimensions
                  </div>
                  <p className="text-[14px] font-semibold text-[#292B2D] mt-1">
                    {plannedDesign.spec.room.length} × {plannedDesign.spec.room.width} ×{' '}
                    {plannedDesign.spec.room.height}{' '}
                    {plannedDesign.spec.room.unit === 'ft_in' ? 'ft' : plannedDesign.spec.room.unit}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E6E1D8] bg-[#F7F5F0] p-3.5">
                  <div className="text-[12px] text-[#77746E]">Style</div>
                  <p className="text-[14px] font-semibold text-[#292B2D] capitalize mt-1">
                    {plannedDesign.spec.project.designStyle}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E6E1D8] bg-[#F7F5F0] p-3.5">
                  <div className="text-[12px] text-[#77746E]">Lighting</div>
                  <p className="text-[14px] font-semibold text-[#292B2D] capitalize mt-1">
                    {plannedDesign.spec.lighting.preset.replace(/_/g, ' ')}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E6E1D8] bg-[#F7F5F0] p-3.5">
                  <div className="flex items-center gap-1.5 text-[12px] text-[#77746E]">
                    <Package className="h-3.5 w-3.5 text-[#A96F32]" aria-hidden="true" /> 3D Assets
                  </div>
                  <p className="text-[14px] font-semibold text-[#292B2D] mt-1">
                    {plannedDesign.matchedAssets.length} placed
                  </p>
                </div>
              </div>

              {/* Varmora Tile Recommendations */}
              <div className="space-y-3">
                <h4 className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-wider text-[#77746E]">
                  <Layers className="h-4 w-4 text-[#A96F32]" aria-hidden="true" />
                  Selected Varmora Tiles (Click to swap)
                </h4>
                {(
                  [
                    {
                      label: 'Floor Tile',
                      type: 'floor' as const,
                      matches: plannedDesign.tileRecommendations.floor,
                    },
                    {
                      label: 'Wall Tiles',
                      type: 'wall' as const,
                      matches: plannedDesign.tileRecommendations.wall,
                    },
                    ...(plannedDesign.tileRecommendations.featureWall
                      ? [
                          {
                            label: 'Feature Wall',
                            type: 'feature-wall' as const,
                            matches: plannedDesign.tileRecommendations.featureWall,
                          },
                        ]
                      : []),
                  ]
                ).map((group) => {
                  const selectedId = plannedDesign.spec.surfaces.find(
                    (s) => s.surfaceType === group.type
                  )?.productId;
                  return (
                    <div
                      key={group.type}
                      className="rounded-2xl border border-[#E6E1D8] bg-[#F7F5F0] p-3.5"
                    >
                      <p className="text-[13px] font-semibold text-[#292B2D] mb-2.5">
                        {group.label}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {group.matches.map((m) => {
                          const isSelected = m.tile.id === selectedId;
                          return (
                            <button
                              key={m.tile.id}
                              type="button"
                              onClick={() => handleSelectTileAlternative(group.type, m.tile.id)}
                              className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A96F32] ${
                                isSelected
                                  ? 'border-[#A96F32] bg-[#F5EBDD] shadow-sm'
                                  : 'border-[#E6E1D8] bg-[#FFFFFF] hover:border-[#D6B477]'
                              }`}
                            >
                              <img
                                src={m.tile.thumbnailUrl}
                                alt={m.tile.name}
                                className="h-10 w-10 rounded-lg object-cover shrink-0 bg-[#F0EDE6]"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-[13px] font-medium text-[#292B2D] truncate">
                                  {m.tile.name}
                                </p>
                                <p className="text-[11px] text-[#77746E] truncate">
                                  {m.tile.collection} • {m.tile.sizeMm.join('×')}mm
                                </p>
                              </div>
                              {isSelected && (
                                <Check className="h-4 w-4 text-[#A96F32] shrink-0" aria-hidden="true" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Assumed Defaults */}
              {requirements?.assumedDefaults.length ? (
                <div className="rounded-xl border border-[#E6E1D8] bg-[#F7F5F0] p-3.5 text-[12px] text-[#77746E]">
                  <span className="font-semibold text-[#292B2D]">
                    Assumed Defaults (editable later):{' '}
                  </span>
                  {requirements.assumedDefaults.join(' • ')}
                </div>
              ) : null}

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 p-3 text-[13px] text-red-800"
                >
                  {errorMsg}
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-[#E6E1D8]">
                <button
                  type="button"
                  onClick={() => setPlannedDesign(null)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E6E1D8] bg-[#FFFFFF] px-4 py-2.5 min-h-[44px] text-[13px] font-semibold text-[#292B2D] hover:bg-[#F0EDE6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A96F32] transition"
                >
                  <Edit3 className="h-4 w-4 text-[#77746E]" aria-hidden="true" />
                  Modify Design Requirements
                </button>
                <button
                  type="button"
                  onClick={handleGenerateRoom}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#A96F32] px-6 py-2.5 min-h-[44px] text-[14px] font-semibold text-white shadow-sm hover:bg-[#8F5B25] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A96F32] transition"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Generate 3D Room
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Mobile Fixed Bottom CTA */}
        {!plannedDesign && (
          <div className="sm:hidden shrink-0 border-t border-[#E6E1D8] bg-[#FFFFFF] px-5 py-3.5 space-y-2">
            <button
              type="button"
              onClick={() => void handleAnalyze()}
              disabled={isGenerateDisabled}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#A96F32] px-5 py-3 min-h-[46px] text-[15px] font-semibold text-white shadow-sm hover:bg-[#8F5B25] active:scale-[0.99] disabled:opacity-45 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A96F32] transition-all"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Designing...</span>
                </>
              ) : (
                <>
                  <Wand2 className="h-4 w-4" aria-hidden="true" />
                  <span>Generate My 3D Design</span>
                </>
              )}
            </button>
            <p className="text-center text-[11px] text-[#77746E]">
              Your design will be fully editable in the Varmora 3D Studio.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
