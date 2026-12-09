import { useState } from 'react';
import {
  AlertCircle,
  Check,
  Edit3,
  Layers,
  Package,
  Ruler,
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

interface DesignWithAIModalProps {
  open: boolean;
  onClose: () => void;
}

const EXAMPLE_PROMPTS = [
  'Create a 10 × 8 ft luxury bathroom with a 9 ft ceiling. Use beige marble-look tiles on the floor, light marble tiles on three walls, and a dark marble feature wall behind the vanity. Add a glass shower enclosure, floating vanity, wall-mounted commode, large mirror and brushed-gold fittings. Give the bathroom a premium five-star hotel appearance with warm lighting.',
  'Design a 12 × 10 ft modern bedroom with wooden flooring and warm lighting.',
  'Create a 16 × 14 ft premium living room with marble flooring and soft daylight.',
  'Design a 10 × 9 ft modular kitchen with a dark tile backsplash.',
  'Create a 20 × 12 ft modern house elevation with stone cladding.',
  'Design a 18 × 10 ft covered parking area with matte anti-skid tiles.',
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

  const [clarificationMsg, setClarificationMsg] = useState<string | null>(null);
  const [requirements, setRequirements] = useState<AIDesignRequirements | null>(null);
  const [plannedDesign, setPlannedDesign] = useState<PlannedAIDesign | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleAnalyze = async () => {
    setErrorMsg(null);
    setClarificationMsg(null);

    if (!libraryAssets.length) {
      await loadLibrary();
    }
    const latestAssets = useCustomSpaceStore.getState().assetLibrary;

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

    const req = extractDesignRequirements(prompt.trim() || `${spaceType} design`, overrides);

    if (req.missingRequired.includes('dimensions')) {
      setRequirements(req);
      setClarificationMsg(
        `I can create this ${req.designStyle} ${req.spaceType}. What dimensions (length × width) should I use? You can include them in your prompt (e.g. "10 x 8 ft") or switch to "Provide Dimensions First".`
      );
      return;
    }

    const planned = planAIScene(req, tiles, latestAssets);
    setRequirements(req);
    setPlannedDesign(planned);
  };

  const handleSelectTileAlternative = (surfaceType: 'floor' | 'wall' | 'feature-wall', productId: string) => {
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/15 bg-[#121318] text-white shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/10 bg-[#121318]/95 px-6 py-4 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold">Design with AI</h2>
              <p className="text-xs text-white/60">
                Varmora 3D Room Design Assistant
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white"
            aria-label="Close Design with AI"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {!plannedDesign ? (
            <>
              <p className="text-sm text-white/80 leading-relaxed">
                Describe the space you want to create. I&apos;ll help you turn your ideas into an
                editable 3D design using the Varmora tile collection and our interior asset library.
              </p>

              {/* Mode Toggle */}
              <div className="flex gap-2 rounded-xl bg-white/5 p-1 w-fit">
                <button
                  type="button"
                  onClick={() => setMode('describe')}
                  className={`rounded-lg px-4 py-2 text-xs font-medium transition ${
                    mode === 'describe'
                      ? 'bg-amber-500 text-black'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  Option A: Describe Your Room
                </button>
                <button
                  type="button"
                  onClick={() => setMode('dimensions')}
                  className={`rounded-lg px-4 py-2 text-xs font-medium transition ${
                    mode === 'dimensions'
                      ? 'bg-amber-500 text-black'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  Option B: Provide Dimensions First
                </button>
              </div>

              {mode === 'dimensions' && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 rounded-xl border border-white/10 bg-white/5 p-4">
                  <div>
                    <label className="block text-[11px] text-white/60 mb-1">Room Type</label>
                    <select
                      value={spaceType}
                      onChange={(e) => setSpaceType(e.target.value as SpaceCategory)}
                      className="w-full rounded-lg border border-white/15 bg-[#1a1b22] px-2.5 py-2 text-xs text-white"
                    >
                      {SPACE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-white/60 mb-1">Length</label>
                    <input
                      type="number"
                      min="1"
                      step="0.5"
                      value={lengthInput}
                      onChange={(e) => setLengthInput(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-[#1a1b22] px-2.5 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-white/60 mb-1">Width</label>
                    <input
                      type="number"
                      min="1"
                      step="0.5"
                      value={widthInput}
                      onChange={(e) => setWidthInput(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-[#1a1b22] px-2.5 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-white/60 mb-1">Height</label>
                    <input
                      type="number"
                      min="1"
                      step="0.5"
                      value={heightInput}
                      onChange={(e) => setHeightInput(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-[#1a1b22] px-2.5 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-white/60 mb-1">Unit</label>
                    <select
                      value={unit}
                      onChange={(e) => setUnit(e.target.value as MeasurementUnit)}
                      className="w-full rounded-lg border border-white/15 bg-[#1a1b22] px-2.5 py-2 text-xs text-white"
                    >
                      <option value="ft_in">Feet (ft)</option>
                      <option value="m">Meters (m)</option>
                      <option value="cm">Centimeters (cm)</option>
                      <option value="in">Inches (in)</option>
                    </select>
                  </div>
                </div>
              )}

              {/* Prompt Input */}
              <div>
                <label className="block text-xs font-medium text-white/70 mb-2">
                  {mode === 'describe'
                    ? 'Describe your ideal room, tiles, fixtures, and lighting'
                    : 'What style, tiles, and furniture would you like?'}
                </label>
                <textarea
                  rows={4}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="e.g., Create a 10 × 8 ft luxury bathroom with a 9 ft ceiling. Use beige marble-look tiles on the floor, light marble tiles on three walls, and a dark marble feature wall behind the vanity..."
                  className="w-full rounded-xl border border-white/15 bg-white/5 p-3.5 text-sm text-white placeholder:text-white/35 focus:border-amber-400 focus:outline-none"
                />
              </div>

              {clarificationMsg && (
                <div className="flex items-start gap-3 rounded-xl border border-amber-400/30 bg-amber-500/10 p-4 text-sm text-amber-200">
                  <AlertCircle className="h-5 w-5 shrink-0 text-amber-400 mt-0.5" />
                  <div>
                    <p className="font-medium">Clarification Needed</p>
                    <p className="text-xs text-amber-100/80 mt-1">{clarificationMsg}</p>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
                  {errorMsg}
                </div>
              )}

              {/* Example Prompts */}
              <div>
                <p className="text-xs font-medium text-white/50 mb-2">Try an example prompt:</p>
                <div className="flex flex-wrap gap-2">
                  {EXAMPLE_PROMPTS.map((ex, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setPrompt(ex)}
                      className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-left text-xs text-white/75 hover:border-amber-400/40 hover:bg-white/10 transition"
                    >
                      {ex.length > 58 ? `${ex.slice(0, 58)}...` : ex}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={handleAnalyze}
                  disabled={!prompt.trim() && mode === 'describe'}
                  className="flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-2.5 text-sm font-semibold text-black hover:bg-amber-400 disabled:opacity-40 transition"
                >
                  <Wand2 className="h-4 w-4" />
                  Generate Design
                </button>
              </div>
            </>
          ) : (
            /* Preview Before Generating */
            <div className="space-y-5">
              <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-4">
                <h3 className="text-sm font-semibold text-amber-300">
                  Your AI {plannedDesign.spec.project.spaceType} Design
                </h3>
                <p className="text-xs text-white/80 mt-1">{plannedDesign.explanation}</p>
              </div>

              {/* Room & Style Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-white/50">
                    <Ruler className="h-3.5 w-3.5" /> Dimensions
                  </div>
                  <p className="text-sm font-medium mt-1">
                    {plannedDesign.spec.room.length} × {plannedDesign.spec.room.width} ×{' '}
                    {plannedDesign.spec.room.height}{' '}
                    {plannedDesign.spec.room.unit === 'ft_in' ? 'ft' : plannedDesign.spec.room.unit}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <div className="text-[11px] text-white/50">Style</div>
                  <p className="text-sm font-medium capitalize mt-1">
                    {plannedDesign.spec.project.designStyle}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <div className="text-[11px] text-white/50">Lighting</div>
                  <p className="text-sm font-medium capitalize mt-1">
                    {plannedDesign.spec.lighting.preset.replace(/_/g, ' ')}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-white/50">
                    <Package className="h-3.5 w-3.5" /> 3D Assets
                  </div>
                  <p className="text-sm font-medium mt-1">
                    {plannedDesign.matchedAssets.length} placed
                  </p>
                </div>
              </div>

              {/* Varmora Tile Recommendations */}
              <div className="space-y-3">
                <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/60">
                  <Layers className="h-3.5 w-3.5" /> Selected Varmora Tiles (Click to swap)
                </h4>
                {(
                  [
                    { label: 'Floor Tile', type: 'floor' as const, matches: plannedDesign.tileRecommendations.floor },
                    { label: 'Wall Tiles', type: 'wall' as const, matches: plannedDesign.tileRecommendations.wall },
                    ...(plannedDesign.tileRecommendations.featureWall
                      ? [{ label: 'Feature Wall', type: 'feature-wall' as const, matches: plannedDesign.tileRecommendations.featureWall }]
                      : []),
                  ]
                ).map((group) => {
                  const selectedId = plannedDesign.spec.surfaces.find(
                    (s) => s.surfaceType === group.type
                  )?.productId;
                  return (
                    <div key={group.type} className="rounded-xl border border-white/10 bg-white/5 p-3">
                      <p className="text-xs font-medium text-white/80 mb-2">{group.label}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {group.matches.map((m) => {
                          const isSelected = m.tile.id === selectedId;
                          return (
                            <button
                              key={m.tile.id}
                              type="button"
                              onClick={() => handleSelectTileAlternative(group.type, m.tile.id)}
                              className={`flex items-center gap-2.5 rounded-lg border p-2 text-left transition ${
                                isSelected
                                  ? 'border-amber-400 bg-amber-500/15'
                                  : 'border-white/10 bg-black/20 hover:border-white/30'
                              }`}
                            >
                              <img
                                src={m.tile.thumbnailUrl}
                                alt={m.tile.name}
                                className="h-10 w-10 rounded object-cover shrink-0"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-medium truncate">{m.tile.name}</p>
                                <p className="text-[10px] text-white/50 truncate">
                                  {m.tile.collection} • {m.tile.sizeMm.join('×')}mm
                                </p>
                              </div>
                              {isSelected && <Check className="h-4 w-4 text-amber-400 shrink-0" />}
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
                <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-white/65">
                  <span className="font-medium text-white/80">Assumed Defaults (editable later): </span>
                  {requirements.assumedDefaults.join(' • ')}
                </div>
              ) : null}

              {errorMsg && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
                  {errorMsg}
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setPlannedDesign(null)}
                  className="flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-xs font-medium text-white/80 hover:bg-white/10"
                >
                  <Edit3 className="h-4 w-4" />
                  Modify Design Requirements
                </button>
                <button
                  type="button"
                  onClick={handleGenerateRoom}
                  className="flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-2.5 text-sm font-semibold text-black hover:bg-amber-400 transition"
                >
                  <Sparkles className="h-4 w-4" />
                  Generate 3D Room
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
