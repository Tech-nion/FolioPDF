import React from 'react';
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  ConversionOptions,
  DocFileItem,
  MarginPreset,
  PageOrientation,
  PageSize,
  PdfQuality,
} from '../types/converter';
import { formatBytes } from '../utils/formatters';

interface FileQueueSidebarProps {
  items: DocFileItem[];
  selectedId: string | null;
  options: ConversionOptions;
  isConvertingBatch: boolean;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
  onClearAll: () => void;
  onAddMoreClick: () => void;
  onOptionsChange: (next: ConversionOptions) => void;
  onConvertSingle: (id: string) => void;
  onConvertAll: () => void;
  onDownloadSingle: (item: DocFileItem) => void;
  onDownloadAllZip: () => void;
}

export const FileQueueSidebar: React.FC<FileQueueSidebarProps> = ({
  items,
  selectedId,
  options,
  isConvertingBatch,
  onSelect,
  onRemove,
  onClearAll,
  onAddMoreClick,
  onOptionsChange,
  onConvertSingle,
  onConvertAll,
  onDownloadSingle,
  onDownloadAllZip,
}) => {
  const selectedItem = items.find((i) => i.id === selectedId) ?? items[0] ?? null;
  const completedItems = items.filter((i) => i.status === 'done' && i.pdfBlob);
  const pendingOrErrorItems = items.filter((i) => i.status !== 'done');
  const anyConverting = items.some((i) => i.status === 'converting') || isConvertingBatch;

  const updateOption = <K extends keyof ConversionOptions>(
    key: K,
    value: ConversionOptions[K]
  ) => {
    onOptionsChange({ ...options, [key]: value });
  };

  return (
    <aside className="w-full lg:w-[370px] shrink-0 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col divide-y divide-slate-200">
      {/* Queue Header & File List */}
      <div className="p-5">
        <div className="flex items-center justify-between gap-4 mb-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Documents (<span className="tabular-nums">{items.length}</span>)
          </h2>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onAddMoreClick}
              disabled={anyConverting}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add Files
            </button>
            <button
              type="button"
              onClick={onClearAll}
              disabled={anyConverting}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Clear
            </button>
          </div>
        </div>

        <ul className="space-y-1.5 max-h-60 overflow-y-auto pr-0.5">
          {items.map((item) => {
            const isSelected = selectedItem?.id === item.id;
            return (
              <li
                key={item.id}
                className={`rounded-lg border transition-colors ${
                  isSelected
                    ? 'border-blue-700 bg-blue-50/40'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start gap-2.5 p-2.5">
                  <button
                    type="button"
                    onClick={() => onSelect(item.id)}
                    className="flex-1 min-w-0 text-left cursor-pointer focus-visible:outline-none"
                  >
                    <div className="flex items-center gap-2">
                      <FileText
                        className={`w-4 h-4 shrink-0 ${
                          isSelected ? 'text-blue-700' : 'text-slate-400'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="text-sm font-medium text-slate-900 truncate">
                        {item.name}
                      </span>
                    </div>

                    <div className="mt-1 pl-6 flex items-center gap-1.5 text-xs text-slate-500 tabular-nums">
                      <span>{formatBytes(item.sizeBytes)}</span>
                      <span aria-hidden="true">·</span>
                      {item.status === 'ready' && <span>Ready to convert</span>}
                      {item.status === 'converting' && (
                        <span className="inline-flex items-center gap-1 text-blue-700 font-medium">
                          <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                          Converting {item.progress}%
                        </span>
                      )}
                      {item.status === 'done' && (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                          PDF ready ({item.pageCount ?? 1}p)
                        </span>
                      )}
                      {item.status === 'error' && (
                        <span className="inline-flex items-center gap-1 text-red-700 font-medium">
                          <AlertCircle className="w-3 h-3" aria-hidden="true" />
                          Conversion failed
                        </span>
                      )}
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    {item.status === 'done' && item.pdfBlob && (
                      <button
                        type="button"
                        onClick={() => onDownloadSingle(item)}
                        title={`Download ${item.baseName}.pdf`}
                        aria-label={`Download ${item.baseName}.pdf`}
                        className="p-1.5 rounded-md text-blue-700 hover:bg-blue-100/70 transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onRemove(item.id)}
                      disabled={item.status === 'converting'}
                      title={`Remove ${item.name}`}
                      aria-label={`Remove ${item.name}`}
                      className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-40"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {item.status === 'converting' && (
                  <div className="h-0.5 w-full bg-slate-200 overflow-hidden rounded-b-lg">
                    <div
                      className="h-full bg-blue-700 transition-all duration-150"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      {/* PDF Configuration Controls */}
      <div className="p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">PDF Page Setup</h2>

        {/* Page Size */}
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">
            Paper Size
          </label>
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
            {(['a4', 'letter', 'legal'] as PageSize[]).map((size) => (
              <button
                key={size}
                type="button"
                disabled={anyConverting}
                onClick={() => updateOption('pageSize', size)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  options.pageSize === size
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {size === 'a4' ? 'A4' : size === 'letter' ? 'US Letter' : 'Legal'}
              </button>
            ))}
          </div>
        </div>

        {/* Orientation */}
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">
            Orientation
          </label>
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
            {(['portrait', 'landscape'] as PageOrientation[]).map((orient) => (
              <button
                key={orient}
                type="button"
                disabled={anyConverting}
                onClick={() => updateOption('orientation', orient)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer capitalize ${
                  options.orientation === orient
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {orient}
              </button>
            ))}
          </div>
        </div>

        {/* Margins & Quality */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="margin-select"
              className="block text-xs font-medium text-slate-600 mb-1.5"
            >
              Margins
            </label>
            <select
              id="margin-select"
              value={options.margins}
              disabled={anyConverting}
              onChange={(e) => updateOption('margins', e.target.value as MarginPreset)}
              className="w-full h-9 px-2.5 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              <option value="original">Original (.docx)</option>
              <option value="standard">Standard (20 mm)</option>
              <option value="narrow">Narrow (12 mm)</option>
              <option value="wide">Wide (25 mm)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="quality-select"
              className="block text-xs font-medium text-slate-600 mb-1.5"
            >
              Export Resolution
            </label>
            <select
              id="quality-select"
              value={options.quality}
              disabled={anyConverting}
              onChange={(e) => updateOption('quality', e.target.value as PdfQuality)}
              className="w-full h-9 px-2.5 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              <option value="standard">Standard (150 DPI)</option>
              <option value="high">Print High (240 DPI)</option>
            </select>
          </div>
        </div>

        {/* Footer Page Numbers */}
        <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={options.includePageNumbers}
            disabled={anyConverting}
            onChange={(e) => updateOption('includePageNumbers', e.target.checked)}
            className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
          />
          <span className="text-xs font-medium text-slate-700">
            Add footer page numbers (Page 1 of N)
          </span>
        </label>
      </div>

      {/* Action Buttons */}
      <div className="p-5 bg-slate-50/60 space-y-2.5">
        {items.length === 1 && selectedItem ? (
          <>
            {selectedItem.status === 'done' && selectedItem.pdfBlob ? (
              <>
                <button
                  type="button"
                  onClick={() => onDownloadSingle(selectedItem)}
                  className="w-full py-2.5 px-4 inline-flex items-center justify-center gap-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  Download PDF ({formatBytes(selectedItem.pdfSizeBytes ?? 0)})
                </button>
                <button
                  type="button"
                  disabled={anyConverting}
                  onClick={() => onConvertSingle(selectedItem.id)}
                  className="w-full py-2 px-4 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
                >
                  Re-convert with Current Settings
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={anyConverting}
                onClick={() => onConvertSingle(selectedItem.id)}
                className="w-full py-2.5 px-4 inline-flex items-center justify-center gap-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
              >
                {anyConverting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    Generating PDF...
                  </>
                ) : (
                  'Convert & Download PDF'
                )}
              </button>
            )}
          </>
        ) : (
          <>
            {pendingOrErrorItems.length > 0 && (
              <button
                type="button"
                disabled={anyConverting}
                onClick={onConvertAll}
                className="w-full py-2.5 px-4 inline-flex items-center justify-center gap-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
              >
                {anyConverting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    Converting Batch...
                  </>
                ) : (
                  `Convert All (${items.length} Files)`
                )}
              </button>
            )}

            {completedItems.length > 0 && (
              <button
                type="button"
                disabled={anyConverting}
                onClick={onDownloadAllZip}
                className={`w-full py-2.5 px-4 inline-flex items-center justify-center gap-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60 ${
                  pendingOrErrorItems.length === 0
                    ? 'text-white bg-blue-700 hover:bg-blue-800'
                    : 'text-slate-800 bg-white border border-slate-300 hover:bg-slate-50'
                }`}
              >
                <Archive className="w-4 h-4" aria-hidden="true" />
                Download All as ZIP ({completedItems.length})
              </button>
            )}

            {pendingOrErrorItems.length === 0 && completedItems.length > 0 && (
              <button
                type="button"
                disabled={anyConverting}
                onClick={onConvertAll}
                className="w-full py-2 px-4 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                Re-convert All with Current Settings
              </button>
            )}
          </>
        )}
      </div>
    </aside>
  );
};
