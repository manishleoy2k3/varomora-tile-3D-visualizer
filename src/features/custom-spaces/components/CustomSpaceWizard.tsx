import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Eye,
  Grid,
  Layers,
  Maximize2,
  Minimize2,
  Package,
  Redo2,
  Ruler,
  Share2,
  Undo2,
} from 'lucide-react';
import { useTileStore } from '../../../store/useTileStore';
import { useCustomSpaceStore } from '../store/useCustomSpaceStore';
import type { CustomSpaceCanvasHandle } from '../three/CustomSpaceCanvas';
import type { WizardStep } from '../types';
import { formatArea, formatLength } from '../utils/units';
import { AssetBrowserPanel } from './AssetBrowserPanel';
import { DimensionWizardPanel } from './DimensionWizardPanel';
import { FloorPlan2D } from './FloorPlan2D';
import { PreviewSharePanel } from './PreviewSharePanel';
import { SpaceSelectionStep } from './SpaceSelectionStep';
import { TileDesignPanel } from './TileDesignPanel';

const CustomSpaceCanvas = lazy(() =>
  import('../three/CustomSpaceCanvas').then((m) => ({ default: m.CustomSpaceCanvas }))
);

const WIZARD_STEPS: { step: WizardStep; label: string; icon: typeof Ruler }[] = [
  { step: 2, label: 'Dimensions', icon: Ruler },
  { step: 3, label: 'Tiles', icon: Layers },
  { step: 4, label: 'Furniture', icon: Package },
  { step: 5, label: 'Preview & Share', icon: Share2 },
];

export function CustomSpaceWizard() {
  const step = useCustomSpaceStore((s) => s.step);
  const activeProject = useCustomSpaceStore((s) => s.activeProject);
  const selectedSurfaceId = useCustomSpaceStore((s) => s.selectedSurfaceId);
  const selectedAssetInstanceId = useCustomSpaceStore((s) => s.selectedAssetInstanceId);
  const past = useCustomSpaceStore((s) => s.past);
  const future = useCustomSpaceStore((s) => s.future);

  const closeCreateSpaces = useCustomSpaceStore((s) => s.closeCreateSpaces);
  const setStep = useCustomSpaceStore((s) => s.setStep);
  const startSpaceWithCategory = useCustomSpaceStore((s) => s.startSpaceWithCategory);
  const selectSurface = useCustomSpaceStore((s) => s.selectSurface);
  const selectWall = useCustomSpaceStore((s) => s.selectWall);
  const selectAsset = useCustomSpaceStore((s) => s.selectAsset);
  const moveVertex = useCustomSpaceStore((s) => s.moveVertex);
  const addVertexOnWall = useCustomSpaceStore((s) => s.addVertexOnWall);
  const removeVertex = useCustomSpaceStore((s) => s.removeVertex);
  const setCameraPreset = useCustomSpaceStore((s) => s.setCameraPreset);
  const undo = useCustomSpaceStore((s) => s.undo);
  const redo = useCustomSpaceStore((s) => s.redo);

  const catalogue = useTileStore((s) => s.catalogue);
  const loadCatalogue = useTileStore((s) => s.loadCatalogue);

  const canvasRef = useRef<CustomSpaceCanvasHandle | null>(null);
  const [show2DPlan, setShow2DPlan] = useState(true);
  const [panelCollapsed, setPanelCollapsed] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    void loadCatalogue();
  }, [loadCatalogue]);

  if (step === 1 || !activeProject) {
    return (
      <div className="min-h-screen bg-surface" data-testid="custom-spaces-step-1">
        <SpaceSelectionStep
          onSelectCategory={startSpaceWithCategory}
          onBackHome={closeCreateSpaces}
        />
      </div>
    );
  }

  const floorSurface = activeProject.surfaces.find((s) => s.id === 'floor');

  return (
    <div
      className={`flex flex-col bg-surface ${fullscreen ? 'fixed inset-0 z-50' : 'h-dvh'}`}
      data-testid="custom-space-editor"
    >
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-2 border-b border-border bg-surface-elevated px-3 py-2 sm:px-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setStep(1)}
            data-testid="custom-back-to-spaces"
            className="inline-flex items-center gap-1 rounded-xl border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Spaces</span>
          </button>
          <div>
            <h1 className="truncate text-xs font-semibold text-ink sm:text-sm">
              {activeProject.name}
            </h1>
            <p className="text-[10px] text-ink-muted">
              {formatLength(activeProject.roomGeometry.widthM, activeProject.measurementUnit)} ×{' '}
              {formatLength(activeProject.roomGeometry.lengthM, activeProject.measurementUnit)} •{' '}
              {floorSurface
                ? formatArea(floorSurface.netAreaSqM, activeProject.measurementUnit)
                : ''}
            </p>
          </div>
        </div>

        {/* Guided Stepper */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Wizard steps">
          {WIZARD_STEPS.map((ws) => {
            const Icon = ws.icon;
            const active = step === ws.step;
            return (
              <button
                key={ws.step}
                type="button"
                onClick={() => setStep(ws.step)}
                data-testid={`wizard-step-${ws.step}`}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-brand text-white shadow-sm'
                    : 'text-ink-muted hover:bg-surface-muted hover:text-ink'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{ws.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Controls: Undo/Redo, 2D Toggle, Fullscreen */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={past.length === 0}
            onClick={undo}
            title="Undo"
            data-testid="custom-undo-btn"
            className="rounded-lg border border-border bg-surface p-1.5 text-ink disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={future.length === 0}
            onClick={redo}
            title="Redo"
            data-testid="custom-redo-btn"
            className="rounded-lg border border-border bg-surface p-1.5 text-ink disabled:opacity-40"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setShow2DPlan((v) => !v)}
            title="Toggle 2D Floor Plan"
            data-testid="toggle-2d-plan-btn"
            className={`hidden items-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-medium sm:inline-flex ${
              show2DPlan
                ? 'border-brand bg-brand/10 text-brand'
                : 'border-border bg-surface text-ink'
            }`}
          >
            <Grid className="h-3.5 w-3.5" />
            <span>2D Plan</span>
          </button>
          <button
            type="button"
            onClick={() => setFullscreen((v) => !v)}
            title="Toggle Fullscreen"
            className="rounded-lg border border-border bg-surface p-1.5 text-ink"
          >
            {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </header>

      {/* Main Workspace: Collapsible Left Panel + Center 3D & 2D Viewport */}
      <div className="relative flex min-h-0 flex-1 flex-col md:flex-row">
        {/* Left Guided Panel */}
        <aside
          className={`z-10 flex flex-col border-border bg-surface-elevated transition-all ${
            panelCollapsed
              ? 'hidden md:flex md:w-10'
              : 'max-h-[44vh] w-full border-t md:max-h-none md:w-80 md:border-r md:border-t-0 lg:w-96'
          } order-2 md:order-1`}
        >
          <div className="hidden items-center justify-between border-b border-border/70 px-3 py-2 md:flex">
            {!panelCollapsed && (
              <span className="text-xs font-semibold text-ink">
                Step {step}: {WIZARD_STEPS.find((w) => w.step === step)?.label}
              </span>
            )}
            <button
              type="button"
              onClick={() => setPanelCollapsed((v) => !v)}
              aria-label="Toggle side panel"
              className="rounded p-1 text-ink-muted hover:bg-surface-muted"
            >
              {panelCollapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          </div>

          {!panelCollapsed && (
            <div className="flex-1 overflow-y-auto p-3 sm:p-4">
              {step === 2 && <DimensionWizardPanel />}
              {step === 3 && <TileDesignPanel />}
              {step === 4 && <AssetBrowserPanel />}
              {step === 5 && <PreviewSharePanel canvasRef={canvasRef} />}
            </div>
          )}

          {!panelCollapsed && (
            <div className="flex items-center justify-between border-t border-border/70 bg-surface px-3 py-2">
              <button
                type="button"
                disabled={step <= 2}
                onClick={() => setStep((step - 1) as WizardStep)}
                className="rounded-lg border border-border bg-surface-elevated px-3 py-1.5 text-xs font-medium text-ink disabled:opacity-40"
              >
                Previous
              </button>
              {step < 5 ? (
                <button
                  type="button"
                  onClick={() => setStep((step + 1) as WizardStep)}
                  data-testid="wizard-next-btn"
                  className="rounded-lg bg-brand px-3.5 py-1.5 text-xs font-medium text-white hover:bg-brand-hover"
                >
                  Next Step →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    setCameraPreset(
                      activeProject.camera.preset === 'walkthrough' ? 'orbit' : 'walkthrough'
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-brand px-3 py-1.5 text-xs font-medium text-white"
                >
                  <Eye className="h-3.5 w-3.5" />
                  {activeProject.camera.preset === 'walkthrough' ? 'Exit Walk' : 'Walkthrough'}
                </button>
              )}
            </div>
          )}
        </aside>

        {/* Center 3D Viewport + Synchronized 2D Floor Plan */}
        <main className="relative order-1 flex min-h-0 flex-1 flex-col md:order-2">
          <div className="relative flex-1">
            <Suspense
              fallback={
                <div className="flex h-full items-center justify-center text-xs text-ink-muted">
                  Initializing 3D Space Engine…
                </div>
              }
            >
              <CustomSpaceCanvas
                ref={canvasRef}
                project={activeProject}
                catalogue={catalogue}
                selectedSurfaceId={selectedSurfaceId}
                selectedAssetInstanceId={selectedAssetInstanceId}
                onSelectSurface={(id) => selectSurface(id)}
                onSelectAsset={(id) => selectAsset(id)}
              />
            </Suspense>

            {/* Floating Live 2D Floor Plan PiP (Desktop) */}
            {show2DPlan && (
              <div className="absolute bottom-3 right-3 z-10 hidden h-56 w-64 shadow-xl md:block lg:h-64 lg:w-72">
                <FloorPlan2D
                  geometry={activeProject.roomGeometry}
                  unit={activeProject.measurementUnit}
                  selectedSurfaceId={selectedSurfaceId}
                  selectedAssetInstanceId={selectedAssetInstanceId}
                  assets={activeProject.assets}
                  editableVertices={
                    step === 2 && activeProject.roomGeometry.shapeMode === 'polygon'
                  }
                  onSelectWall={(wallId) => selectWall(wallId)}
                  onSelectAsset={(id) => selectAsset(id)}
                  onMoveVertex={moveVertex}
                  onAddVertexOnWall={addVertexOnWall}
                  onRemoveVertex={removeVertex}
                />
              </div>
            )}
          </div>

          {/* Mobile Step Switcher Bar */}
          <div className="flex items-center justify-around border-t border-border bg-surface-elevated py-1.5 md:hidden">
            {WIZARD_STEPS.map((ws) => {
              const Icon = ws.icon;
              const active = step === ws.step;
              return (
                <button
                  key={ws.step}
                  type="button"
                  onClick={() => {
                    setPanelCollapsed(false);
                    setStep(ws.step);
                  }}
                  className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-medium ${
                    active ? 'text-brand' : 'text-ink-muted'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{ws.label}</span>
                </button>
              );
            })}
          </div>
        </main>
      </div>
    </div>
  );
}
