import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Download, Info, Loader2, ZoomIn, ZoomOut } from 'lucide-react';
import { ConversionOptions, DocFileItem } from '../types/converter';
import { renderDocumentToContainer } from '../utils/docxEngine';
import { formatBytes } from '../utils/formatters';

interface DocumentPreviewPaneProps {
  item: DocFileItem | null;
  options: ConversionOptions;
  onDownloadSingle: (item: DocFileItem) => void;
}

type PreviewTab = 'layout' | 'pdf';

export const DocumentPreviewPane: React.FC<DocumentPreviewPaneProps> = ({
  item,
  options,
  onDownloadSingle,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState<number>(80);
  const [isRendering, setIsRendering] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [tab, setTab] = useState<PreviewTab>('layout');
  const prevDoneRef = useRef<string | null>(null);

  // Switch automatically to PDF Output when a conversion completes, or back to layout when cleared
  useEffect(() => {
    const signature = item?.pagePreviewUrls?.length ? `${item.id}:${item.pdfSizeBytes}` : null;
    if (signature && signature !== prevDoneRef.current) {
      prevDoneRef.current = signature;
      setTab('pdf');
    } else if (!signature && tab === 'pdf') {
      prevDoneRef.current = null;
      setTab('layout');
    }
  }, [item?.id, item?.pagePreviewUrls?.length, item?.pdfSizeBytes, tab]);

  useEffect(() => {
    let cancelled = false;
    const container = stageRef.current;

    if (!item || !container || tab !== 'layout') return;

    setIsRendering(true);
    setRenderError(null);

    renderDocumentToContainer(item.file, container, options)
      .then(() => {
        if (!cancelled) setIsRendering(false);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setIsRendering(false);
          setRenderError(
            err instanceof Error
              ? err.message
              : 'Unable to parse this document for live preview.'
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [item?.id, item?.file, options, tab]);

  if (!item) {
    return null;
  }

  const pageLabel =
    options.pageSize === 'a4'
      ? 'A4'
      : options.pageSize === 'letter'
        ? 'US Letter'
        : 'Legal';
  const orientationLabel =
    options.orientation === 'portrait' ? 'Portrait' : 'Landscape';
  const hasPdfPreview = Boolean(item.pagePreviewUrls && item.pagePreviewUrls.length > 0);

  return (
    <section
      aria-label="Document Preview"
      className="flex-1 min-w-0 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
    >
      {/* Preview Toolbar */}
      <div className="px-4 sm:px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 bg-white">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-slate-900 truncate">
            {item.stats?.title || item.name}
          </h3>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 tabular-nums">
            <span>{pageLabel} {orientationLabel}</span>
            {item.stats && (
              <>
                <span aria-hidden="true">·</span>
                <span>{item.stats.wordCount.toLocaleString()} words</span>
                {item.stats.tableCount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {item.stats.tableCount}{' '}
                      {item.stats.tableCount === 1 ? 'table' : 'tables'}
                    </span>
                  </>
                )}
                {item.stats.imageCount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {item.stats.imageCount}{' '}
                      {item.stats.imageCount === 1 ? 'image' : 'images'}
                    </span>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {/* Segmented Tab: Layout vs Generated PDF */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setTab('layout')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'layout'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Document Layout
            </button>
            <button
              type="button"
              disabled={!hasPdfPreview}
              onClick={() => setTab('pdf')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                tab === 'pdf'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              PDF Output
            </button>
          </div>

          <div className="flex items-center gap-1 border border-slate-200 rounded-lg px-1.5 py-1 bg-white">
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => setZoom((z) => Math.max(50, z - 10))}
              className="p-1 text-slate-600 hover:text-slate-900 rounded cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <span className="w-10 text-center text-xs font-mono tabular-nums text-slate-700">
              {zoom}%
            </span>
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => setZoom((z) => Math.min(130, z + 10))}
              className="p-1 text-slate-600 hover:text-slate-900 rounded cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {item.formatNote && (
        <div className="px-4 sm:px-5 py-2.5 bg-blue-50 border-b border-blue-200 flex items-center gap-2 text-xs text-blue-900">
          <Info className="w-3.5 h-3.5 shrink-0 text-blue-700" aria-hidden="true" />
          <span>{item.formatNote}</span>
        </div>
      )}

      {/* Preview Canvas */}
      {tab === 'pdf' && hasPdfPreview && item.pagePreviewUrls ? (
        <div className="flex-1 flex flex-col bg-slate-100">
          <div className="px-5 py-2.5 bg-emerald-50 border-b border-emerald-200 flex flex-wrap items-center justify-between gap-4">
            <span className="text-xs font-medium text-emerald-900 tabular-nums">
              PDF ready ({item.pageCount ?? item.pagePreviewUrls.length}{' '}
              {(item.pageCount ?? item.pagePreviewUrls.length) === 1 ? 'page' : 'pages'} ·{' '}
              {formatBytes(item.pdfSizeBytes ?? 0)})
            </span>
            <button
              type="button"
              onClick={() => onDownloadSingle(item)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Save {item.baseName}.pdf
            </button>
          </div>

          <div className="flex-1 min-h-[540px] max-h-[700px] overflow-auto p-6 sm:p-8">
            <div className="flex flex-col items-center gap-6">
              {item.pagePreviewUrls.map((pageUrl, idx) => (
                <div
                  key={`${item.id}-page-${idx + 1}`}
                  className="bg-white border border-slate-200 shadow-sm origin-top transition-transform duration-150"
                  style={{
                    width: `${Math.round((720 * zoom) / 100)}px`,
                    maxWidth: '100%',
                  }}
                >
                  <img
                    src={pageUrl}
                    alt={`${item.baseName} PDF page ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-auto block"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="relative flex-1 bg-slate-100 min-h-[580px] max-h-[720px] overflow-auto p-6 sm:p-8">
          {isRendering && (
            <div className="absolute inset-0 z-10 bg-slate-100/80 backdrop-blur-[1px] flex items-center justify-center">
              <div className="inline-flex items-center gap-2.5 px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700">
                <Loader2 className="w-4 h-4 animate-spin text-blue-700" aria-hidden="true" />
                Rendering document layout...
              </div>
            </div>
          )}

          {renderError || item.status === 'error' ? (
            <div className="max-w-md mx-auto mt-16 bg-white border border-red-200 rounded-xl p-6 text-center">
              <div className="mx-auto mb-3 w-10 h-10 rounded-lg bg-red-50 flex items-center justify-center text-red-700">
                <AlertTriangle className="w-5 h-5" aria-hidden="true" />
              </div>
              <h4 className="text-sm font-semibold text-slate-900">
                Document could not be processed
              </h4>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                {renderError || item.error}
              </p>
            </div>
          ) : (
            <div
              className="mx-auto origin-top transition-transform duration-150"
              style={{
                transform: `scale(${zoom / 100})`,
                width: 'fit-content',
              }}
            >
              <div ref={stageRef} className="docx-preview-stage" />
            </div>
          )}
        </div>
      )}
    </section>
  );
};
