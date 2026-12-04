import React from 'react';
import {
  DesignBriefDocument,
  FoundationRecord,
  FoundationSectionKey,
  SpecBlock,
  SpecSubsection,
  SpecificationDocument,
} from '../types/spec';
import { PreviewBlock } from './PaginatedPaperPreview';
import { mapCssFont } from '../services/exportHelpers';
import { isSafeDataImageUrl, toSafeHttpUrl } from '../utils/urlSafety';
import {
  DESIGN_LOCK_STATUS_META,
  DESIGN_MATURITY_SCALE,
  DISCIPLINE_FOUNDATION_ADAPTATIONS,
  FOUNDATION_LIFECYCLE_STAGES,
  getDocumentTypeMeta,
  getMaturityMeta,
  normalizeFoundationRecord,
} from '../data/foundationData';

function renderSpecBlockNode(
  block: SpecBlock,
  accentColor: string,
  fontSizePt: number,
  lineHeight: number
): React.ReactNode {
  const proposedBadge = block.proposed ? (
    <span className="ml-2 inline-flex items-center px-1.5 py-0.5 rounded bg-amber-100 border border-amber-300 text-[9px] font-mono-tabular font-semibold text-amber-900 uppercase tracking-wider align-middle">
      Proposed
    </span>
  ) : null;

  const baseStyle: React.CSSProperties = {
    fontSize: `${fontSizePt}pt`,
    lineHeight,
  };

  switch (block.type) {
    case 'page_break':
      return (
        <div className="my-2 border-t border-dashed border-slate-300 pt-1 text-[9px] font-mono-tabular text-slate-400 uppercase tracking-wider">
          Page Break {block.label ? `· ${block.label}` : ''}
        </div>
      );
    case 'heading': {
      const sizeBoost = block.level === 1 ? 3 : block.level === 2 ? 1.5 : 0.5;
      return (
        <div
          className="font-bold text-slate-900 mt-3 mb-1"
          style={{ fontSize: `${fontSizePt + sizeBoost}pt`, color: accentColor }}
        >
          {block.text || 'Untitled Heading'}
          {proposedBadge}
        </div>
      );
    }
    case 'paragraph':
      if (!block.text.trim()) return null;
      return (
        <p className="text-slate-800 mb-2 whitespace-pre-wrap" style={baseStyle}>
          {block.text}
          {proposedBadge}
        </p>
      );
    case 'requirement':
      return (
        <div className="mb-2.5 pl-3 border-l-2 border-slate-900 py-0.5" style={baseStyle}>
          <div className="flex flex-wrap items-center gap-1.5 font-semibold text-slate-900">
            <span className="font-mono-tabular text-[9pt] px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200">
              {block.reqId || 'REQ'}
            </span>
            <span>{block.title || 'Requirement'}</span>
            <span className="text-[8.5pt] font-normal text-slate-500">
              ({block.priority} · {block.verificationMethod})
            </span>
            {proposedBadge}
          </div>
          {block.statement.trim() && (
            <p className="text-slate-700 mt-1 whitespace-pre-wrap">{block.statement}</p>
          )}
        </div>
      );
    case 'table':
      return (
        <div className="mb-3">
          {block.caption.trim() && (
            <div className="text-[9pt] font-semibold text-slate-600 mb-1">
              Table: {block.caption}
              {proposedBadge}
            </div>
          )}
          <table className="w-full border-collapse border border-slate-300 text-[9pt]">
            <thead>
              <tr className="bg-slate-100">
                {block.headers.map((h, i) => (
                  <th
                    key={i}
                    className="border border-slate-300 px-2 py-1 text-left font-semibold text-slate-900"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {block.headers.map((_, cIdx) => (
                    <td key={cIdx} className="border border-slate-300 px-2 py-1 text-slate-700">
                      {row[cIdx] || ''}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'image': {
      const safeSrc = isSafeDataImageUrl(block.url)
        ? block.url
        : toSafeHttpUrl(block.url);
      return (
        <figure className="mb-3 border border-slate-200 rounded p-2 bg-slate-50/40">
          {safeSrc ? (
            <img
              src={safeSrc}
              alt={block.alt || block.caption || 'Specification figure'}
              className="max-h-52 mx-auto object-contain rounded"
            />
          ) : (
            <div className="h-20 flex items-center justify-center text-[9pt] text-slate-400 border border-dashed border-slate-300 rounded">
              Image placeholder
            </div>
          )}
          {(block.caption || proposedBadge) && (
            <figcaption className="text-[8.5pt] text-slate-600 mt-1.5 text-center">
              {block.caption}
              {proposedBadge}
            </figcaption>
          )}
        </figure>
      );
    }
    case 'drawing': {
      const safeImg = isSafeDataImageUrl(block.imageUrl)
        ? block.imageUrl
        : toSafeHttpUrl(block.imageUrl);
      return (
        <div className="mb-3 border border-slate-400 bg-slate-50/30 p-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-300 pb-1.5 mb-2 text-[9pt]">
            <span className="font-mono-tabular font-bold text-slate-900">
              DWG {block.drawingNumber} — {block.title}
              {proposedBadge}
            </span>
            <span className="font-mono-tabular text-slate-600">
              Scale {block.scale} · {block.projection} · {block.sheetRef}
            </span>
          </div>
          {safeImg && (
            <img
              src={safeImg}
              alt={block.title}
              className="max-h-48 mx-auto object-contain mb-2"
            />
          )}
          {block.notes && (
            <p className="text-[8.5pt] text-slate-600 whitespace-pre-wrap">{block.notes}</p>
          )}
        </div>
      );
    }
    case 'dimension':
      return (
        <div
          className="mb-2 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded flex flex-wrap items-center justify-between gap-2"
          style={baseStyle}
        >
          <div>
            <span className="font-semibold text-slate-900">{block.parameter || 'Dimension'}</span>
            {block.notes && (
              <span className="text-slate-500 text-[8.5pt] ml-2">({block.notes})</span>
            )}
            {proposedBadge}
          </div>
          <div className="font-mono-tabular text-slate-900 font-semibold text-[9.5pt]">
            {block.nominal || '—'} {block.tolerance} {block.unit}{' '}
            <span className="text-[8pt] font-normal text-slate-500">[{block.measurementSystem}]</span>
          </div>
        </div>
      );
    case 'material':
      return (
        <div className="mb-2.5 px-2.5 py-2 border border-slate-200 rounded bg-white" style={baseStyle}>
          <div className="font-semibold text-slate-900">
            Material: {block.materialName || 'Unspecified'}
            {proposedBadge}
          </div>
          <div className="text-[8.5pt] text-slate-600 mt-0.5 space-y-0.5">
            {block.specificationGrade && <div>Spec / Grade: {block.specificationGrade}</div>}
            {block.finish && <div>Finish: {block.finish}</div>}
            {block.properties && <div>Properties: {block.properties}</div>}
            {block.supplierOrStandard && <div>Reference: {block.supplierOrStandard}</div>}
          </div>
        </div>
      );
    case 'formula':
      return (
        <div className="mb-2.5 px-3 py-2 bg-slate-50 border border-slate-200 rounded" style={baseStyle}>
          <div className="text-[8.5pt] font-semibold text-slate-600 mb-0.5">
            {block.label || 'Calculation'}
            {proposedBadge}
          </div>
          <div className="font-mono-tabular text-[9.5pt] text-slate-900">
            {block.expression} {block.resultUnit ? `[${block.resultUnit}]` : ''}
          </div>
          {block.variables && (
            <div className="text-[8.5pt] text-slate-500 mt-0.5">{block.variables}</div>
          )}
        </div>
      );
    case 'note':
      return (
        <div
          className={`mb-2.5 px-3 py-2 border-l-3 rounded-r text-[9.5pt] ${
            block.noteKind === 'Warning'
              ? 'border-rose-600 bg-rose-50/70 text-rose-950'
              : block.noteKind === 'Caution'
                ? 'border-amber-600 bg-amber-50/70 text-amber-950'
                : 'border-slate-500 bg-slate-50 text-slate-800'
          }`}
        >
          <span className="font-bold uppercase text-[8.5pt] tracking-wide mr-1.5">
            {block.noteKind}:
          </span>
          <span className="whitespace-pre-wrap">{block.text}</span>
          {proposedBadge}
        </div>
      );
    case 'checklist':
      return (
        <div className="mb-2.5" style={baseStyle}>
          <div className="font-semibold text-slate-900 mb-1">
            {block.title || 'Checklist'}
            {proposedBadge}
          </div>
          <ul className="space-y-1 pl-1">
            {block.items.map((item) => (
              <li key={item.id} className="flex items-start gap-2 text-[9.5pt] text-slate-700">
                <span className="font-mono-tabular text-slate-900 mt-0.5">
                  {item.checked ? '[✓]' : '[ ]'}
                </span>
                <span>{item.text}</span>
              </li>
            ))}
          </ul>
        </div>
      );
  }
}

export function buildSpecificationPreviewBlocks(
  spec: SpecificationDocument
): PreviewBlock[] {
  const { formatting, identity } = spec;
  const fontFamilyCss = mapCssFont(formatting.fontFamily);
  const accent = formatting.accentColor || '#0F172A';
  const blocks: PreviewBlock[] = [];

  const wrap = (node: React.ReactNode) => (
    <div style={{ fontFamily: fontFamilyCss }}>{node}</div>
  );

  // PART I: Self-Cover / Title Page (MIL-STD-361-1 Format)
  blocks.push({
    id: 'part1-control-banner',
    node: wrap(
      <div className="space-y-4 pb-2">
        <div className="text-[8.5pt] font-mono-tabular uppercase tracking-widest text-slate-500">
          Part I — Self-Cover / Title Page (MIL-STD-361-1 Format)
        </div>

        <table className="w-full border-collapse border border-slate-300 text-[8.5pt]">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 px-2.5 py-1 text-left font-bold text-slate-800 w-[34%]">
                DOCUMENT CONTROL ITEM
              </th>
              <th className="border border-slate-300 px-2.5 py-1 text-left font-bold text-slate-800">
                ENTRY FIELD
              </th>
            </tr>
          </thead>
          <tbody>
            {[
              [
                'Measurement Sensitivity',
                spec.part1.measurementSensitivity ||
                  (identity.measurementSystem === 'Imperial'
                    ? 'INCH-POUND (or NOT MEASUREMENT SENSITIVE)'
                    : 'METRIC (or NOT MEASUREMENT SENSITIVE)'),
              ],
              ['Document Identifier', `${identity.documentId} (Rev ${identity.documentRevision})`],
              ['Effective Date', spec.part1.effectiveDate || identity.updatedAt.slice(0, 10)],
              [
                'Superseding Notice',
                spec.part1.supersedingNotice || 'SUPERSEDING MIL-XXX-XXXXX(XX), dated Date (See 6.5)',
              ],
            ].map(([label, value], idx) => (
              <tr key={idx}>
                <td className="border border-slate-300 bg-slate-50 px-2.5 py-1 font-semibold text-slate-700">
                  {label}
                </td>
                <td className="border border-slate-300 px-2.5 py-1 text-slate-900 font-mono-tabular">
                  {value}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="border-y-2 py-4 text-center space-y-1.5" style={{ borderColor: accent }}>
          <div className="text-[10pt] font-bold uppercase tracking-widest text-slate-700">
            {spec.part1.documentTypeLabel || 'MILITARY SPECIFICATION'}
          </div>
          <h1
            className="text-[17pt] font-bold tracking-tight leading-snug"
            style={{ color: accent }}
          >
            {spec.name}
          </h1>
          <div className="text-[9.5pt] font-semibold uppercase tracking-wide text-slate-700">
            {spec.part1.subtitle}
          </div>
          <div className="pt-2 text-[8.5pt] text-slate-600">
            <span className="font-semibold text-slate-800">Issuing Authority:</span>{' '}
            {spec.part1.issuingAuthority || `${identity.organization} — ${identity.department}`}
          </div>
          {spec.part1.sealOrEmblemNote && (
            <div className="text-[8pt] italic text-slate-400">{spec.part1.sealOrEmblemNote}</div>
          )}
        </div>
      </div>
    ),
  });

  blocks.push({
    id: 'part1-program-meta',
    node: wrap(
      <div className="space-y-3 pb-3">
        <table className="w-full border-collapse border border-slate-300 text-[8.5pt]">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 px-2.5 py-1 text-left font-bold text-slate-800 w-[34%]">
                PROGRAM &amp; DISTRIBUTION METADATA
              </th>
              <th className="border border-slate-300 px-2.5 py-1 text-left font-bold text-slate-800">
                RECORD / STATEMENT
              </th>
            </tr>
          </thead>
          <tbody>
            {[
              ['AMSC Number', spec.part1.amscNumber || 'AMSC N/A'],
              ['FSC / Area Code', spec.part1.fscAreaCode || 'AREA XXXX / FSC XXXX'],
              ['Project / Version', `${identity.projectId} — ${identity.projectName} (${identity.designVersion})`],
              ['Classification / Status', `${identity.designClassification} · ${identity.status}`],
              ['Designer / Department', `${identity.designer || '—'} · ${identity.department}`],
              [
                'Distribution Statement',
                spec.part1.distributionStatement ||
                  'DISTRIBUTION STATEMENT A. Approved for public release; distribution is unlimited.',
              ],
            ].map(([label, value], idx) => (
              <tr key={idx}>
                <td className="border border-slate-300 bg-slate-50 px-2.5 py-1 font-semibold text-slate-700">
                  {label}
                </td>
                <td className="border border-slate-300 px-2.5 py-1 text-slate-900">{value}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {spec.part1.abstract.trim() && (
          <div className="space-y-1">
            <div className="text-[8.5pt] font-bold uppercase tracking-wider text-slate-700">
              Abstract &amp; Document Purpose
            </div>
            <p
              className="text-slate-800 whitespace-pre-wrap"
              style={{ fontSize: `${formatting.fontSizePt}pt`, lineHeight: formatting.lineHeight }}
            >
              {spec.part1.abstract}
            </p>
          </div>
        )}

        <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-200 text-[8.5pt]">
          <div>
            <div className="text-slate-500 uppercase">Prepared By</div>
            <div className="font-semibold text-slate-900 mt-0.5">{spec.part1.preparedBy || '—'}</div>
          </div>
          <div>
            <div className="text-slate-500 uppercase">Reviewed By</div>
            <div className="font-semibold text-slate-900 mt-0.5">{spec.part1.reviewedBy || '—'}</div>
          </div>
          <div>
            <div className="text-slate-500 uppercase">Approved By</div>
            <div className="font-semibold text-slate-900 mt-0.5">{spec.part1.approvedBy || '—'}</div>
          </div>
        </div>
      </div>
    ),
  });

  // PART II: Notice of Revision & Page Control Sheet (MIL-STD-1519 Format)
  blocks.push({
    id: 'part2-notice-header',
    pageBreakBefore: true,
    node: wrap(
      <div className="space-y-3 pb-2">
        <div className="border-b-2 pb-1.5" style={{ borderColor: accent }}>
          <h2 className="text-[11.5pt] font-bold uppercase tracking-wide" style={{ color: accent }}>
            Part II — Notice of Revision &amp; Page Control Sheet (MIL-STD-1519 Format)
          </h2>
        </div>

        <table className="w-full border-collapse border border-slate-300 text-[8.5pt]">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 px-2.5 py-1 text-left w-[34%]">
                FIELD DESIGNATION
              </th>
              <th className="border border-slate-300 px-2.5 py-1 text-left">
                APPLICABLE SPECIFICATION DETAIL
              </th>
            </tr>
          </thead>
          <tbody>
            {[
              ['Document Number', identity.documentId],
              ['Notice Number', spec.part2.noticeNumber || 'NOTICE 1'],
              ['Notice Date', spec.part2.noticeDate || identity.updatedAt.slice(0, 10)],
              ['Title', `${spec.part1.documentTypeLabel || 'MILITARY SPECIFICATION'} — ${spec.name}`],
            ].map(([k, v], i) => (
              <tr key={i}>
                <td className="border border-slate-300 bg-slate-50 px-2.5 py-1 font-semibold text-slate-700">
                  {k}
                </td>
                <td className="border border-slate-300 px-2.5 py-1 text-slate-900">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="space-y-2 text-[9pt] text-slate-800">
          <div className="font-bold uppercase text-slate-900">
            TO ALL HOLDERS OF {identity.documentId}:
          </div>
          <p>
            <span className="font-semibold">1. PEN AND INK CHANGE:</span>{' '}
            {spec.part2.penAndInkChange ||
              'Record any immediate manual text or classification substitutions required on existing copies.'}
          </p>
          <p>
            <span className="font-semibold">2. REVISED AND SUPERSEDED PAGES:</span>{' '}
            {spec.part2.pageControlSummary}
          </p>
        </div>
      </div>
    ),
  });

  blocks.push({
    id: 'part2-pages-and-custodian',
    node: wrap(
      <div className="space-y-3 pb-3">
        <table className="w-full border-collapse border border-slate-300 text-[8.5pt]">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 px-2 py-1 text-left">NEW PAGE</th>
              <th className="border border-slate-300 px-2 py-1 text-left">DATE</th>
              <th className="border border-slate-300 px-2 py-1 text-left">SUPERSEDED PAGE</th>
              <th className="border border-slate-300 px-2 py-1 text-left">DATE</th>
            </tr>
          </thead>
          <tbody>
            {spec.part2.pageControlTable.map((row) => (
              <tr key={row.id}>
                <td className="border border-slate-300 px-2 py-1 font-medium">{row.sectionOrPage}</td>
                <td className="border border-slate-300 px-2 py-1 font-mono-tabular">{row.date}</td>
                <td className="border border-slate-300 px-2 py-1">
                  {row.supersededPage || `${row.sectionOrPage} (Rev ${row.revision})`}
                </td>
                <td className="border border-slate-300 px-2 py-1 font-mono-tabular">
                  {row.supersededDate || row.status}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="space-y-1.5 text-[9pt] text-slate-800">
          <p>
            <span className="font-semibold">3. RETENTION INSTRUCTION:</span>{' '}
            {spec.part2.retentionInstruction ||
              'Retain this notice and insert immediately before the Table of Contents.'}
          </p>
          <p>
            <span className="font-semibold">4. VERIFICATION CLAUSE:</span>{' '}
            {spec.part2.verificationClause ||
              `Holders of ${identity.documentId} will verify that the pen-and-ink changes and page changes indicated above have been entered.`}
          </p>
        </div>

        <table className="w-full border-collapse border border-slate-300 text-[8.5pt]">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 px-2.5 py-1 text-left w-[34%]">ROLE / METRIC</th>
              <th className="border border-slate-300 px-2.5 py-1 text-left">
                RESPONSIBLE AGENCY / IDENTIFIER
              </th>
            </tr>
          </thead>
          <tbody>
            {[
              ['Custodian', spec.part2.custodian || `${identity.department}`],
              ['Preparing Activity', spec.part2.preparingActivity || `${identity.organization}`],
              ['Review Activities', spec.part2.reviewActivities || '—'],
              ['Project Number', spec.part2.projectNumber || identity.projectId],
              ['FSC', spec.part2.fsc || 'XXXX'],
            ].map(([role, val], idx) => (
              <tr key={idx}>
                <td className="border border-slate-300 bg-slate-50 px-2.5 py-1 font-semibold text-slate-700">
                  {role}
                </td>
                <td className="border border-slate-300 px-2.5 py-1 text-slate-900">{val}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {spec.part2.revisionLog.length > 0 && (
          <div>
            <div className="text-[8.5pt] font-semibold text-slate-700 mb-1">Revision History Log</div>
            <table className="w-full border-collapse border border-slate-300 text-[8pt]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 px-2 py-1 text-left">Rev</th>
                  <th className="border border-slate-300 px-2 py-1 text-left">Date</th>
                  <th className="border border-slate-300 px-2 py-1 text-left">Author</th>
                  <th className="border border-slate-300 px-2 py-1 text-left">Summary of Changes</th>
                  <th className="border border-slate-300 px-2 py-1 text-left">Affected</th>
                </tr>
              </thead>
              <tbody>
                {spec.part2.revisionLog.map((rev) => (
                  <tr key={rev.id}>
                    <td className="border border-slate-300 px-2 py-1 font-mono-tabular font-semibold">
                      {rev.revision}
                    </td>
                    <td className="border border-slate-300 px-2 py-1 font-mono-tabular">{rev.date}</td>
                    <td className="border border-slate-300 px-2 py-1">{rev.author}</td>
                    <td className="border border-slate-300 px-2 py-1">{rev.summaryOfChanges}</td>
                    <td className="border border-slate-300 px-2 py-1">{rev.affectedSections}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    ),
  });

  // PART III: Specification Body (MIL-STD-961E Standard 6-Section Structure)
  blocks.push({
    id: 'part3-header',
    pageBreakBefore: true,
    node: wrap(
      <div className="border-b-2 pb-1.5 mb-3" style={{ borderColor: accent }}>
        <h2 className="text-[11.5pt] font-bold uppercase tracking-wide" style={{ color: accent }}>
          Part III — Specification Body (MIL-STD-961E Standard 6-Section Structure)
        </h2>
      </div>
    ),
  });

  const appendSubPreview = (sub: SpecSubsection, numPrefix: string) => {
    blocks.push({
      id: `sub-hdr-${sub.id}`,
      node: wrap(
        <h4 className="text-[10.5pt] font-semibold text-slate-900 mt-2.5 mb-1">
          {numPrefix} {sub.title}
        </h4>
      ),
    });

    sub.blocks.forEach((blk) => {
      if (blk.type === 'page_break') {
        blocks.push({
          id: `blk-${blk.id}`,
          pageBreakBefore: true,
          node: wrap(<div className="h-0" />),
        });
        return;
      }
      const rendered = renderSpecBlockNode(
        blk,
        accent,
        formatting.fontSizePt,
        formatting.lineHeight
      );
      if (rendered) {
        blocks.push({
          id: `blk-${blk.id}`,
          node: wrap(rendered),
        });
      }
    });

    sub.children.forEach((child, cIdx) => {
      appendSubPreview(child, `${numPrefix}.${cIdx + 1}`);
    });
  };

  spec.part3.sections
    .filter((s) => s.enabled)
    .forEach((sec, sIdx) => {
      const majorNum = sec.number.replace(/\.0$/, '') || String(sIdx + 1);
      blocks.push({
        id: `sec-hdr-${sec.id}`,
        node: wrap(
          <div className="mt-3 mb-1.5 pb-1 border-b border-slate-300">
            <h3 className="text-[11pt] font-bold uppercase tracking-wide" style={{ color: accent }}>
              {sec.number} {sec.title}
            </h3>
          </div>
        ),
      });

      sec.subsections.forEach((sub, subIdx) => {
        appendSubPreview(sub, `${majorNum}.${subIdx + 1}`);
      });
    });

  // PART IV: Specification Sheet & Engineering Drawing Block (DD Form 672 / MS-Series Format)
  const hasPart4DrawingImage = spec.part4.blocks.some(
    (b) => (b.type === 'drawing' && b.imageUrl) || (b.type === 'image' && b.url)
  );

  blocks.push({
    id: 'part4-sheet-header',
    pageBreakBefore: true,
    node: wrap(
      <div className="space-y-3 pb-2">
        <div className="border-b-2 pb-1.5" style={{ borderColor: accent }}>
          <h2 className="text-[11.5pt] font-bold uppercase tracking-wide" style={{ color: accent }}>
            Part IV — {spec.part4.sheetTitle}
          </h2>
        </div>

        <table className="w-full border-collapse border border-slate-300 text-[8.5pt]">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 px-2.5 py-1 text-left w-[34%]">
                COMPLIANCE / SYSTEM
              </th>
              <th className="border border-slate-300 px-2.5 py-1 text-left">REFERENCE VALUE</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-slate-300 bg-slate-50 px-2.5 py-1 font-semibold text-slate-700">
                Approval
              </td>
              <td className="border border-slate-300 px-2.5 py-1 text-slate-900">
                {spec.part4.approvalLine || 'Form Approved — OMB No. 0704-0188'}
              </td>
            </tr>
            <tr>
              <td className="border border-slate-300 bg-slate-50 px-2.5 py-1 font-semibold text-slate-700">
                Measurement Unit
              </td>
              <td className="border border-slate-300 px-2.5 py-1 font-mono-tabular text-slate-900">
                {identity.measurementSystem === 'Imperial' ? 'INCH-POUND' : 'METRIC'}
              </td>
            </tr>
          </tbody>
        </table>

        {spec.part4.procurementClause && (
          <div className="p-2.5 border border-slate-300 bg-slate-50 text-[8pt] leading-snug text-slate-800">
            <div className="font-bold uppercase text-slate-900 mb-0.5">Procurement Clause:</div>
            <div>{spec.part4.procurementClause}</div>
          </div>
        )}

        {!hasPart4DrawingImage && (
          <div className="border-2 border-dashed border-slate-400 bg-slate-50/50 p-4 text-center space-y-1">
            <div className="text-[8.5pt] font-bold uppercase tracking-wider text-slate-700">
              Engineering Drawing Frame
            </div>
            <div className="text-[8pt] text-slate-500">
              {spec.part4.drawingFrameNote ||
                '[INSERT ORTHOGRAPHIC ENGINEERING DRAWING / CAD SCHEMATIC HERE — FRONT, SIDE, AND DETAIL VIEWS WITH CRITICAL DATUMS, CHAMFERS, AND TOLERANCE CALLOUTS]'}
            </div>
          </div>
        )}
      </div>
    ),
  });

  if (spec.part4.specSheetEntries.length > 0) {
    blocks.push({
      id: 'part4-spec-entries',
      node: wrap(
        <table className="w-full border-collapse border border-slate-300 text-[8.5pt] mb-2">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 px-2.5 py-1 text-left">Parameter</th>
              <th className="border border-slate-300 px-2.5 py-1 text-left">Specification</th>
              <th className="border border-slate-300 px-2.5 py-1 text-left">Unit / Method</th>
            </tr>
          </thead>
          <tbody>
            {spec.part4.specSheetEntries.map((row) => (
              <tr key={row.id}>
                <td className="border border-slate-300 px-2.5 py-1 font-medium text-slate-900">
                  {row.parameter}
                </td>
                <td className="border border-slate-300 px-2.5 py-1 text-slate-800">
                  {row.specification || '—'}
                  {row.proposed && (
                    <span className="ml-1.5 px-1 py-0.5 bg-amber-100 text-amber-900 text-[7.5pt] font-mono-tabular rounded">
                      PROPOSED
                    </span>
                  )}
                </td>
                <td className="border border-slate-300 px-2.5 py-1 text-slate-600 font-mono-tabular">
                  {row.unitOrMethod}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ),
    });
  }

  spec.part4.blocks.forEach((blk) => {
    if (blk.type === 'page_break') {
      blocks.push({
        id: `p4-blk-${blk.id}`,
        pageBreakBefore: true,
        node: wrap(<div className="h-0" />),
      });
      return;
    }
    const rendered = renderSpecBlockNode(
      blk,
      accent,
      formatting.fontSizePt,
      formatting.lineHeight
    );
    if (rendered) {
      blocks.push({
        id: `p4-blk-${blk.id}`,
        node: wrap(rendered),
      });
    }
  });

  if (
    (spec.part4.sheetRequirements && spec.part4.sheetRequirements.length > 0) ||
    (spec.part4.engineeringNotes && spec.part4.engineeringNotes.length > 0)
  ) {
    blocks.push({
      id: 'part4-sheet-reqs-notes',
      node: wrap(
        <div className="space-y-3 text-[8.5pt] text-slate-800 pt-1">
          {spec.part4.sheetRequirements && spec.part4.sheetRequirements.length > 0 && (
            <div>
              <div className="font-bold uppercase text-slate-900 mb-1">Sheet Requirements:</div>
              <ol className="list-decimal pl-5 space-y-0.5">
                {spec.part4.sheetRequirements.map((req, idx) => (
                  <li key={idx}>{req}</li>
                ))}
              </ol>
            </div>
          )}
          {spec.part4.engineeringNotes && spec.part4.engineeringNotes.length > 0 && (
            <div>
              <div className="font-bold uppercase text-slate-900 mb-1">Engineering Notes:</div>
              <ol className="list-decimal pl-5 space-y-0.5">
                {spec.part4.engineeringNotes.map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
              </ol>
            </div>
          )}
        </div>
      ),
    });
  }

  blocks.push({
    id: 'part4-dd672-titleblock',
    node: wrap(
      <div className="border-2 border-slate-900 mt-2">
        <div className="bg-slate-900 text-white px-2.5 py-1 text-[8.5pt] font-bold uppercase tracking-wider">
          DD Form 672 Title Block
        </div>
        <table className="w-full border-collapse text-[8pt]">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 px-2 py-1 text-left w-[34%]">ATTRIBUTE</th>
              <th className="border border-slate-300 px-2 py-1 text-left">DESIGNATION / VALUE</th>
            </tr>
          </thead>
          <tbody>
            {[
              [
                'PREPARING ACTIVITY',
                spec.part4.titleBlock.preparingActivity || `${identity.organization} — ${identity.department}`,
              ],
              ['CUSTODIAN', spec.part4.titleBlock.custodian || spec.part2.custodian || '—'],
              [
                'REVIEW ACTIVITIES',
                spec.part4.titleBlock.reviewActivities || spec.part2.reviewActivities || '—',
              ],
              ['USER ACTIVITIES', spec.part4.titleBlock.userActivities || '—'],
              ['PROJECT NUMBER', spec.part4.titleBlock.projectNumber || identity.projectId],
              ['DOCUMENT TYPE', spec.part4.titleBlock.documentType || 'MILITARY SPECIFICATION SHEET'],
              ['TITLE', spec.part4.titleBlock.specTitle || spec.name.toUpperCase()],
              [
                'SPECIFICATION SHEET NUMBER',
                spec.part4.titleBlock.specSheetNumber || spec.part4.titleBlock.drawingNumber,
              ],
              ['SUPERSEDING', spec.part4.titleBlock.superseding || '—'],
              [
                'EFFECTIVE DATE',
                spec.part4.titleBlock.effectiveDate || spec.part1.effectiveDate || identity.updatedAt.slice(0, 10),
              ],
              ['FSC', spec.part4.titleBlock.fsc || spec.part2.fsc || '—'],
              [
                'DISTRIBUTION STATEMENT',
                spec.part4.titleBlock.distributionStatement || spec.part1.distributionStatement,
              ],
              [
                'DRAWING METADATA',
                `DWG ${spec.part4.titleBlock.drawingNumber} · Scale ${spec.part4.titleBlock.scale} · ${spec.part4.titleBlock.projection} · Tol ${spec.part4.titleBlock.toleranceStandard}`,
              ],
              ['SHEET COUNT', spec.part4.titleBlock.sheetCount || 'Page 1 of 1 (DD Form 672)'],
            ].map(([attr, val], idx) => (
              <tr key={idx}>
                <td className="border border-slate-300 bg-slate-50 px-2 py-1 font-semibold text-slate-700">
                  {attr}
                </td>
                <td className="border border-slate-300 px-2 py-1 text-slate-900">{val}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ),
  });

  return blocks;
}

export function buildDesignBriefPreviewBlocks(
  brief: DesignBriefDocument
): PreviewBlock[] {
  const { formatting, metadata, content } = brief;
  const fontFamilyCss = mapCssFont(formatting.fontFamily);
  const accent = formatting.accentColor || '#0F172A';
  const wrap = (node: React.ReactNode) => (
    <div style={{ fontFamily: fontFamilyCss }}>{node}</div>
  );

  const blocks: PreviewBlock[] = [
    {
      id: 'brief-header',
      node: wrap(
        <div className="border-b-2 pb-3 mb-4" style={{ borderColor: accent }}>
          <div className="text-[9pt] font-mono-tabular uppercase tracking-wider text-slate-500">
            {metadata.organization} · Design Brief · {brief.documentId} Rev {brief.revision}
          </div>
          <h1 className="text-[18pt] font-bold mt-1" style={{ color: accent }}>
            {brief.title}
          </h1>
          <div className="text-[9.5pt] text-slate-600 mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
            <span>Project: {metadata.projectId} — {metadata.projectName}</span>
            <span>Designer: {metadata.designer || '—'}</span>
            <span>Department: {metadata.department}</span>
            <span>Date: {metadata.date}</span>
          </div>
        </div>
      ),
    },
  ];

  const entries: Array<[string, string]> = [
    ['1. Executive Summary', content.executiveSummary],
    ['2. Problem Statement & Opportunity', content.problemStatement],
    ['3. Design Objectives', content.designObjectives],
    ['4. Constraints & Scope Boundaries', content.constraintsAndScope],
    ['5. Deliverables & Milestones', content.deliverablesAndMilestones],
  ];

  entries.forEach(([heading, text], idx) => {
    if (!text.trim()) return;
    blocks.push({
      id: `brief-sec-${idx}`,
      node: wrap(
        <div className="mb-3.5">
          <h3 className="text-[10.5pt] font-bold mb-1" style={{ color: accent }}>
            {heading}
          </h3>
          <p
            className="text-slate-800 whitespace-pre-wrap"
            style={{ fontSize: `${formatting.fontSizePt}pt`, lineHeight: formatting.lineHeight }}
          >
            {text}
          </p>
        </div>
      ),
    });
  });

  if (content.closingSignoff.trim()) {
    blocks.push({
      id: 'brief-signoff',
      node: wrap(
        <div className="pt-4 mt-4 border-t border-slate-200 text-[9.5pt] italic text-slate-600">
          {content.closingSignoff}
        </div>
      ),
    });
  }

  return blocks;
}

export function buildFoundationPreviewBlocks(
  rawFoundation: FoundationRecord
): PreviewBlock[] {
  const fnd = normalizeFoundationRecord(rawFoundation);
  const sec = fnd.sections!;
  const formatting = fnd.formatting || {
    fontFamily: 'sans' as const,
    fontSizePt: 10,
    lineHeight: 1.45,
    pageMarginsInches: 0.75,
    accentColor: '#0F172A',
    paperColor: '#FFFFFF',
  };
  const fontFamilyCss = mapCssFont(formatting.fontFamily);
  const accent = formatting.accentColor || '#0F172A';
  const docType = getDocumentTypeMeta(fnd.documentType);
  const maturity = getMaturityMeta(fnd.maturityLevel);
  const adapt = DISCIPLINE_FOUNDATION_ADAPTATIONS[fnd.disciplineProfile || 'industrial_design'];

  const wrap = (node: React.ReactNode) => (
    <div style={{ fontFamily: fontFamilyCss, fontSize: `${formatting.fontSizePt}pt`, lineHeight: formatting.lineHeight }}>
      {node}
    </div>
  );

  const renderLinesList = (text: string, emptyFallback = 'Not defined.') => {
    const items = text
      .split(/\n+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (items.length === 0) {
      return <p className="text-[9pt] text-slate-400 italic">{emptyFallback}</p>;
    }
    return (
      <ul className="list-disc pl-4 space-y-0.5 text-[9.5pt] text-slate-800">
        {items.map((item, idx) => (
          <li key={idx}>{item}</li>
        ))}
      </ul>
    );
  };

  const renderWorkflowBanner = (key: FoundationSectionKey) => {
    const wf = fnd.sectionWorkflows?.[key];
    if (!wf) return null;
    return (
      <div className="mb-2 px-2.5 py-1.5 bg-slate-50 border-l-3 border-slate-700 text-[8.5pt] text-slate-700">
        <div className="font-semibold text-slate-900">
          Workflow: {wf.name} · <span className="font-mono-tabular uppercase">{wf.status}</span>
        </div>
        {wf.description && <div className="text-slate-600 mt-0.5">{wf.description}</div>}
        {wf.stages.length > 0 && (
          <div className="text-[8pt] text-slate-500 mt-0.5 font-mono-tabular">
            Stages: {wf.stages.join(' → ')}
          </div>
        )}
      </div>
    );
  };

  const blocks: PreviewBlock[] = [
    {
      id: 'fnd-cover-header',
      node: wrap(
        <div className="border-b-2 pb-3 mb-4" style={{ borderColor: accent }}>
          <div className="flex items-center justify-between gap-2 text-[8.5pt] font-mono-tabular uppercase tracking-wider text-slate-500">
            <span>
              {sec.identity.ownerProject || 'XELIME'} · {docType.label}
            </span>
            <span>
              {fnd.documentId || docType.code} · REV {fnd.revision || 'A'}
            </span>
          </div>
          <h1 className="text-[18pt] font-bold mt-1" style={{ color: accent }}>
            {sec.identity.designName || fnd.title || 'Untitled Design Foundation'}
          </h1>
          <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 border border-slate-200 p-2 text-[8.5pt]">
            <div>
              <span className="text-slate-500 block text-[7.5pt] uppercase">Version</span>
              <span className="font-semibold font-mono-tabular text-slate-900">
                {fnd.designVersion || 'V01'}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block text-[7.5pt] uppercase">Discipline</span>
              <span className="font-semibold text-slate-900">
                {(fnd.disciplineProfile || 'industrial_design').replace(/_/g, ' ')}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block text-[7.5pt] uppercase">Maturity</span>
              <span className="font-semibold font-mono-tabular text-slate-900">
                {maturity.level} — {maturity.label}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block text-[7.5pt] uppercase">Lifecycle</span>
              <span className="font-semibold text-slate-900">
                {fnd.lifecycleStage || 'DESIGN IDENTITY'}
              </span>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'fnd-sec-01',
      node: wrap(
        <div className="mb-4 space-y-2">
          <h2 className="text-[11pt] font-bold uppercase tracking-wide border-b border-slate-200 pb-1" style={{ color: accent }}>
            1. Design Identity
          </h2>
          {renderWorkflowBanner('01')}
          <div>
            <div className="text-[8.5pt] font-bold uppercase text-slate-500">Purpose</div>
            <p className="text-[9.5pt] text-slate-800 whitespace-pre-wrap">
              {sec.identity.purpose || 'Not defined.'}
            </p>
          </div>
          <div>
            <div className="text-[8.5pt] font-bold uppercase text-slate-500">User Goal</div>
            <p className="text-[9.5pt] text-slate-800 whitespace-pre-wrap">
              {sec.identity.userGoal || 'Not defined.'}
            </p>
          </div>
          {(sec.identity.targetUsers || sec.identity.problemStatement) && (
            <div className="text-[9pt] text-slate-700">
              {sec.identity.targetUsers && <div><strong>Target Users:</strong> {sec.identity.targetUsers}</div>}
              {sec.identity.problemStatement && <div><strong>Problem Framing:</strong> {sec.identity.problemStatement}</div>}
            </div>
          )}
        </div>
      ),
    },
    {
      id: 'fnd-sec-02',
      node: wrap(
        <div className="mb-4 space-y-2">
          <h2 className="text-[11pt] font-bold uppercase tracking-wide border-b border-slate-200 pb-1" style={{ color: accent }}>
            2. Authoritative Base + References
          </h2>
          {renderWorkflowBanner('02')}
          <div className="text-[9.5pt] text-slate-800 space-y-1">
            <div><strong>Authoritative Base:</strong> {sec.references.authoritativeBase || 'Not defined.'}</div>
            <div><strong>Reference Summary:</strong> {sec.references.referenceSummary || 'Not defined.'}</div>
            <div><strong>Design Direction:</strong> {sec.references.designDirection || 'Not defined.'}</div>
          </div>
          {sec.references.assets.length > 0 && (
            <table className="w-full border-collapse border border-slate-300 text-[8pt] mt-2">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 px-2 py-1 text-left">Type</th>
                  <th className="border border-slate-300 px-2 py-1 text-left">Title</th>
                  <th className="border border-slate-300 px-2 py-1 text-left">Role</th>
                  <th className="border border-slate-300 px-2 py-1 text-left">Ref / Rev</th>
                </tr>
              </thead>
              <tbody>
                {sec.references.assets.map((a) => (
                  <tr key={a.id}>
                    <td className="border border-slate-300 px-2 py-1 font-medium">{a.assetType}</td>
                    <td className="border border-slate-300 px-2 py-1">{a.title}</td>
                    <td className="border border-slate-300 px-2 py-1 font-semibold">{a.role}</td>
                    <td className="border border-slate-300 px-2 py-1 font-mono-tabular">
                      {a.referenceCodeOrUrl || '—'} {a.revisionOrVersion ? `(${a.revisionOrVersion})` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ),
    },
    {
      id: 'fnd-sec-03',
      node: wrap(
        <div className="mb-4 space-y-2">
          <h2 className="text-[11pt] font-bold uppercase tracking-wide border-b border-slate-200 pb-1" style={{ color: accent }}>
            3. {adapt.section03Title.replace(/^03 · /, '')}
          </h2>
          {renderWorkflowBanner('03')}
          <div>
            <div className="text-[8.5pt] font-bold uppercase text-slate-500">
              {adapt.section03Labels.mainViewOrForm}
            </div>
            <p className="text-[9.5pt] text-slate-800 whitespace-pre-wrap">
              {sec.structure.mainViewOrForm || 'Not defined.'}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="text-[8.5pt] font-bold uppercase text-slate-500">
                {adapt.section03Labels.panelsOrSubsystems}
              </div>
              {renderLinesList(sec.structure.panelsOrSubsystems)}
            </div>
            <div>
              <div className="text-[8.5pt] font-bold uppercase text-slate-500">
                {adapt.section03Labels.tabsOrModules}
              </div>
              {renderLinesList(sec.structure.tabsOrModules)}
            </div>
          </div>
          <div>
            <div className="text-[8.5pt] font-bold uppercase text-slate-500">
              {adapt.section03Labels.layoutRelationships}
            </div>
            {renderLinesList(sec.structure.layoutRelationships)}
          </div>
          <div className="text-[9pt] font-mono-tabular text-slate-700 bg-slate-50 border border-slate-200 px-2.5 py-1.5">
            {adapt.section03Labels.widthOrLength}: {sec.structure.widthOrLength || '—'} ·{' '}
            {adapt.section03Labels.height}: {sec.structure.height || '—'} ·{' '}
            {adapt.section03Labels.minSizeOrDepth}: {sec.structure.minSizeOrDepth || '—'}
          </div>
          {adapt.specializedFields.some((f) => fnd.disciplineFields?.[f.key]?.trim()) && (
            <div className="border border-slate-200 p-2 bg-slate-50/50 space-y-1 text-[9pt]">
              <div className="text-[8pt] font-bold uppercase text-slate-500">
                Discipline Attributes
              </div>
              {adapt.specializedFields.map((f) => {
                const val = fnd.disciplineFields?.[f.key];
                if (!val?.trim()) return null;
                return (
                  <div key={f.key}>
                    <strong>{f.label}:</strong> {val}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ),
    },
    {
      id: 'fnd-sec-04',
      node: wrap(
        <div className="mb-4 space-y-2">
          <h2 className="text-[11pt] font-bold uppercase tracking-wide border-b border-slate-200 pb-1" style={{ color: accent }}>
            4. {adapt.section04Title.replace(/^04 · /, '')}
          </h2>
          {renderWorkflowBanner('04')}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="text-[8.5pt] font-bold uppercase text-slate-500">
                {adapt.section04Labels.mainControlsOrMechanisms}
              </div>
              {renderLinesList(sec.functionality.mainControlsOrMechanisms)}
            </div>
            <div>
              <div className="text-[8.5pt] font-bold uppercase text-slate-500">
                {adapt.section04Labels.displayedDataOrOutputs}
              </div>
              {renderLinesList(sec.functionality.displayedDataOrOutputs)}
            </div>
          </div>
          <div>
            <div className="text-[8.5pt] font-bold uppercase text-slate-500">
              {adapt.section04Labels.primaryActionsOrOperations}
            </div>
            {renderLinesList(sec.functionality.primaryActionsOrOperations)}
          </div>
        </div>
      ),
    },
    {
      id: 'fnd-sec-05',
      node: wrap(
        <div className="mb-4 space-y-2">
          <h2 className="text-[11pt] font-bold uppercase tracking-wide border-b border-slate-200 pb-1" style={{ color: accent }}>
            5. Design Lock Contract
          </h2>
          {renderWorkflowBanner('05')}
          {sec.designLock.lockItems.length > 0 && (
            <table className="w-full border-collapse border border-slate-300 text-[8.5pt]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 px-2 py-1 text-left">Design Element</th>
                  <th className="border border-slate-300 px-2 py-1 text-left w-[110px]">Status</th>
                  <th className="border border-slate-300 px-2 py-1 text-left">Rationale</th>
                </tr>
              </thead>
              <tbody>
                {sec.designLock.lockItems.map((item) => {
                  const meta = DESIGN_LOCK_STATUS_META[item.status];
                  return (
                    <tr key={item.id}>
                      <td className="border border-slate-300 px-2 py-1 font-medium text-slate-900">
                        {item.element}
                      </td>
                      <td className="border border-slate-300 px-2 py-1 font-mono-tabular font-bold text-[8pt]">
                        {meta?.label || item.status}
                      </td>
                      <td className="border border-slate-300 px-2 py-1 text-slate-700">
                        {item.rationale || '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <div className="text-[8.5pt] font-bold uppercase text-slate-500">LOCKED — Do Not Change</div>
              {renderLinesList(sec.designLock.lockedSummary)}
            </div>
            <div>
              <div className="text-[8.5pt] font-bold uppercase text-slate-500">CHANGE — Current Scope</div>
              {renderLinesList(sec.designLock.changeScopeSummary)}
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'fnd-sec-06-07',
      node: wrap(
        <div className="mb-4 space-y-3">
          <div>
            <h2 className="text-[11pt] font-bold uppercase tracking-wide border-b border-slate-200 pb-1 mb-2" style={{ color: accent }}>
              6. Interaction Contract
            </h2>
            {renderWorkflowBanner('06')}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-[8.5pt] font-bold uppercase text-slate-500">
                  {adapt.section06Labels.interactionRules}
                </div>
                {renderLinesList(sec.interaction.interactionRules)}
              </div>
              <div>
                <div className="text-[8.5pt] font-bold uppercase text-slate-500">
                  {adapt.section06Labels.keyboardOrControlInputs}
                </div>
                {renderLinesList(sec.interaction.keyboardOrControlInputs)}
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-[11pt] font-bold uppercase tracking-wide border-b border-slate-200 pb-1 mb-2" style={{ color: accent }}>
              7. {adapt.section07Title.replace(/^07 · /, '')}
            </h2>
            {renderWorkflowBanner('07')}
            <div className="grid grid-cols-2 gap-2 text-[9pt]">
              <div className="border border-slate-200 p-2">
                <strong className="text-[8pt] uppercase text-slate-500 block">{adapt.section07Labels[0]}</strong>
                {sec.configurations.smallOrCompact || 'Not defined.'}
              </div>
              <div className="border border-slate-200 p-2">
                <strong className="text-[8pt] uppercase text-slate-500 block">{adapt.section07Labels[1]}</strong>
                {sec.configurations.mediumOrStandard || 'Not defined.'}
              </div>
              <div className="border border-slate-200 p-2">
                <strong className="text-[8pt] uppercase text-slate-500 block">{adapt.section07Labels[2]}</strong>
                {sec.configurations.largeOrExtended || 'Not defined.'}
              </div>
              <div className="border border-slate-200 p-2">
                <strong className="text-[8pt] uppercase text-slate-500 block">{adapt.section07Labels[3]}</strong>
                {sec.configurations.fullOrExtreme || 'Not defined.'}
              </div>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'fnd-sec-08-09',
      node: wrap(
        <div className="mb-4 space-y-3">
          <div>
            <h2 className="text-[11pt] font-bold uppercase tracking-wide border-b border-slate-200 pb-1 mb-2" style={{ color: accent }}>
              8. {adapt.section08Title.replace(/^08 · /, '')}
            </h2>
            {renderWorkflowBanner('08')}
            <div className="grid grid-cols-2 gap-2 text-[9pt]">
              <div className="border border-slate-200 p-2">
                <strong className="text-[8pt] uppercase text-slate-500 block">{adapt.section08Labels[0]}</strong>
                {sec.conditions.loadingOrStartup || 'Not defined.'}
              </div>
              <div className="border border-slate-200 p-2">
                <strong className="text-[8pt] uppercase text-slate-500 block">{adapt.section08Labels[1]}</strong>
                {sec.conditions.readyOrNominal || 'Not defined.'}
              </div>
              <div className="border border-slate-200 p-2">
                <strong className="text-[8pt] uppercase text-slate-500 block">{adapt.section08Labels[2]}</strong>
                {sec.conditions.emptyOrIdle || 'Not defined.'}
              </div>
              <div className="border border-slate-200 p-2">
                <strong className="text-[8pt] uppercase text-slate-500 block">{adapt.section08Labels[3]}</strong>
                {sec.conditions.errorOrFailure || 'Not defined.'}
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-[11pt] font-bold uppercase tracking-wide border-b border-slate-200 pb-1 mb-2" style={{ color: accent }}>
              9. {adapt.section09Title.replace(/^09 · /, '')}
            </h2>
            {renderWorkflowBanner('09')}
            {adapt.showSoftwareHostMode && (
              <div className="text-[9pt] mb-1.5">
                <strong>Preferred Host Mode:</strong>{' '}
                <span className="font-mono-tabular px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded">
                  {sec.integration.hostMode}
                </span>
              </div>
            )}
            <div className="space-y-1.5">
              <div>
                <div className="text-[8.5pt] font-bold uppercase text-slate-500">
                  {adapt.section09Labels.systemIntegrations}
                </div>
                {renderLinesList(sec.integration.systemIntegrations)}
              </div>
              <div>
                <div className="text-[8.5pt] font-bold uppercase text-slate-500">
                  {adapt.section09Labels.dataOrMaterialSources}
                </div>
                {renderLinesList(sec.integration.dataOrMaterialSources)}
              </div>
              <div>
                <div className="text-[8.5pt] font-bold uppercase text-slate-500">
                  {adapt.section09Labels.integrationBoundaries}
                </div>
                {renderLinesList(sec.integration.integrationBoundaries)}
              </div>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'fnd-sec-10-maturity',
      node: wrap(
        <div className="space-y-3">
          <div>
            <h2 className="text-[11pt] font-bold uppercase tracking-wide border-b border-slate-200 pb-1 mb-2" style={{ color: accent }}>
              10. Validation Contract
            </h2>
            {renderWorkflowBanner('10')}
            <div className="space-y-1.5">
              <div>
                <div className="text-[8.5pt] font-bold uppercase text-slate-500">Acceptance / Validation Checks</div>
                {renderLinesList(sec.validation.acceptanceChecks)}
              </div>
              <div>
                <div className="text-[8.5pt] font-bold uppercase text-slate-500">Known Risks / Open Questions</div>
                {renderLinesList(sec.validation.knownRisks)}
              </div>
              <div>
                <div className="text-[8.5pt] font-bold uppercase text-slate-500">Next Allowed Design Step</div>
                <p className="text-[9.5pt] text-slate-800 whitespace-pre-wrap">
                  {sec.validation.nextDesignStep || 'Not defined.'}
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-2">
            <div className="text-[8.5pt] font-bold uppercase text-slate-500 mb-1">
              D0–D8 Design Maturity Scale (Active: {maturity.level} — {maturity.label})
            </div>
            <div className="grid grid-cols-3 gap-1 text-[7.5pt] font-mono-tabular">
              {DESIGN_MATURITY_SCALE.map((m) => (
                <div
                  key={m.level}
                  className={`px-2 py-1 border ${
                    m.level === maturity.level
                      ? 'bg-slate-900 text-white border-slate-900 font-bold'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  {m.level} — {m.label}
                </div>
              ))}
            </div>
            {fnd.maturityHistory && fnd.maturityHistory.length > 0 && (
              <div className="mt-2 text-[8pt] text-slate-600 space-y-0.5">
                <div className="font-semibold text-slate-800">Maturity Approval Evidence Log:</div>
                {fnd.maturityHistory.map((h) => (
                  <div key={h.id}>
                    • {h.fromLevel} → {h.toLevel} approved by {h.approvedBy} ({h.timestamp.slice(0, 10)}): {h.evidence}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="text-[7.5pt] font-mono-tabular text-slate-500 bg-slate-50 border border-slate-200 p-2">
            <strong className="text-slate-700 block mb-0.5">LIFECYCLE FLOW:</strong>
            {FOUNDATION_LIFECYCLE_STAGES.join(' → ')}
          </div>
        </div>
      ),
    },
  ];

  return blocks;
}
