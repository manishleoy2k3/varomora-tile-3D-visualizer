import type { MeasurementUnit } from '../types';

const METERS_PER_INCH = 0.0254;
const METERS_PER_FOOT = 0.3048;

export function toMeters(value: number, unit: MeasurementUnit, inchesPart = 0): number {
  if (!Number.isFinite(value)) return 0;
  switch (unit) {
    case 'm':
      return value;
    case 'cm':
      return value / 100;
    case 'mm':
      return value / 1000;
    case 'in':
      return value * METERS_PER_INCH;
    case 'ft_in':
      return value * METERS_PER_FOOT + (Number.isFinite(inchesPart) ? inchesPart : 0) * METERS_PER_INCH;
  }
}

export function fromMeters(
  meters: number,
  unit: MeasurementUnit
): { primary: number; secondaryInches: number } {
  const safe = Number.isFinite(meters) ? Math.max(0, meters) : 0;
  switch (unit) {
    case 'm':
      return { primary: Number(safe.toFixed(2)), secondaryInches: 0 };
    case 'cm':
      return { primary: Math.round(safe * 100), secondaryInches: 0 };
    case 'mm':
      return { primary: Math.round(safe * 1000), secondaryInches: 0 };
    case 'in':
      return { primary: Number((safe / METERS_PER_INCH).toFixed(1)), secondaryInches: 0 };
    case 'ft_in': {
      const totalInches = Math.round(safe / METERS_PER_INCH);
      const feet = Math.floor(totalInches / 12);
      const inches = totalInches % 12;
      return { primary: feet, secondaryInches: inches };
    }
  }
}

export function formatLength(meters: number, unit: MeasurementUnit): string {
  const { primary, secondaryInches } = fromMeters(meters, unit);
  switch (unit) {
    case 'm':
      return `${primary.toFixed(2)} m`;
    case 'cm':
      return `${primary} cm`;
    case 'mm':
      return `${primary} mm`;
    case 'in':
      return `${primary} in`;
    case 'ft_in':
      return secondaryInches > 0 ? `${primary}′ ${secondaryInches}″` : `${primary}′`;
  }
}

export function formatArea(areaSqM: number, unit: MeasurementUnit): string {
  const sqFt = areaSqM * 10.7639104;
  if (unit === 'ft_in' || unit === 'in') {
    return `${sqFt.toFixed(1)} sq ft`;
  }
  return `${areaSqM.toFixed(2)} m²`;
}

export function getUnitLabel(unit: MeasurementUnit): string {
  switch (unit) {
    case 'ft_in':
      return 'Feet & Inches';
    case 'in':
      return 'Inches';
    case 'm':
      return 'Metres';
    case 'cm':
      return 'Centimetres';
    case 'mm':
      return 'Millimetres';
  }
}

export function validateDimensionMeters(
  meters: number,
  minM = 0.8,
  maxM = 40
): { valid: boolean; error?: string } {
  if (!Number.isFinite(meters) || meters <= 0) {
    return { valid: false, error: 'Dimension must be greater than zero' };
  }
  if (meters < minM) {
    return { valid: false, error: `Minimum dimension is ${minM} m` };
  }
  if (meters > maxM) {
    return { valid: false, error: `Maximum dimension is ${maxM} m` };
  }
  return { valid: true };
}
