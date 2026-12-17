import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Grid,
  Home,
  Layers,
  Maximize2,
  Minimize2,
  Package,
  PencilRuler,
  Redo2,
  Ruler,
  Save,
  Share2,
  Undo2,
} from 'lucide-react';
import { useTileStore } from '../../../store/useTileStore';
import { useCustomSpaceStore } from '../store/useCustomSpaceStore';
import type { CustomSpaceCanvasHandle } from '../three/CustomSpaceCanvas';
import type { WizardStep } from '../types';
import { formatArea, formatLength } from '../utils/units';
import { AIEditBar } from './AIEditBar';
import { AssetBrowserPanel } from './AssetBrowserPanel';
import { DimensionWizardPanel } from './DimensionWizardPanel';
import { FloorPlan2D } from './FloorPlan2D';
import { PreviewSharePanel } from './PreviewSharePanel';
import { RoomDraftingStudio } from './RoomDraftingStudio';
import { SelectedAssetDetailsCard } from './SelectedAssetDetailsCard';
import { TileDesignPanel } from './TileDesignPanel';

const CustomSpaceCanvas = lazy(() =>
  import('../three/CustomSpaceCanvas').then((m) => ({ default: m.CustomSpaceCanvas }))
);

const WIZARD_STEPS: { step: WizardStep; label: string; icon: typeof Ruler }[] = [
  { step: 4, label: '3D Objects', icon: Package },
  { step: 3, label: 'Edit Tiles', icon: Layers },
  { step: 2, label: 'Openings & Size', icon: Ruler },
  { step: 5, label: 'Render & Share', icon: Share2 },
];

export function CustomSpaceWizard() {
  const step = useCustomSpaceStore((s) => s.step);
  const activeProject = useCustomSpaceStore((s) => s.activeProject);
  const savedProjects = useCustomSpaceStore((s) => s.savedProjects);
  const selectedSurfaceId = useCustomSpaceStore((s) => s.selectedSurfaceId);
  const selectedAssetInstanceId = useCustomSpaceStore((s) => s.selectedAssetInstanceId);
  const past = useCustomSpaceStore((s) => s.past);
  const future = useCustomSpaceStore((s) => s.future);

  const closeCreateSpaces = useCustomSpaceStore((s) => s.closeCreateSpaces);
  const saveProject = useCustomSpaceStore((s) => s.saveProject);
  const addAssetFromLibrary = useCustomSpaceStore((s) => s.addAssetFromLibrary);
  const updateAssetTransform = useCustomSpaceStore((s) => s.updateAssetTransform);
  const duplicateAsset = useCustomSpaceStore((s) => s.duplicateAsset);
  const deleteAsset = useCustomSpaceStore((s) => s.deleteAsset);
  const setStep = useCustomSpaceStore((s) => s.setStep);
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
  const [show2DPlan, setShow2DPlan] = useState(false);
  const [panelCollapsed, setPanelCollapsed] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const handleSave = () => {
    saveProject();
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2000);
  };

  useEffect(() => {
    void loadCatalogue();
  }, [loadCatalogue]);

  // Step 1: Full-screen 2D Room Drafting Studio (Draw New Room / Room Shapes)
  if (step === 1 || !activeProject) {
    return (
      <RoomDraftingStudio
        onBuild3D={() => setStep(4)}
        onBackHome={closeCreateSpaces}
      />
    );
  }

  const floorSurface = activeProject.surfaces.find((s) => s.id === 'floor');
  const isAutoSaved = savedProjects.some((p) => p.id === activeProject.id);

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
            onClick={closeCreateSpaces}
            title="Back to Home"
            data-testid="custom-home-btn"
            className="inline-flex items-center gap-1 rounded-xl border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted"
          >
            <Home className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Home</span>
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

        {/* 3D Designer Mode Tabs */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Designer tabs">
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

        {/* Right Controls: Auto-save status, Save, Undo/Redo, 2D PiP, Fullscreen */}
        <div className="flex items-center gap-1">
          {isAutoSaved && (
            <span
              data-testid="custom-autosave-indicator"
              className="hidden items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-700 xl:inline-flex"
              title="All edits are automatically saved to this browser"
            >
              <Check className="h-3 w-3" />
              Auto-saved
            </span>
          )}
          <button
            type="button"
            onClick={handleSave}
            title="Save project"
            data-testid="custom-topbar-save-btn"
            className="inline-flex items-center gap-1 rounded-lg border border-brand bg-brand px-2.5 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-brand-hover"
          >
            {justSaved ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{justSaved ? 'Saved!' : 'Save'}</span>
          </button>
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
            title="Toggle 2D Mini-Map"
            data-testid="toggle-2d-plan-btn"
            className={`hidden items-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-medium sm:inline-flex ${
              show2DPlan
                ? 'border-brand bg-brand/10 text-brand'
                : 'border-border bg-surface text-ink'
            }`}
          >
            <Grid className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">2D Map</span>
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

      <AIEditBar onEditAction={() => setPanelCollapsed(true)} />

      {/* Main Workspace: Collapsible Left Panel + Center 3D Viewport */}
      <div className="relative flex min-h-0 flex-1 flex-row">
        {/* Left Panel (3D Objects / Tiles / Openings / Render & Share) */}
        <aside
          className={`z-10 order-1 flex flex-col border-r border-border bg-surface-elevated transition-all ${
            panelCollapsed ? 'w-10' : 'w-72 sm:w-80 lg:w-96'
          }`}
        >
          <div className="flex items-center justify-between border-b border-border/70 px-3 py-2">
            {!panelCollapsed && (
              <span className="text-xs font-semibold text-ink">
                {WIZARD_STEPS.find((w) => w.step === step)?.label}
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
            <div className="grid grid-cols-4 border-b border-border/70 bg-surface-elevated py-1 md:hidden">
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
                    className={`flex flex-col items-center gap-0.5 px-1 py-1 text-[10px] font-medium ${
                      active ? 'text-brand' : 'text-ink-muted'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span className="truncate">{ws.label}</span>
                  </button>
                );
              })}
            </div>
          )}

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
              {step < 3 && (
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="rounded-lg border border-border bg-surface-elevated px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted"
                >
                  Edit 2D Shape
                </button>
              )}
              {step === 2 && (
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  data-testid="step2-next-build-3d-btn"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-4 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-brand-hover transition"
                >
                  Next: Build 3D Space
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              )}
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
            </div>
          )}
        </aside>

        {/* Center 3D Viewport + Optional 2D Mini-Map */}
        <main className="relative order-2 flex min-h-0 flex-1 flex-col">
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
                onEditSurface={(id) => {
                  selectSurface(id);
                  setPanelCollapsed(false);
                  setStep(3);
                }}
                onSelectAsset={(id) => {
                  selectAsset(id);
                  setPanelCollapsed(false);
                  setStep(4);
                }}
                onDropAsset={(asset, pos) => {
                  addAssetFromLibrary(asset, pos);
                  setStep(4);
                }}
                onMoveAsset={(instanceId, pos) => {
                  updateAssetTransform(instanceId, { position: pos });
                }}
                onRotateAsset={(instanceId, rotY) => {
                  updateAssetTransform(instanceId, { rotation: [0, rotY, 0] });
                }}
                onDuplicateAsset={(instanceId) => duplicateAsset(instanceId)}
                onDeleteAsset={(instanceId) => deleteAsset(instanceId)}
                showSurfaceBadges={step === 3}
              />
            </Suspense>

            {activeProject.camera.preset !== 'walkthrough' && (
              <div className="pointer-events-auto absolute right-3 top-3 z-20">
                <SelectedAssetDetailsCard />
              </div>
            )}

            {show2DPlan && (
              <div className="absolute bottom-3 right-3 z-10 hidden h-56 w-64 flex-col overflow-hidden rounded-xl border border-border bg-surface-elevated shadow-xl md:flex lg:h-64 lg:w-72">
                <div className="flex items-center justify-between border-b border-border/70 px-2.5 py-1.5">
                  <span className="text-[11px] font-semibold text-ink">2D Floor Plan</span>
                  {step < 3 && (
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      data-testid="back-to-2d-draft-btn"
                      className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-0.5 text-[10px] font-medium text-ink hover:bg-surface-muted"
                    >
                      <PencilRuler className="h-3 w-3" />
                      Edit 2D
                    </button>
                  )}
                </div>
                <div className="min-h-0 flex-1">
                  <FloorPlan2D
                    geometry={activeProject.roomGeometry}
                    unit={activeProject.measurementUnit}
                    selectedSurfaceId={selectedSurfaceId}
                    selectedAssetInstanceId={selectedAssetInstanceId}
                    assets={activeProject.assets}
                    editableVertices={false}
                    onSelectWall={(wallId) => selectWall(wallId)}
                    onSelectAsset={(id) => selectAsset(id)}
                    onMoveVertex={moveVertex}
                    onAddVertexOnWall={addVertexOnWall}
                    onRemoveVertex={removeVertex}
                  />
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
