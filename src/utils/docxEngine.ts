import { renderAsync } from 'docx-preview';
import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';
import JSZip from 'jszip';
import { ConversionOptions, DocFileItem, DocumentStats } from '../types/converter';
import { getFileExtension, getMarginMm, getPageDimensionsMm } from './formatters';

type DetectedFormat = 'docx' | 'rtf' | 'html' | 'legacy-doc' | 'markdown' | 'text';

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function stripRtf(raw: string): string[] {
  const withoutGroups = raw
    .replace(
      /\{\\(?:fonttbl|colortbl|stylesheet|info|pict|object|header|footer)[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/g,
      ''
    )
    .replace(/\\par[d]?/g, '\n')
    .replace(/\\line/g, '\n')
    .replace(/\\tab/g, '    ')
    .replace(/\\'[0-9a-fA-F]{2}/g, '')
    .replace(/\\[a-zA-Z]+-?\d* ?/g, '')
    .replace(/[{}]/g, '');

  return withoutGroups
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function extractLegacyDocLines(buffer: ArrayBuffer): string[] {
  const bytes = new Uint8Array(buffer);
  const chunks: string[] = [];

  // Scan printable ASCII runs (common in older Word documents)
  let current = '';
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if (b === 13 || b === 10) {
      if (current.trim().length >= 3) chunks.push(current.trim());
      current = '';
    } else if (b >= 32 && b <= 126) {
      current += String.fromCharCode(b);
    } else if (b === 9) {
      current += ' ';
    } else {
      if (current.trim().length >= 8) chunks.push(current.trim());
      current = '';
    }
  }
  if (current.trim().length >= 8) chunks.push(current.trim());

  // Filter out OLE container headers / binary metadata strings
  const noisePattern =
    /^(Root Entry|WordDocument|1Table|0Table|SummaryInformation|DocumentSummaryInformation|CompObj|Microsoft Word|Normal\.dotm?|Times New Roman|Calibri|Cambria|Arial|Heading \d|Default Paragraph Font|Table Normal|No List)$/i;

  const cleaned = chunks.filter((line) => {
    if (noisePattern.test(line)) return false;
    const alphaCount = (line.match(/[a-zA-Z]/g) ?? []).length;
    return alphaCount >= 4 && alphaCount / line.length > 0.45;
  });

  // Deduplicate consecutive identical strings
  return cleaned.filter((line, idx) => idx === 0 || line !== cleaned[idx - 1]);
}

function stripHtmlToLines(html: string): string[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const text = doc.body?.innerText || doc.body?.textContent || '';
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
}

async function detectFileFormat(file: File): Promise<{
  format: DetectedFormat;
  formatNote?: string;
}> {
  const ext = getFileExtension(file.name);
  const headBuf = await file.slice(0, 512).arrayBuffer();
  const bytes = new Uint8Array(headBuf);

  // ZIP / OOXML magic bytes: PK\x03\x04
  if (bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
    return { format: 'docx' };
  }

  const headText = new TextDecoder('utf-8', { fatal: false }).decode(bytes).trimStart();
  if (headText.startsWith('{\\rtf')) {
    return { format: 'rtf' };
  }
  if (/^<!doctype\s+html|^<html|^<head|^<meta|^<body/i.test(headText)) {
    return { format: 'html' };
  }

  // OLE2 Compound Document magic bytes: D0 CF 11 E0 A1 B1 1A E1
  if (
    bytes.length >= 8 &&
    bytes[0] === 0xd0 &&
    bytes[1] === 0xcf &&
    bytes[2] === 0x11 &&
    bytes[3] === 0xe0
  ) {
    return {
      format: 'legacy-doc',
      formatNote:
        'Legacy Word 97–2003 (.doc) detected: extracted readable text layout. Save as .docx for full styling.',
    };
  }

  if (ext === 'docx') return { format: 'docx' };
  if (ext === 'rtf') return { format: 'rtf' };
  if (ext === 'md') return { format: 'markdown' };
  if (ext === 'doc') {
    return {
      format: 'legacy-doc',
      formatNote: 'Legacy .doc file: extracted readable text layout.',
    };
  }
  return { format: 'text' };
}

export async function extractDocumentStats(
  file: File
): Promise<{ stats: DocumentStats; formatNote?: string }> {
  const { format, formatNote } = await detectFileFormat(file);

  if (format === 'docx') {
    try {
      const buffer = await file.arrayBuffer();
      const zip = await JSZip.loadAsync(buffer);
      const docXmlFile = zip.file('word/document.xml');
      const coreXmlFile = zip.file('docProps/core.xml');

      let wordCount = 0;
      let paragraphCount = 0;
      let tableCount = 0;
      let imageCount = 0;

      if (docXmlFile) {
        const xml = await docXmlFile.async('string');
        const textMatches = xml.match(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g) ?? [];
        const combinedText = textMatches
          .map((tag) => decodeXmlEntities(tag.replace(/<[^>]+>/g, '')))
          .join(' ')
          .trim();
        wordCount = combinedText ? combinedText.split(/\s+/).filter(Boolean).length : 0;
        paragraphCount = (xml.match(/<w:p[\s>]/g) ?? []).length;
        tableCount = (xml.match(/<w:tbl[\s>]/g) ?? []).length;
        imageCount = (xml.match(/<w:drawing[\s>]|<w:pict[\s>]/g) ?? []).length;
      }

      let title: string | undefined;
      let author: string | undefined;

      if (coreXmlFile) {
        const coreXml = await coreXmlFile.async('string');
        const titleMatch = coreXml.match(/<dc:title>([\s\S]*?)<\/dc:title>/);
        const authorMatch = coreXml.match(/<dc:creator>([\s\S]*?)<\/dc:creator>/);
        if (titleMatch?.[1]?.trim()) title = decodeXmlEntities(titleMatch[1].trim());
        if (authorMatch?.[1]?.trim()) author = decodeXmlEntities(authorMatch[1].trim());
      }

      return {
        stats: { wordCount, paragraphCount, tableCount, imageCount, title, author },
        formatNote,
      };
    } catch {
      return {
        stats: { wordCount: 0, paragraphCount: 0, tableCount: 0, imageCount: 0 },
        formatNote,
      };
    }
  }

  let lines: string[] = [];
  if (format === 'legacy-doc') {
    const buffer = await file.arrayBuffer();
    lines = extractLegacyDocLines(buffer);
  } else {
    const raw = await file.text();
    lines =
      format === 'rtf'
        ? stripRtf(raw)
        : format === 'html'
          ? stripHtmlToLines(raw)
          : raw.split(/\r?\n/);
  }

  const fullText = lines.join(' ').trim();
  const wordCount = fullText ? fullText.split(/\s+/).filter(Boolean).length : 0;

  return {
    stats: {
      wordCount,
      paragraphCount: lines.filter((l) => l.trim().length > 0).length,
      tableCount: 0,
      imageCount: 0,
    },
    formatNote,
  };
}

export async function renderDocumentToContainer(
  file: File,
  container: HTMLElement,
  options: ConversionOptions
): Promise<void> {
  container.innerHTML = '';
  const { format } = await detectFileFormat(file);
  const { widthMm, heightMm } = getPageDimensionsMm(options.pageSize, options.orientation);

  if (format === 'docx') {
    const buffer = await file.arrayBuffer();
    await renderAsync(buffer, container, undefined, {
      className: 'docx-sheet',
      inWrapper: true,
      ignoreWidth: false,
      ignoreHeight: false,
      ignoreFonts: false,
      breakPages: true,
      experimental: false,
      trimXmlDeclaration: true,
      useBase64URL: true,
    });

    const sections = container.querySelectorAll<HTMLElement>('section.docx-sheet');
    if (sections.length === 0) {
      throw new Error('This .docx file does not contain any renderable document sections.');
    }

    sections.forEach((section) => {
      section.style.width = `${widthMm}mm`;
      section.style.minHeight = `${heightMm}mm`;
      if (options.margins !== 'original') {
        const marginMm = getMarginMm(options.margins);
        section.style.padding = `${marginMm}mm`;
      }
    });
    return;
  }

  let lines: string[] = [];
  if (format === 'legacy-doc') {
    const buffer = await file.arrayBuffer();
    lines = extractLegacyDocLines(buffer);
    if (lines.length === 0) {
      throw new Error(
        'Could not extract readable text from this legacy .doc binary file. Please save it as .docx in Word or Google Docs and re-upload.'
      );
    }
  } else {
    const raw = await file.text();
    lines =
      format === 'rtf'
        ? stripRtf(raw)
        : format === 'html'
          ? stripHtmlToLines(raw)
          : raw.split(/\r?\n/);
  }

  const marginMm = getMarginMm(options.margins);
  const wrapper = document.createElement('div');
  wrapper.className = 'docx-sheet-wrapper';

  const section = document.createElement('section');
  section.className = 'docx-sheet';
  section.style.width = `${widthMm}mm`;
  section.style.minHeight = `${heightMm}mm`;
  section.style.padding = `${marginMm}mm`;
  section.style.fontFamily = '"DM Sans", Georgia, serif';
  section.style.fontSize = '11pt';
  section.style.lineHeight = '1.6';
  section.style.color = '#1e293b';

  if (lines.length === 0) {
    const emptyP = document.createElement('p');
    emptyP.textContent = '(Empty document)';
    emptyP.style.color = '#64748b';
    section.appendChild(emptyP);
  } else {
    lines.forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed) {
        const spacer = document.createElement('div');
        spacer.style.height = '10pt';
        section.appendChild(spacer);
        return;
      }

      if (format === 'markdown' && /^#{1,3}\s+/.test(trimmed)) {
        const level = trimmed.match(/^(#{1,3})/)?.[1].length ?? 1;
        const heading = document.createElement(`h${level}`);
        heading.textContent = trimmed.replace(/^#{1,3}\s+/, '');
        heading.style.fontWeight = '700';
        heading.style.color = '#0f172a';
        heading.style.marginTop = level === 1 ? '0pt' : '14pt';
        heading.style.marginBottom = '6pt';
        heading.style.fontSize = level === 1 ? '18pt' : level === 2 ? '14pt' : '12pt';
        section.appendChild(heading);
        return;
      }

      const p = document.createElement('p');
      p.textContent = line;
      p.style.marginBottom = '6pt';
      p.style.whiteSpace = 'pre-wrap';
      section.appendChild(p);
    });
  }

  wrapper.appendChild(section);
  container.appendChild(wrapper);
}

interface BlockBox {
  top: number;
  bottom: number;
}

function collectBlockBounds(section: HTMLElement): BlockBox[] {
  const sectionRect = section.getBoundingClientRect();
  const blocks = section.querySelectorAll<HTMLElement>(
    'p, h1, h2, h3, h4, h5, h6, tr, li, blockquote, pre, figure, img'
  );
  const boxes: BlockBox[] = [];

  blocks.forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.height <= 0) return;
    boxes.push({
      top: rect.top - sectionRect.top,
      bottom: rect.bottom - sectionRect.top,
    });
  });

  return boxes.sort((a, b) => a.top - b.top);
}

function resolveSectionMarginsMm(
  section: HTMLElement,
  options: ConversionOptions
): { top: number; right: number; bottom: number; left: number } {
  if (options.margins !== 'original') {
    const m = getMarginMm(options.margins);
    return { top: m, right: m, bottom: m, left: m };
  }

  const computed = window.getComputedStyle(section);
  const pxToMm = 25.4 / 96;
  const clamp = (val: number) => Math.min(40, Math.max(8, val));

  const top = clamp((parseFloat(computed.paddingTop) || 75) * pxToMm);
  const right = clamp((parseFloat(computed.paddingRight) || 75) * pxToMm);
  const bottom = clamp((parseFloat(computed.paddingBottom) || 75) * pxToMm);
  const left = clamp((parseFloat(computed.paddingLeft) || 75) * pxToMm);

  return { top, right, bottom, left };
}

export async function convertFileToPdf(
  file: File,
  options: ConversionOptions,
  title: string,
  onProgress?: (pct: number) => void
): Promise<{ blob: Blob; pageCount: number; pagePreviewUrls: string[] }> {
  onProgress?.(10);

  const stage = document.createElement('div');
  stage.className = 'docx-capture-stage';
  stage.style.position = 'fixed';
  stage.style.left = '-100000px';
  stage.style.top = '0';
  stage.style.backgroundColor = '#ffffff';
  stage.style.zIndex = '-1';
  document.body.appendChild(stage);

  try {
    await renderDocumentToContainer(file, stage, options);
    onProgress?.(35);

    const sections = Array.from(stage.querySelectorAll<HTMLElement>('section.docx-sheet'));
    if (sections.length === 0) {
      throw new Error('Could not extract printable content from this document.');
    }

    const { widthMm: pageWidthMm, heightMm: pageHeightMm } = getPageDimensionsMm(
      options.pageSize,
      options.orientation
    );

    const pdf = new jsPDF({
      orientation: options.orientation,
      unit: 'mm',
      format: [pageWidthMm, pageHeightMm],
      compress: true,
    });

    pdf.setProperties({
      title,
      creator: 'FolioPDF',
    });

    const captureScale = options.quality === 'high' ? 2.5 : 1.75;
    const collectedPages: Array<{
      imgData: string;
      margins: { top: number; right: number; bottom: number; left: number };
      contentWidthMm: number;
      sliceHeightMm: number;
      aspectRatio: number;
    }> = [];

    for (let sIdx = 0; sIdx < sections.length; sIdx++) {
      const section = sections[sIdx];
      const margins = resolveSectionMarginsMm(section, options);
      const contentWidthMm = Math.max(40, pageWidthMm - margins.left - margins.right);
      const contentHeightMm = Math.max(40, pageHeightMm - margins.top - margins.bottom);

      section.style.padding = '0px';
      section.style.width = `${contentWidthMm}mm`;
      section.style.minHeight = '0px';
      section.style.height = 'auto';

      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

      const sectionHeightDomPx = Math.max(1, section.offsetHeight);
      const domBoxes = collectBlockBounds(section);

      const fullCanvas = await html2canvas(section, {
        scale: captureScale,
        backgroundColor: '#ffffff',
        useCORS: true,
        allowTaint: false,
        logging: false,
      });

      const canvasScaleY = fullCanvas.height / sectionHeightDomPx;
      const pxPerMmCanvas = fullCanvas.width / contentWidthMm;
      const maxSliceHeightCanvasPx = Math.floor(contentHeightMm * pxPerMmCanvas);

      const sliceRanges: Array<{ startY: number; heightY: number }> = [];
      let cursorY = 0;

      while (cursorY < fullCanvas.height - 2) {
        let targetEndY = Math.min(fullCanvas.height, cursorY + maxSliceHeightCanvasPx);

        if (targetEndY < fullCanvas.height) {
          const domTargetEnd = targetEndY / canvasScaleY;
          const domCursor = cursorY / canvasScaleY;

          const straddling = domBoxes.find(
            (box) =>
              box.top > domCursor + 12 &&
              box.top < domTargetEnd &&
              box.bottom > domTargetEnd &&
              box.bottom - box.top < maxSliceHeightCanvasPx / canvasScaleY
          );

          if (straddling) {
            const snappedCanvasY = Math.floor((straddling.top - 2) * canvasScaleY);
            if (snappedCanvasY > cursorY + 40) {
              targetEndY = snappedCanvasY;
            }
          }
        }

        const sliceHeight = Math.max(1, targetEndY - cursorY);
        sliceRanges.push({ startY: cursorY, heightY: sliceHeight });
        cursorY = targetEndY;
      }

      if (sliceRanges.length === 0) {
        sliceRanges.push({ startY: 0, heightY: fullCanvas.height });
      }

      for (const slice of sliceRanges) {
        const pageCanvas = document.createElement('canvas');
        pageCanvas.width = fullCanvas.width;
        pageCanvas.height = slice.heightY;

        const ctx = pageCanvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
          ctx.drawImage(
            fullCanvas,
            0,
            slice.startY,
            fullCanvas.width,
            slice.heightY,
            0,
            0,
            fullCanvas.width,
            slice.heightY
          );
        }

        const sliceHeightMm = (slice.heightY / fullCanvas.width) * contentWidthMm;
        const imgData = pageCanvas.toDataURL('image/png');

        if (collectedPages.length > 0) {
          pdf.addPage([pageWidthMm, pageHeightMm], options.orientation);
        }

        pdf.addImage(
          imgData,
          'PNG',
          margins.left,
          margins.top,
          contentWidthMm,
          sliceHeightMm,
          undefined,
          'FAST'
        );

        collectedPages.push({
          imgData,
          margins,
          contentWidthMm,
          sliceHeightMm,
          aspectRatio: pageWidthMm / pageHeightMm,
        });
      }

      const progressPct = 35 + Math.round(((sIdx + 1) / sections.length) * 50);
      onProgress?.(progressPct);
    }

    const totalPagesAdded = collectedPages.length;

    if (options.includePageNumbers && totalPagesAdded > 0) {
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8.5);
      pdf.setTextColor(100, 116, 139);
      for (let p = 1; p <= totalPagesAdded; p++) {
        pdf.setPage(p);
        pdf.text(`Page ${p} of ${totalPagesAdded}`, pageWidthMm / 2, pageHeightMm - 7, {
          align: 'center',
        });
      }
    }

    // Build crisp full-sheet preview images (with margins & optional page numbers)
    const pagePreviewUrls: string[] = await Promise.all(
      collectedPages.map(async (pageInfo, idx) => {
        const previewWidthPx = 794;
        const previewHeightPx = Math.round(previewWidthPx / pageInfo.aspectRatio);
        const sheetCanvas = document.createElement('canvas');
        sheetCanvas.width = previewWidthPx;
        sheetCanvas.height = previewHeightPx;
        const ctx = sheetCanvas.getContext('2d');

        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, previewWidthPx, previewHeightPx);

          const img = new Image();
          img.src = pageInfo.imgData;
          await new Promise<void>((resolve) => {
            img.onload = () => resolve();
            img.onerror = () => resolve();
          });

          const scaleX = previewWidthPx / pageWidthMm;
          const scaleY = previewHeightPx / pageHeightMm;
          ctx.drawImage(
            img,
            pageInfo.margins.left * scaleX,
            pageInfo.margins.top * scaleY,
            pageInfo.contentWidthMm * scaleX,
            pageInfo.sliceHeightMm * scaleY
          );

          if (options.includePageNumbers) {
            ctx.fillStyle = '#64748b';
            ctx.font = '12px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(
              `Page ${idx + 1} of ${totalPagesAdded}`,
              previewWidthPx / 2,
              previewHeightPx - 7 * scaleY
            );
          }
        }

        return sheetCanvas.toDataURL('image/png');
      })
    );

    onProgress?.(100);
    const blob = pdf.output('blob');
    return { blob, pageCount: totalPagesAdded, pagePreviewUrls };
  } finally {
    document.body.removeChild(stage);
  }
}

export async function buildZipBundle(items: DocFileItem[]): Promise<Blob> {
  const zip = new JSZip();
  const usedNames = new Set<string>();

  for (const item of items) {
    if (!item.pdfBlob) continue;
    let fileName = `${item.baseName}.pdf`;
    let counter = 2;
    while (usedNames.has(fileName.toLowerCase())) {
      fileName = `${item.baseName}_${counter}.pdf`;
      counter += 1;
    }
    usedNames.add(fileName.toLowerCase());
    zip.file(fileName, item.pdfBlob);
  }

  return zip.generateAsync({ type: 'blob' });
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}
