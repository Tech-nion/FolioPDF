export type PageSize = 'a4' | 'letter' | 'legal';
export type PageOrientation = 'portrait' | 'landscape';
export type MarginPreset = 'original' | 'standard' | 'narrow' | 'wide';
export type PdfQuality = 'standard' | 'high';

export interface ConversionOptions {
  pageSize: PageSize;
  orientation: PageOrientation;
  margins: MarginPreset;
  quality: PdfQuality;
  includePageNumbers: boolean;
}

export interface DocumentStats {
  wordCount: number;
  paragraphCount: number;
  tableCount: number;
  imageCount: number;
  title?: string;
  author?: string;
}

export type ConversionStatus = 'ready' | 'converting' | 'done' | 'error';

export interface DocFileItem {
  id: string;
  file: File;
  name: string;
  baseName: string;
  extension: string;
  sizeBytes: number;
  status: ConversionStatus;
  progress: number;
  error?: string;
  stats?: DocumentStats;
  formatNote?: string;
  pdfBlob?: Blob;
  pdfUrl?: string;
  pdfSizeBytes?: number;
  pageCount?: number;
  pagePreviewUrls?: string[];
}
