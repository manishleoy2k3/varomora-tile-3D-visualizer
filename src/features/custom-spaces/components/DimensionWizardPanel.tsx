import { useState } from 'react';
import { DoorOpen, Plus, Trash2 } from 'lucide-react';
import { DIMENSION_TEMPLATES } from '../constants/spaces';
import { getWallLength, validateRoomGeometry } from '../geometry/roomGeometry';
import { useCustomSpaceStore } from '../store/useCustomSpaceStore';
import type { CeilingType, MeasurementUnit, OpeningType, RoomShapeMode } from '../types';
import {
  formatLength,
  fromMeters,
  getUnitLabel,
  toMeters,
  validateDimensionMeters,
} from '../utils/units';

const UNITS: MeasurementUnit[] = ['ft_in', 'in', 'm', 'cm', 'mm'];

const SHAPES: { id: RoomShapeMode; label: string }[] = [
  { id: 'rectangle', label: 'Rectangle' },
  { id: 'square', label: 'Square' },
  { id: 'l_shape', label: 'L-Shape' },
  { id: 'u_shape', label: 'U-Shape' },
  { id: 'polygon', label: 'Custom Polygon' },
  { id: 'open_plan', label: 'Open-Plan' },
];

function DimensionField({
  label,
  valueM,
  unit,
  minM = 0.8,
  maxM = 40,
  testId,
  onChangeMeters,
}: {
  label: string;
  valueM: number;
  unit: MeasurementUnit;
  minM?: number;
  maxM?: number;
  testId: string;
  onChangeMeters: (m: number) => void;
}) {
  const { primary, secondaryInches } = fromMeters(valueM, unit);
  const check = validateDimensionMeters(valueM, minM, maxM);

  const handlePrimary = (raw: string) => {
    const num = Number(raw);
    if (!Number.isFinite(num)) return;
    const nextM = toMeters(num, unit, secondaryInches);
    if (nextM > 0) onChangeMeters(nextM);
  };

  const handleInches = (raw: string) => {
    const inc = Number(raw);
    if (!Number.isFinite(inc)) return;
    const nextM = toMeters(primary, 'ft_in', Math.max(0, Math.min(11, inc)));
    if (nextM > 0) onChangeMeters(nextM);
  };

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <label className="text-xs font-medium text-ink">{label}</label>
        <span className="text-[10px] text-ink-muted">{formatLength(valueM, 'm')}</span>
      </div>
      <div className="flex items-center gap-1.5">
        <input
          type="number"
          step={unit === 'm' ? '0.1' : '1'}
          value={primary}
          data-testid={testId}
          onChange={(e) => handlePrimary(e.target.value)}
          className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
        />
        {unit === 'ft_in' && (
          <input
            type="number"
            min={0}
            max={11}
            value={secondaryInches}
            aria-label={`${label} inches`}
            onChange={(e) => handleInches(e.target.value)}
            className="w-16 rounded-lg border border-border bg-surface px-2 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
          />
        )}
      </div>
      {!check.valid && <p className="text-[10px] text-red-600">{check.error}</p>}
    </div>
  );
}

export function DimensionWizardPanel() {
  const project = useCustomSpaceStore((s) => s.activeProject);
  const selectedWallId = useCustomSpaceStore((s) => s.selectedWallId);
  const setMeasurementUnit = useCustomSpaceStore((s) => s.setMeasurementUnit);
  const updateDimensions = useCustomSpaceStore((s) => s.updateDimensions);
  const updateWallSegment = useCustomSpaceStore((s) => s.updateWallSegment);
  const addOpening = useCustomSpaceStore((s) => s.addOpening);
  const updateOpening = useCustomSpaceStore((s) => s.updateOpening);
  const removeOpening = useCustomSpaceStore((s) => s.removeOpening);
  const addPartition = useCustomSpaceStore((s) => s.addPartition);
  const removePartition = useCustomSpaceStore((s) => s.removePartition);
  const addColumn = useCustomSpaceStore((s) => s.addColumn);
  const removeColumn = useCustomSpaceStore((s) => s.removeColumn);

  const [showAdvanced, setShowAdvanced] = useState(false);

  if (!project) return null;

  const g = project.roomGeometry;
  const unit = project.measurementUnit;
  const validation = validateRoomGeometry(g);
  const activeWall =
    g.wallSegments.find((w) => w.id === selectedWallId) ?? g.wallSegments[0] ?? null;

  const handleAddOpening = (type: OpeningType) => {
    if (!activeWall) return;
    const len = getWallLength(activeWall, g.vertices);
    addOpening({
      wallId: activeWall.id,
      type,
      label: type === 'door' ? 'Door' : type === 'window' ? 'Window' : type === 'niche' ? 'Niche' : 'Opening',
      offsetAlongWallM: Number((len / 2).toFixed(2)),
      sillHeightM: type === 'door' || type === 'opening' ? 0 : 0.9,
      widthM: Math.min(type === 'door' ? 0.9 : 1.2, Math.max(0.4, len - 0.3)),
      heightM: type === 'door' ? Math.min(2.1, activeWall.heightM - 0.1) : 1.1,
    });
  };

  return (
    <div className="space-y-4">
      {/* Measurement unit selector */}
      <div>
        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
          Measurement Units
        </label>
        <div className="grid grid-cols-5 gap-1">
          {UNITS.map((u) => (
            <button
              key={u}
              type="button"
              onClick={() => setMeasurementUnit(u)}
              data-testid={`unit-${u}`}
              className={`rounded-lg border px-1.5 py-1.5 text-[11px] font-medium transition-colors ${
                unit === u
                  ? 'border-brand bg-brand text-white'
                  : 'border-border bg-surface text-ink hover:bg-surface-muted'
              }`}
            >
              {u === 'ft_in' ? 'ft/in' : u}
            </button>
          ))}
        </div>
        <p className="mt-1 text-[10px] text-ink-muted">
          Active: {getUnitLabel(unit)} (switches without altering physical size)
        </p>
      </div>

      {/* Quick dimension templates */}
      <div>
        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
          Quick Templates
        </label>
        <div className="grid grid-cols-2 gap-1.5">
          {DIMENSION_TEMPLATES.map((tpl) => (
            <button
              key={tpl.label}
              type="button"
              onClick={() =>
                updateDimensions({
                  widthM: tpl.widthM,
                  lengthM: tpl.lengthM,
                  heightM: tpl.heightM,
                })
              }
              className="rounded-lg border border-border bg-surface px-2 py-1.5 text-left text-[11px] font-medium text-ink hover:border-brand/50"
            >
              {tpl.label}
            </button>
          ))}
        </div>
      </div>

      {/* Core Dimensions */}
      <div className="space-y-2.5 rounded-xl border border-border bg-surface p-3">
        <DimensionField
          label="Room Width"
          valueM={g.widthM}
          unit={unit}
          testId="input-room-width"
          onChangeMeters={(widthM) => updateDimensions({ widthM })}
        />
        <DimensionField
          label="Room Length"
          valueM={g.lengthM}
          unit={unit}
          testId="input-room-length"
          onChangeMeters={(lengthM) => updateDimensions({ lengthM })}
        />
        <DimensionField
          label="Room Height"
          valueM={g.heightM}
          unit={unit}
          minM={1.8}
          maxM={12}
          testId="input-room-height"
          onChangeMeters={(heightM) => updateDimensions({ heightM })}
        />

        <div className="grid grid-cols-2 gap-2 pt-1">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-ink">Ceiling Type</label>
            <select
              value={g.ceilingType}
              onChange={(e) => updateDimensions({ ceilingType: e.target.value as CeilingType })}
              className="w-full rounded-lg border border-border bg-surface-elevated px-2 py-1.5 text-xs text-ink"
            >
              <option value="flat">Flat Ceiling</option>
              <option value="sloped">Sloped Ceiling</option>
              <option value="open">Open / Exterior</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-ink">Wall Thickness</label>
            <select
              value={g.wallThicknessM}
              onChange={(e) => updateDimensions({ wallThicknessM: Number(e.target.value) })}
              className="w-full rounded-lg border border-border bg-surface-elevated px-2 py-1.5 text-xs text-ink"
            >
              <option value={0.1}>100 mm (4″)</option>
              <option value={0.15}>150 mm (6″)</option>
              <option value={0.23}>230 mm (9″)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Optional Advanced Custom Shape & Structural Mode */}
      <div className="rounded-xl border border-border bg-surface p-3">
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          data-testid="toggle-advanced-geometry"
          className="flex w-full items-center justify-between text-xs font-semibold text-ink"
        >
          <span>Custom Shape & Openings (Advanced)</span>
          <span className="text-brand">{showAdvanced ? 'Hide' : 'Show'}</span>
        </button>

        {showAdvanced && (
          <div className="mt-3 space-y-3 border-t border-border/70 pt-3">
            <div>
              <label className="mb-1.5 block text-[11px] font-medium text-ink-muted">
                Room Shape
              </label>
              <div className="grid grid-cols-3 gap-1">
                {SHAPES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => updateDimensions({ shapeMode: s.id })}
                    data-testid={`shape-${s.id}`}
                    className={`rounded-lg border px-2 py-1.5 text-[11px] font-medium ${
                      g.shapeMode === s.id
                        ? 'border-brand bg-brand text-white'
                        : 'border-border bg-surface-elevated text-ink'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {(g.shapeMode === 'l_shape' || g.shapeMode === 'u_shape') && (
              <div className="grid grid-cols-2 gap-2">
                <DimensionField
                  label="Cutout Width"
                  valueM={g.cutoutWidthM ?? g.widthM * 0.4}
                  unit={unit}
                  minM={0.6}
                  maxM={g.widthM - 0.6}
                  testId="input-cutout-width"
                  onChangeMeters={(cutoutWidthM) => updateDimensions({ cutoutWidthM })}
                />
                <DimensionField
                  label="Cutout Depth"
                  valueM={g.cutoutDepthM ?? g.lengthM * 0.4}
                  unit={unit}
                  minM={0.6}
                  maxM={g.lengthM - 0.6}
                  testId="input-cutout-depth"
                  onChangeMeters={(cutoutDepthM) => updateDimensions({ cutoutDepthM })}
                />
              </div>
            )}

            {/* Wall & Opening Editor */}
            {activeWall && (
              <div className="space-y-2 rounded-lg border border-border/80 bg-surface-elevated p-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-ink">
                    Wall: {activeWall.label}
                  </span>
                  <label className="flex items-center gap-1 text-[11px] text-ink-muted">
                    <input
                      type="checkbox"
                      checked={Boolean(activeWall.isOpen)}
                      onChange={(e) =>
                        updateWallSegment(activeWall.id, { isOpen: e.target.checked })
                      }
                    />
                    Open side
                  </label>
                </div>

                <div className="flex flex-wrap gap-1">
                  <button
                    type="button"
                    onClick={() => handleAddOpening('door')}
                    data-testid="add-door-btn"
                    className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-1 text-[11px] font-medium text-ink hover:border-brand"
                  >
                    <DoorOpen className="h-3 w-3" /> + Door
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddOpening('window')}
                    data-testid="add-window-btn"
                    className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-1 text-[11px] font-medium text-ink hover:border-brand"
                  >
                    <Plus className="h-3 w-3" /> Window
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddOpening('niche')}
                    className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-1 text-[11px] font-medium text-ink hover:border-brand"
                  >
                    <Plus className="h-3 w-3" /> Niche
                  </button>
                </div>

                {g.openings
                  .filter((o) => o.wallId === activeWall.id)
                  .map((op) => (
                    <div
                      key={op.id}
                      className="flex items-center justify-between gap-2 rounded border border-border/60 bg-surface px-2 py-1 text-[11px]"
                    >
                      <span className="font-medium text-ink">
                        {op.label} ({formatLength(op.widthM, unit)} ×{' '}
                        {formatLength(op.heightM, unit)})
                      </span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          step="0.1"
                          min="0.4"
                          max="4"
                          value={Number(op.widthM.toFixed(2))}
                          aria-label={`${op.label} width meters`}
                          onChange={(e) =>
                            updateOpening(op.id, {
                              widthM: Math.max(0.4, Number(e.target.value) || 0.9),
                            })
                          }
                          className="w-12 rounded border border-border px-1 py-0.5 text-[10px]"
                        />
                        <button
                          type="button"
                          onClick={() => removeOpening(op.id)}
                          aria-label={`Remove ${op.label}`}
                          className="text-ink-muted hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}

            {/* Partitions & Columns */}
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => addPartition(-0.8, 0, 0.8, 0)}
                className="rounded-lg border border-border bg-surface-elevated px-2.5 py-1 text-[11px] font-medium text-ink hover:border-brand"
              >
                + Add Partition
              </button>
              <button
                type="button"
                onClick={() => addColumn(0, 0)}
                className="rounded-lg border border-border bg-surface-elevated px-2.5 py-1 text-[11px] font-medium text-ink hover:border-brand"
              >
                + Add Column
              </button>
            </div>

            {g.partitions.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded border border-border px-2 py-1 text-[11px]"
              >
                <span>{p.label}</span>
                <button
                  type="button"
                  onClick={() => removePartition(p.id)}
                  className="text-red-600"
                >
                  Remove
                </button>
              </div>
            ))}
            {g.columns.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded border border-border px-2 py-1 text-[11px]"
              >
                <span>{c.label}</span>
                <button
                  type="button"
                  onClick={() => removeColumn(c.id)}
                  className="text-red-600"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {!validation.valid && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-2 text-[11px] text-red-700">
          {validation.errors.join(' ')}
        </div>
      )}
    </div>
  );
}
