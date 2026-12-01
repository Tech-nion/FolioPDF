import React, { useRef, useState } from 'react';
import { FileText, Upload } from 'lucide-react';

interface DropZoneProps {
  onFilesAdded: (files: FileList | File[]) => void;
  onLoadSample: () => void;
  isLoadingSample: boolean;
}

export const DropZone: React.FC<DropZoneProps> = ({
  onFilesAdded,
  onLoadSample,
  isLoadingSample,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesAdded(e.dataTransfer.files);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFilesAdded(e.target.files);
      e.target.value = '';
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="p-6 sm:p-10">
        <div
          role="button"
          tabIndex={0}
          aria-label="Drop Word documents here or press Enter to browse files"
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={`rounded-lg border-2 border-dashed px-6 py-14 sm:py-16 text-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 ${
            isDragging
              ? 'border-blue-700 bg-blue-50/60'
              : 'border-slate-300 bg-slate-50/50 hover:border-slate-400 hover:bg-slate-50'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            multiple
            accept=".docx,.rtf,.md,.txt,.doc"
            onChange={handleInputChange}
            className="sr-only"
          />

          <div className="mx-auto mb-5 w-12 h-12 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-blue-700">
            <Upload className="w-5 h-5" aria-hidden="true" />
          </div>

          <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">
            Drop Word documents here
          </h2>
          <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
            Supports .docx, .rtf, .md, and .txt files — select single or multiple documents for batch PDF conversion.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                inputRef.current?.click();
              }}
              className="px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
            >
              Choose Word Files
            </button>

            <button
              type="button"
              disabled={isLoadingSample}
              onClick={(e) => {
                e.stopPropagation();
                onLoadSample();
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 hover:text-slate-900 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
            >
              <FileText className="w-4 h-4 text-slate-500" aria-hidden="true" />
              {isLoadingSample ? 'Preparing Sample...' : 'Load Sample Document'}
            </button>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-200 grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200 bg-slate-50/40">
        <div className="p-5 sm:px-6">
          <h3 className="text-sm font-semibold text-slate-900">OOXML Layout Parsing</h3>
          <p className="mt-1 text-sm text-slate-600 leading-relaxed">
            Preserves headings, tables, embedded images, fonts, and inline text styling from .docx files.
          </p>
        </div>
        <div className="p-5 sm:px-6">
          <h3 className="text-sm font-semibold text-slate-900">Print-Ready Pagination</h3>
          <p className="mt-1 text-sm text-slate-600 leading-relaxed">
            Choose A4, US Letter, or Legal paper sizes with clean paragraph-aware page boundaries.
          </p>
        </div>
        <div className="p-5 sm:px-6">
          <h3 className="text-sm font-semibold text-slate-900">Local Browser Processing</h3>
          <p className="mt-1 text-sm text-slate-600 leading-relaxed">
            Files are parsed and exported in your browser memory without uploading to external servers.
          </p>
        </div>
      </div>
    </div>
  );
};
