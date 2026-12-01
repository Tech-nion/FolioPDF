import React, { useCallback, useEffect, useRef, useState } from 'react';
import { DocumentPreviewPane } from './components/DocumentPreviewPane';
import { DropZone } from './components/DropZone';
import { FileQueueSidebar } from './components/FileQueueSidebar';
import { Header } from './components/Header';
import { InfoSections } from './components/InfoSections';
import { ConversionOptions, DocFileItem } from './types/converter';
import {
  buildZipBundle,
  convertFileToPdf,
  extractDocumentStats,
  triggerBlobDownload,
} from './utils/docxEngine';
import { getBaseName, getFileExtension } from './utils/formatters';
import { createSampleDocxFile } from './utils/sampleDocx';

const DEFAULT_OPTIONS: ConversionOptions = {
  pageSize: 'a4',
  orientation: 'portrait',
  margins: 'original',
  quality: 'standard',
  includePageNumbers: false,
};

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function App() {
  const [items, setItems] = useState<DocFileItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [options, setOptions] = useState<ConversionOptions>(DEFAULT_OPTIONS);
  const [isLoadingSample, setIsLoadingSample] = useState(false);
  const [isConvertingBatch, setIsConvertingBatch] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const globalFileInputRef = useRef<HTMLInputElement | null>(null);
  const itemsRef = useRef<DocFileItem[]>(items);
  itemsRef.current = items;

  useEffect(() => {
    return () => {
      itemsRef.current.forEach((item) => {
        if (item.pdfUrl) URL.revokeObjectURL(item.pdfUrl);
      });
    };
  }, []);

  const addFiles = useCallback(async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    setNotice(null);
    const allowedExts = new Set(['docx', 'rtf', 'md', 'txt', 'doc']);
    const validFiles: File[] = [];
    const rejectedNames: string[] = [];

    for (const file of incoming) {
      const ext = getFileExtension(file.name);
      if (allowedExts.has(ext)) {
        validFiles.push(file);
      } else {
        rejectedNames.push(file.name);
      }
    }

    if (rejectedNames.length > 0) {
      setNotice(
        `Skipped unsupported file${rejectedNames.length > 1 ? 's' : ''}: ${rejectedNames.join(', ')}. Use .docx, .doc, .rtf, .md, or .txt.`
      );
    }

    if (validFiles.length === 0) return;

    const prepared: DocFileItem[] = await Promise.all(
      validFiles.map(async (file) => {
        const ext = getFileExtension(file.name);
        const { stats, formatNote } = await extractDocumentStats(file);

        return {
          id: makeId(),
          file,
          name: file.name,
          baseName: getBaseName(file.name),
          extension: ext,
          sizeBytes: file.size,
          status: 'ready',
          progress: 0,
          stats,
          formatNote,
        };
      })
    );

    setItems((prev) => [...prev, ...prepared]);
    setSelectedId((prevSelected) => prevSelected ?? prepared[0]?.id ?? null);
  }, []);

  const handleLoadSample = useCallback(async () => {
    setIsLoadingSample(true);
    try {
      const sampleFile = await createSampleDocxFile();
      await addFiles([sampleFile]);
    } catch {
      setNotice('Unable to generate the sample document.');
    } finally {
      setIsLoadingSample(false);
    }
  }, [addFiles]);

  const handleRemove = useCallback((id: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target?.pdfUrl) URL.revokeObjectURL(target.pdfUrl);
      const remaining = prev.filter((i) => i.id !== id);
      setSelectedId((currentSelected) =>
        currentSelected === id ? remaining[0]?.id ?? null : currentSelected
      );
      return remaining;
    });
  }, []);

  const handleClearAll = useCallback(() => {
    setItems((prev) => {
      prev.forEach((item) => {
        if (item.pdfUrl) URL.revokeObjectURL(item.pdfUrl);
      });
      return [];
    });
    setSelectedId(null);
    setNotice(null);
  }, []);

  const handleOptionsChange = useCallback((next: ConversionOptions) => {
    setOptions(next);
    setItems((prev) =>
      prev.map((item) => {
        if (item.status !== 'done') return item;
        if (item.pdfUrl) URL.revokeObjectURL(item.pdfUrl);
        return {
          ...item,
          status: 'ready',
          progress: 0,
          pdfBlob: undefined,
          pdfUrl: undefined,
          pdfSizeBytes: undefined,
          pageCount: undefined,
          pagePreviewUrls: undefined,
        };
      })
    );
  }, []);

  const convertSingleItem = useCallback(
    async (
      id: string,
      activeOptions: ConversionOptions,
      autoDownload: boolean
    ) => {
      const target = itemsRef.current.find((i) => i.id === id);
      if (!target) return;

      if (target.pdfUrl) URL.revokeObjectURL(target.pdfUrl);

      setItems((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status: 'converting',
                progress: 8,
                error: undefined,
                pdfBlob: undefined,
                pdfUrl: undefined,
                pagePreviewUrls: undefined,
              }
            : item
        )
      );

      try {
        const result = await convertFileToPdf(
          target.file,
          activeOptions,
          target.stats?.title || target.baseName,
          (pct) => {
            setItems((prev) =>
              prev.map((item) =>
                item.id === id ? { ...item, progress: pct } : item
              )
            );
          }
        );

        const pdfUrl = URL.createObjectURL(result.blob);
        setItems((prev) =>
          prev.map((item) =>
            item.id === id
              ? {
                  ...item,
                  status: 'done',
                  progress: 100,
                  pdfBlob: result.blob,
                  pdfUrl,
                  pdfSizeBytes: result.blob.size,
                  pageCount: result.pageCount,
                  pagePreviewUrls: result.pagePreviewUrls,
                }
              : item
          )
        );

        if (autoDownload) {
          triggerBlobDownload(result.blob, `${target.baseName}.pdf`);
        }
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'PDF generation failed for this file.';
        setItems((prev) =>
          prev.map((item) =>
            item.id === id
              ? {
                  ...item,
                  status: 'error',
                  progress: 0,
                  error: message,
                }
              : item
          )
        );
      }
    },
    []
  );

  const handleConvertSingle = useCallback(
    async (id: string) => {
      await convertSingleItem(id, options, true);
    },
    [convertSingleItem, options]
  );

  const handleConvertAll = useCallback(async () => {
    setIsConvertingBatch(true);
    const snapshotIds = itemsRef.current.map((i) => i.id);
    for (const id of snapshotIds) {
      await convertSingleItem(id, options, false);
    }
    setIsConvertingBatch(false);
  }, [convertSingleItem, options]);

  const handleDownloadSingle = useCallback((item: DocFileItem) => {
    if (!item.pdfBlob) return;
    triggerBlobDownload(item.pdfBlob, `${item.baseName}.pdf`);
  }, []);

  const handleDownloadAllZip = useCallback(async () => {
    const completed = itemsRef.current.filter((i) => i.status === 'done' && i.pdfBlob);
    if (completed.length === 0) return;
    const zipBlob = await buildZipBundle(completed);
    triggerBlobDownload(zipBlob, 'converted_pdfs.zip');
  }, []);

  const openFilePicker = useCallback(() => {
    globalFileInputRef.current?.click();
  }, []);

  const selectedItem = items.find((i) => i.id === selectedId) ?? items[0] ?? null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <input
        ref={globalFileInputRef}
        type="file"
        multiple
        accept=".docx,.rtf,.md,.txt,.doc"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            addFiles(e.target.files);
            e.target.value = '';
          }
        }}
        className="sr-only"
      />

      <Header onSelectFileClick={openFilePicker} />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-20">
        {/* Proposition Header */}
        <section id="converter" className="scroll-mt-24">
          <div className="max-w-3xl mb-8">
            <h1
              className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight leading-tight"
              style={{ textWrap: 'balance' }}
            >
              Convert Word documents to print-ready PDF
            </h1>
            <p className="mt-3 text-base text-slate-600 leading-relaxed">
              Client-side OOXML parsing <span aria-hidden="true">·</span> Preserves tables, typography, and embedded media <span aria-hidden="true">·</span> Private in-browser export
            </p>
          </div>

          {notice && (
            <div
              role="status"
              className="mb-6 px-4 py-3 bg-amber-50 border border-amber-200 rounded-lg flex items-center justify-between gap-4 text-sm text-amber-900"
            >
              <span>{notice}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="text-xs font-medium text-amber-800 hover:underline shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {items.length === 0 ? (
            <DropZone
              onFilesAdded={addFiles}
              onLoadSample={handleLoadSample}
              isLoadingSample={isLoadingSample}
            />
          ) : (
            <div className="flex flex-col lg:flex-row items-stretch gap-6">
              <FileQueueSidebar
                items={items}
                selectedId={selectedItem?.id ?? null}
                options={options}
                isConvertingBatch={isConvertingBatch}
                onSelect={setSelectedId}
                onRemove={handleRemove}
                onClearAll={handleClearAll}
                onAddMoreClick={openFilePicker}
                onOptionsChange={handleOptionsChange}
                onConvertSingle={handleConvertSingle}
                onConvertAll={handleConvertAll}
                onDownloadSingle={handleDownloadSingle}
                onDownloadAllZip={handleDownloadAllZip}
              />

              <DocumentPreviewPane
                item={selectedItem}
                options={options}
                onDownloadSingle={handleDownloadSingle}
              />
            </div>
          )}
        </section>

        <InfoSections />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm text-slate-600">
            <span className="font-semibold text-slate-900">FolioPDF</span>
            <span aria-hidden="true">·</span>
            <span>© {new Date().getFullYear()} FolioPDF. Local browser document conversion.</span>
          </div>
          <nav aria-label="Footer" className="flex items-center gap-6 text-sm text-slate-600">
            <a href="#converter" className="hover:text-slate-900 transition-colors">
              Converter
            </a>
            <a href="#how-it-works" className="hover:text-slate-900 transition-colors">
              How It Works
            </a>
            <a href="#formatting" className="hover:text-slate-900 transition-colors">
              Formatting
            </a>
            <a href="#faq" className="hover:text-slate-900 transition-colors">
              FAQ
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
