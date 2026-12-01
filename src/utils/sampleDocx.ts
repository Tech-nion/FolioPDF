import JSZip from 'jszip';

const CONTENT_TYPES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
</Types>`;

const RELS_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
</Relationships>`;

const DOC_RELS_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

const CORE_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <dc:title>Q4 Regional Operations &amp; Delivery Review</dc:title>
  <dc:creator>Operations Planning Office</dc:creator>
</cp:coreProperties>`;

const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>
        <w:sz w:val="22"/>
        <w:color w:val="1E293B"/>
      </w:rPr>
    </w:rPrDefault>
    <w:pPrDefault>
      <w:pPr>
        <w:spacing w:after="140" w:line="276" w:lineRule="auto"/>
      </w:pPr>
    </w:pPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:styleId="Title">
    <w:name w:val="Title"/>
    <w:pPr><w:spacing w:before="0" w:after="100"/></w:pPr>
    <w:rPr><w:b/><w:sz w:val="44"/><w:color w:val="0F172A"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Subtitle">
    <w:name w:val="Subtitle"/>
    <w:pPr><w:spacing w:before="0" w:after="240"/></w:pPr>
    <w:rPr><w:sz w:val="22"/><w:color w:val="475569"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading1">
    <w:name w:val="heading 1"/>
    <w:pPr><w:spacing w:before="280" w:after="120"/></w:pPr>
    <w:rPr><w:b/><w:sz w:val="30"/><w:color w:val="1E40AF"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading2">
    <w:name w:val="heading 2"/>
    <w:pPr><w:spacing w:before="200" w:after="80"/></w:pPr>
    <w:rPr><w:b/><w:sz w:val="24"/><w:color w:val="0F172A"/></w:rPr>
  </w:style>
</w:styles>`;

function tableCell(text: string, options?: { bold?: boolean; bg?: string; color?: string; align?: 'left' | 'right' }): string {
  const shd = options?.bg ? `<w:shd w:val="clear" w:color="auto" w:fill="${options.bg}"/>` : '';
  const align = options?.align ? `<w:jc w:val="${options.align}"/>` : '';
  const bold = options?.bold ? '<w:b/>' : '';
  const color = options?.color ? `<w:color w:val="${options.color}"/>` : '';
  return `<w:tc>
    <w:tcPr>
      <w:tcMar>
        <w:top w:w="100" w:type="dxa"/>
        <w:bottom w:w="100" w:type="dxa"/>
        <w:left w:w="140" w:type="dxa"/>
        <w:right w:w="140" w:type="dxa"/>
      </w:tcMar>
      ${shd}
    </w:tcPr>
    <w:p>
      <w:pPr><w:spacing w:after="0"/>${align}</w:pPr>
      <w:r>
        <w:rPr>${bold}${color}<w:sz w:val="20"/></w:rPr>
        <w:t>${text}</w:t>
      </w:r>
    </w:p>
  </w:tc>`;
}

const DOCUMENT_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p><w:pPr><w:pStyle w:val="Title"/></w:pPr><w:r><w:t>Q4 Regional Operations &amp; Delivery Review</w:t></w:r></w:p>
    <w:p><w:pPr><w:pStyle w:val="Subtitle"/></w:pPr><w:r><w:t>Prepared by Operations Planning Office — Reference No. OP-2026-Q4</w:t></w:r></w:p>

    <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>1. Executive Summary</w:t></w:r></w:p>
    <w:p>
      <w:r><w:t>Across the fourth quarter, regional fulfillment centers maintained an on-time dispatch rate of </w:t></w:r>
      <w:r><w:rPr><w:b/></w:rPr><w:t>98.4%</w:t></w:r>
      <w:r><w:t> across all priority freight lanes. Standardized packaging workflows and automated dock scheduling reduced average turnaround times by 14 minutes per trailer compared with Q3 benchmarks.</w:t></w:r>
    </w:p>
    <w:p>
      <w:r><w:t>This document summarizes regional throughput, unit cost variance, and capital readiness priorities ahead of the Q1 capacity expansion.</w:t></w:r>
    </w:p>

    <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>2. Regional Performance Breakdown</w:t></w:r></w:p>
    <w:p>
      <w:r><w:t>The table below outlines verified shipment volume, transit adherence, and unit handling cost across our four primary distribution hubs:</w:t></w:r>
    </w:p>

    <w:tbl>
      <w:tblPr>
        <w:tblW w:w="9360" w:type="dxa"/>
        <w:tblBorders>
          <w:top w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>
          <w:bottom w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>
          <w:insideH w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>
          <w:left w:val="none"/><w:right w:val="none"/><w:insideV w:val="none"/>
        </w:tblBorders>
      </w:tblPr>
      <w:tr>
        ${tableCell('Distribution Hub', { bold: true, bg: 'F1F5F9', color: '0F172A' })}
        ${tableCell('Shipments', { bold: true, bg: 'F1F5F9', color: '0F172A', align: 'right' })}
        ${tableCell('On-Time Rate', { bold: true, bg: 'F1F5F9', color: '0F172A', align: 'right' })}
        ${tableCell('Unit Cost', { bold: true, bg: 'F1F5F9', color: '0F172A', align: 'right' })}
      </w:tr>
      <w:tr>
        ${tableCell('North Atlantic (Newark)')}
        ${tableCell('42,810', { align: 'right' })}
        ${tableCell('98.9%', { align: 'right' })}
        ${tableCell('$4.12', { align: 'right' })}
      </w:tr>
      <w:tr>
        ${tableCell('Midwest Central (Columbus)')}
        ${tableCell('38,490', { align: 'right' })}
        ${tableCell('98.2%', { align: 'right' })}
        ${tableCell('$3.85', { align: 'right' })}
      </w:tr>
      <w:tr>
        ${tableCell('Pacific Northwest (Tacoma)')}
        ${tableCell('29,140', { align: 'right' })}
        ${tableCell('97.8%', { align: 'right' })}
        ${tableCell('$4.34', { align: 'right' })}
      </w:tr>
      <w:tr>
        ${tableCell('Southwest Corridor (Dallas)')}
        ${tableCell('35,620', { align: 'right' })}
        ${tableCell('98.6%', { align: 'right' })}
        ${tableCell('$3.94', { align: 'right' })}
      </w:tr>
    </w:tbl>

    <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>3. Priority Action Items for Q1</w:t></w:r></w:p>
    <w:p>
      <w:r><w:rPr><w:b/></w:rPr><w:t>• Automated Barcode Gateways: </w:t></w:r>
      <w:r><w:t>Complete optical scanner calibration at Bays 12 through 18 in Tacoma prior to February 15.</w:t></w:r>
    </w:p>
    <w:p>
      <w:r><w:rPr><w:b/></w:rPr><w:t>• Carrier SLA Audits: </w:t></w:r>
      <w:r><w:t>Reconcile cold-chain transit logs with secondary regional carriers and formalize winter contingency routing.</w:t></w:r>
    </w:p>
    <w:p>
      <w:r><w:rPr><w:b/></w:rPr><w:t>• Packaging Material Standardization: </w:t></w:r>
      <w:r><w:t>Transition remaining high-volume SKUs to recycled corrugated sleeves to reduce dimensional weight surcharges by 6%.</w:t></w:r>
    </w:p>

    <w:p><w:pPr><w:pStyle w:val="Heading2"/></w:pPr><w:r><w:t>Compliance &amp; Sign-Off</w:t></w:r></w:p>
    <w:p>
      <w:r><w:rPr><w:i/></w:rPr><w:t>All figures verified against internal warehouse management exports as of period close. Questions regarding regional allocations should be directed to the Operations Planning Office.</w:t></w:r>
    </w:p>

    <w:sectPr>
      <w:pgSz w:w="12240" w:h="15840"/>
      <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/>
    </w:sectPr>
  </w:body>
</w:document>`;

export async function createSampleDocxFile(): Promise<File> {
  const zip = new JSZip();
  zip.file('[Content_Types].xml', CONTENT_TYPES_XML);
  zip.file('_rels/.rels', RELS_XML);
  zip.file('docProps/core.xml', CORE_XML);
  zip.file('word/_rels/document.xml.rels', DOC_RELS_XML);
  zip.file('word/styles.xml', STYLES_XML);
  zip.file('word/document.xml', DOCUMENT_XML);

  const blob = await zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });

  return new File([blob], 'Q4_Operations_Review.docx', {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
}
