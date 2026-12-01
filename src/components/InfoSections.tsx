import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    q: 'Are my Word documents uploaded to a remote server?',
    a: 'No. FolioPDF parses the .docx archive, composes the layout, and builds the PDF file entirely inside your browser memory. Your documents never leave your device.',
  },
  {
    q: 'Which file formats are supported?',
    a: 'Standard Word Open XML (.docx) files are supported with full layout, table, heading, and embedded image preservation. You can also convert .rtf, .md, and .txt files directly. Legacy binary .doc files (Word 97–2003) should be saved as .docx before converting.',
  },
  {
    q: 'Can I convert multiple documents at once?',
    a: 'Yes. Drop or select multiple files to load them into the batch queue. You can adjust paper size, orientation, and margins once and export all files together as a single ZIP archive.',
  },
  {
    q: 'How are page breaks handled on long documents?',
    a: 'Before slicing pages into the PDF, FolioPDF measures paragraph, heading, image, and table-row boundaries so lines of text are not sliced horizontally across page transitions.',
  },
];

export const InfoSections: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="space-y-20 mt-20">
      {/* How It Works */}
      <section id="how-it-works" className="scroll-mt-24">
        <div className="max-w-2xl mb-8">
          <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
            How conversion works
          </h2>
          <p className="mt-2 text-base text-slate-600 leading-relaxed">
            Three deterministic stages turn structured Word archives into portable, print-ready PDFs without server queues.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          <div className="p-6 sm:p-7">
            <h3 className="text-base font-semibold text-slate-900">
              01. Parse Document Structure
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Reads the .docx XML tree, paragraph styles, table borders, and embedded media directly in client memory.
            </p>
          </div>
          <div className="p-6 sm:p-7">
            <h3 className="text-base font-semibold text-slate-900">
              02. Compose Print Pages
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Applies your chosen paper format (A4, Letter, or Legal), orientation, and page margins with live visual preview.
            </p>
          </div>
          <div className="p-6 sm:p-7">
            <h3 className="text-base font-semibold text-slate-900">
              03. Export Standard PDF
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Generates a clean multi-page PDF document with optional footer numbering, ready for immediate download or batch ZIP export.
            </p>
          </div>
        </div>
      </section>

      {/* Formatting Fidelity */}
      <section id="formatting" className="scroll-mt-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5">
            <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
              Built for clean business &amp; academic formatting
            </h2>
            <p className="mt-3 text-base text-slate-600 leading-relaxed">
              From executive summaries and contracts to multi-table operational reports, every element is inspected before pagination so output matches your layout expectations.
            </p>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70">
                  <th className="py-3 px-5 text-xs font-semibold text-slate-700">
                    Document Element
                  </th>
                  <th className="py-3 px-5 text-xs font-semibold text-slate-700">
                    Handling Behavior
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                <tr>
                  <td className="py-3.5 px-5 font-medium text-slate-900">
                    Headings &amp; Typography
                  </td>
                  <td className="py-3.5 px-5 text-slate-600">
                    Preserves hierarchy, weights, italic/underline styling, and colors
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-5 font-medium text-slate-900">
                    Tables &amp; Cell Shading
                  </td>
                  <td className="py-3.5 px-5 text-slate-600">
                    Maintains column widths, borders, cell padding, and row boundaries
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-5 font-medium text-slate-900">
                    Embedded Images
                  </td>
                  <td className="py-3.5 px-5 text-slate-600">
                    Decodes PNG/JPEG assets embedded inside word/media directly
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-5 font-medium text-slate-900">
                    Page Setup &amp; Margins
                  </td>
                  <td className="py-3.5 px-5 text-slate-600">
                    Retains original .docx margins or overrides to Narrow, Standard, or Wide
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-24">
        <div className="max-w-2xl mb-8">
          <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
            Frequently asked questions
          </h2>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-700"
                >
                  <span className="text-sm sm:text-base font-medium text-slate-900">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-150 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-sm text-slate-600 leading-relaxed max-w-3xl">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
