import { MarginPreset, PageOrientation, PageSize } from '../types/converter';

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, i);
  return `${value >= 10 || i === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[i]}`;
}

export function getFileExtension(fileName: string): string {
  const idx = fileName.lastIndexOf('.');
  return idx >= 0 ? fileName.slice(idx + 1).toLowerCase() : '';
}

export function getBaseName(fileName: string): string {
  const idx = fileName.lastIndexOf('.');
  return idx > 0 ? fileName.slice(0, idx) : fileName;
}

export function getPageDimensionsMm(
  pageSize: PageSize,
  orientation: PageOrientation
): { widthMm: number; heightMm: number } {
  const base =
    pageSize === 'letter'
      ? { widthMm: 215.9, heightMm: 279.4 }
      : pageSize === 'legal'
        ? { widthMm: 215.9, heightMm: 355.6 }
        : { widthMm: 210, heightMm: 297 };

  if (orientation === 'landscape') {
    return { widthMm: base.heightMm, heightMm: base.widthMm };
  }
  return base;
}

export function getMarginMm(preset: MarginPreset): number {
  switch (preset) {
    case 'narrow':
      return 12;
    case 'wide':
      return 25;
    case 'standard':
    case 'original':
    default:
      return 20;
  }
}
