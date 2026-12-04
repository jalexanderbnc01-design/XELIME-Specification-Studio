import {
  AlignmentType,
  BorderStyle,
  convertInchesToTwip,
  Document,
  HeadingLevel,
  Packer,
  PageBreak,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { jsPDF } from 'jspdf';
import {
  DesignBriefDocument,
  FoundationRecord,
  FoundationSectionKey,
  SpecBlock,
  SpecSubsection,
  SpecificationDocument,
} from '../types/spec';
import {
  DISCIPLINE_FOUNDATION_ADAPTATIONS,
  buildFoundationMarkdown,
  getDocumentTypeMeta,
  getMaturityMeta,
  normalizeFoundationRecord,
} from '../data/foundationData';
import {
  hexToDocxColor,
  hexToRgb,
  mapDocxFont,
  mapPdfFont,
  sanitizeFilename,
  triggerBlobDownload,
} from './exportHelpers';

function createDocxTable(
  headers: string[],
  rows: string[][],
  font: string,
  sizeHalfPt: number,
  accentHex: string
): Table {
  const safeHeaders = headers.length > 0 ? headers : ['Column'];
  const headerRow = new TableRow({
    tableHeader: true,
    children: safeHeaders.map(
      (h) =>
        new TableCell({
          shading: { fill: 'F1F5F9' },
          children: [
            new Paragraph({
              spacing: { before: 60, after: 60 },
              children: [
                new TextRun({
                  text: h || ' ',
                  font,
                  size: Math.max(16, sizeHalfPt - 2),
                  bold: true,
                  color: accentHex,
                }),
              ],
            }),
          ],
        })
    ),
  });

  const dataRows = rows.map(
    (row) =>
      new TableRow({
        children: safeHeaders.map((_, idx) => {
          const cellText = row[idx] || '';
          return new TableCell({
            children: [
              new Paragraph({
                spacing: { before: 50, after: 50 },
                children: [
                  new TextRun({
                    text: cellText || ' ',
                    font,
                    size: Math.max(16, sizeHalfPt - 2),
                    color: '334155',
                  }),
                ],
              }),
            ],
          });
        }),
      })
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [headerRow, ...dataRows],
  });
}

function appendSpecBlockToDocx(
  block: SpecBlock,
  children: Array<Paragraph | Table>,
  font: string,
  bodySizeHalfPt: number,
  accentHex: string
) {
  const proposedBadge = block.proposed ? ' [PROPOSED — UNCONFIRMED]' : '';

  switch (block.type) {
    case 'page_break':
      children.push(new Paragraph({ children: [new PageBreak()] }));
      break;
    case 'heading':
      children.push(
        new Paragraph({
          spacing: { before: 140, after: 60 },
          children: [
            new TextRun({
              text: `${block.text}${proposedBadge}`,
              font,
              size: bodySizeHalfPt + (block.level === 1 ? 6 : block.level === 2 ? 4 : 2),
              bold: true,
              color: accentHex,
            }),
          ],
        })
      );
      break;
    case 'paragraph':
      if (!block.text.trim()) break;
      children.push(
        new Paragraph({
          spacing: { after: 100 },
          children: [
            new TextRun({
              text: `${block.text}${proposedBadge}`,
              font,
              size: bodySizeHalfPt,
              color: '1E293B',
            }),
          ],
        })
      );
      break;
    case 'requirement':
      children.push(
        new Paragraph({
          spacing: { before: 80, after: 40 },
          children: [
            new TextRun({
              text: `[${block.reqId}] ${block.title} (${block.priority} · ${block.verificationMethod})${proposedBadge}`,
              font,
              size: bodySizeHalfPt,
              bold: true,
              color: accentHex,
            }),
          ],
        })
      );
      if (block.statement.trim()) {
        children.push(
          new Paragraph({
            spacing: { after: 100 },
            indent: { left: 320 },
            children: [
              new TextRun({
                text: block.statement,
                font,
                size: bodySizeHalfPt,
                color: '1E293B',
              }),
            ],
          })
        );
      }
      break;
    case 'table':
      if (block.caption.trim()) {
        children.push(
          new Paragraph({
            spacing: { before: 100, after: 40 },
            children: [
              new TextRun({
                text: `Table: ${block.caption}${proposedBadge}`,
                font,
                size: Math.max(16, bodySizeHalfPt - 2),
                bold: true,
                color: '475569',
              }),
            ],
          })
        );
      }
      children.push(
        createDocxTable(block.headers, block.rows, font, bodySizeHalfPt, accentHex)
      );
      children.push(new Paragraph({ spacing: { after: 80 }, children: [] }));
      break;
    case 'dimension':
      children.push(
        new Paragraph({
          spacing: { after: 80 },
          children: [
            new TextRun({
              text: `Dimension — ${block.parameter}: `,
              font,
              size: bodySizeHalfPt,
              bold: true,
              color: '0F172A',
            }),
            new TextRun({
              text: `${block.nominal} ${block.tolerance ? `(${block.tolerance})` : ''} ${block.unit} [${block.measurementSystem}]${block.notes ? ` — ${block.notes}` : ''}${proposedBadge}`,
              font,
              size: bodySizeHalfPt,
              color: '334155',
            }),
          ],
        })
      );
      break;
    case 'material':
      children.push(
        new Paragraph({
          spacing: { after: 80 },
          children: [
            new TextRun({
              text: `Material — ${block.materialName}`,
              font,
              size: bodySizeHalfPt,
              bold: true,
              color: '0F172A',
            }),
            new TextRun({
              text: `${block.specificationGrade ? ` | Grade: ${block.specificationGrade}` : ''}${block.finish ? ` | Finish: ${block.finish}` : ''}${block.properties ? ` | Properties: ${block.properties}` : ''}${block.supplierOrStandard ? ` | Standard: ${block.supplierOrStandard}` : ''}${proposedBadge}`,
              font,
              size: bodySizeHalfPt,
              color: '334155',
            }),
          ],
        })
      );
      break;
    case 'formula':
      children.push(
        new Paragraph({
          spacing: { before: 60, after: 80 },
          children: [
            new TextRun({
              text: `${block.label || 'Formula'}: `,
              font,
              size: bodySizeHalfPt,
              bold: true,
            }),
            new TextRun({
              text: `${block.expression}${block.resultUnit ? ` [${block.resultUnit}]` : ''}${block.variables ? ` (${block.variables})` : ''}${proposedBadge}`,
              font: 'Consolas',
              size: bodySizeHalfPt,
              color: '0F172A',
            }),
          ],
        })
      );
      break;
    case 'drawing':
      children.push(
        new Paragraph({
          spacing: { before: 80, after: 80 },
          border: {
            left: { color: accentHex, size: 12, style: BorderStyle.SINGLE, space: 8 },
          },
          children: [
            new TextRun({
              text: `Drawing ${block.drawingNumber} — ${block.title} (Scale ${block.scale}, ${block.projection}, ${block.sheetRef})${proposedBadge}`,
              font,
              size: bodySizeHalfPt,
              bold: true,
              color: accentHex,
            }),
            ...(block.notes
              ? [
                  new TextRun({
                    text: `\n${block.notes}`,
                    font,
                    size: Math.max(16, bodySizeHalfPt - 2),
                    color: '475569',
                  }),
                ]
              : []),
          ],
        })
      );
      break;
    case 'image':
      children.push(
        new Paragraph({
          spacing: { before: 80, after: 80 },
          children: [
            new TextRun({
              text: `[Figure: ${block.caption || block.alt || 'Technical Image'}]${block.url && !block.url.startsWith('data:') ? ` (${block.url})` : ''}${proposedBadge}`,
              font,
              size: Math.max(16, bodySizeHalfPt - 2),
              italics: true,
              color: '475569',
            }),
          ],
        })
      );
      break;
    case 'note':
      children.push(
        new Paragraph({
          spacing: { before: 60, after: 80 },
          border: {
            left: { color: '94A3B8', size: 12, style: BorderStyle.SINGLE, space: 8 },
          },
          children: [
            new TextRun({
              text: `${block.noteKind.toUpperCase()}: `,
              font,
              size: bodySizeHalfPt,
              bold: true,
              color: '0F172A',
            }),
            new TextRun({
              text: `${block.text}${proposedBadge}`,
              font,
              size: bodySizeHalfPt,
              color: '334155',
            }),
          ],
        })
      );
      break;
    case 'checklist':
      children.push(
        new Paragraph({
          spacing: { before: 80, after: 40 },
          children: [
            new TextRun({
              text: `${block.title || 'Checklist'}${proposedBadge}`,
              font,
              size: bodySizeHalfPt,
              bold: true,
              color: accentHex,
            }),
          ],
        })
      );
      block.items.forEach((item) => {
        children.push(
          new Paragraph({
            spacing: { after: 40 },
            indent: { left: 320 },
            children: [
              new TextRun({
                text: `${item.checked ? '[x]' : '[ ]'} ${item.text}`,
                font,
                size: bodySizeHalfPt,
                color: '334155',
              }),
            ],
          })
        );
      });
      break;
  }
}

function appendSubsectionToDocx(
  sub: SpecSubsection,
  numberPrefix: string,
  children: Array<Paragraph | Table>,
  font: string,
  bodySizeHalfPt: number,
  accentHex: string
) {
  children.push(
    new Paragraph({
      spacing: { before: 140, after: 60 },
      children: [
        new TextRun({
          text: `${numberPrefix} ${sub.title}`,
          font,
          size: bodySizeHalfPt + 2,
          bold: true,
          color: '0F172A',
        }),
      ],
    })
  );
  sub.blocks.forEach((b) =>
    appendSpecBlockToDocx(b, children, font, bodySizeHalfPt, accentHex)
  );
  sub.children.forEach((child, idx) =>
    appendSubsectionToDocx(
      child,
      `${numberPrefix}.${idx + 1}`,
      children,
      font,
      bodySizeHalfPt,
      accentHex
    )
  );
}

export async function buildSpecificationDocxBlob(
  spec: SpecificationDocument
): Promise<Blob> {
  const { formatting, identity } = spec;
  const font = mapDocxFont(formatting.fontFamily);
  const bodySizeHalfPt = Math.round(formatting.fontSizePt * 2);
  const accentHex = hexToDocxColor(formatting.accentColor);
  const marginTwip = convertInchesToTwip(formatting.pageMarginsInches);
  const children: Array<Paragraph | Table> = [];

  // PART I: Self-Cover / Title Page (MIL-STD-361-1 Format)
  children.push(
    new Paragraph({
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: 'PART I — SELF-COVER / TITLE PAGE (MIL-STD-361-1 FORMAT)',
          font,
          size: 18,
          bold: true,
          color: '64748B',
        }),
      ],
    }),
    createDocxTable(
      ['DOCUMENT CONTROL ITEM', 'ENTRY FIELD'],
      [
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
      ],
      font,
      bodySizeHalfPt,
      accentHex
    ),
    new Paragraph({
      spacing: { before: 160, after: 40 },
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: spec.part1.documentTypeLabel || 'MILITARY SPECIFICATION',
          font,
          size: 22,
          bold: true,
          color: '475569',
        }),
      ],
    }),
    new Paragraph({
      spacing: { before: 40, after: 60 },
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: spec.name,
          font,
          size: 36,
          bold: true,
          color: accentHex,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 80 },
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: spec.part1.subtitle,
          font,
          size: 22,
          bold: true,
          color: '334155',
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 160 },
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: `Issuing Authority: ${spec.part1.issuingAuthority || `${identity.organization} — ${identity.department}`}`,
          font,
          size: 18,
          color: '475569',
        }),
      ],
    })
  );

  children.push(
    createDocxTable(
      ['PROGRAM & DISTRIBUTION METADATA', 'RECORD / STATEMENT'],
      [
        ['AMSC Number', spec.part1.amscNumber || 'AMSC N/A'],
        ['FSC / Area Code', spec.part1.fscAreaCode || 'AREA XXXX / FSC XXXX'],
        ['Project / Design Version', `${identity.projectId} — ${identity.projectName} (${identity.designVersion})`],
        ['Designer / Department', `${identity.designer || '—'} / ${identity.department}`],
        ['Classification / Status', `${identity.designClassification} / ${identity.status}`],
        [
          'Distribution Statement',
          spec.part1.distributionStatement ||
            'DISTRIBUTION STATEMENT A. Approved for public release; distribution is unlimited.',
        ],
        [
          'Prepared / Reviewed / Approved',
          `${spec.part1.preparedBy || '—'} / ${spec.part1.reviewedBy || '—'} / ${spec.part1.approvedBy || '—'}`,
        ],
      ],
      font,
      bodySizeHalfPt,
      accentHex
    )
  );

  if (spec.part1.abstract.trim()) {
    children.push(
      new Paragraph({
        spacing: { before: 160, after: 60 },
        children: [
          new TextRun({ text: 'ABSTRACT', font, size: 18, bold: true, color: accentHex }),
        ],
      }),
      new Paragraph({
        spacing: { after: 120 },
        children: [
          new TextRun({ text: spec.part1.abstract, font, size: bodySizeHalfPt, color: '1E293B' }),
        ],
      })
    );
  }

  // PART II: Notice of Revision & Page Control Sheet (MIL-STD-1519 Format)
  children.push(
    new Paragraph({ children: [new PageBreak()] }),
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 100 },
      children: [
        new TextRun({
          text: 'PART II — NOTICE OF REVISION & PAGE CONTROL SHEET (MIL-STD-1519 FORMAT)',
          font,
          size: 24,
          bold: true,
          color: accentHex,
        }),
      ],
    }),
    createDocxTable(
      ['FIELD DESIGNATION', 'APPLICABLE SPECIFICATION DETAIL'],
      [
        ['Document Number', identity.documentId],
        ['Notice Number', spec.part2.noticeNumber || 'NOTICE 1'],
        ['Notice Date', spec.part2.noticeDate || identity.updatedAt.slice(0, 10)],
        ['Title', `${spec.part1.documentTypeLabel || 'MILITARY SPECIFICATION'} — ${spec.name}`],
      ],
      font,
      bodySizeHalfPt,
      accentHex
    ),
    new Paragraph({
      spacing: { before: 120, after: 60 },
      children: [
        new TextRun({
          text: `TO ALL HOLDERS OF ${identity.documentId}:`,
          font,
          size: bodySizeHalfPt,
          bold: true,
          color: '0F172A',
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 80 },
      children: [
        new TextRun({ text: '1. PEN AND INK CHANGE: ', font, size: bodySizeHalfPt, bold: true }),
        new TextRun({
          text:
            spec.part2.penAndInkChange ||
            'Record any immediate manual text or classification substitutions required on existing copies.',
          font,
          size: bodySizeHalfPt,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 80 },
      children: [
        new TextRun({ text: '2. REVISED AND SUPERSEDED PAGES: ', font, size: bodySizeHalfPt, bold: true }),
        new TextRun({ text: spec.part2.pageControlSummary, font, size: bodySizeHalfPt }),
      ],
    }),
    createDocxTable(
      ['NEW PAGE', 'DATE', 'SUPERSEDED PAGE', 'DATE'],
      spec.part2.pageControlTable.map((p) => [
        p.sectionOrPage,
        p.date,
        p.supersededPage || `${p.sectionOrPage} (Rev ${p.revision})`,
        p.supersededDate || p.status,
      ]),
      font,
      bodySizeHalfPt,
      accentHex
    ),
    new Paragraph({
      spacing: { before: 100, after: 60 },
      children: [
        new TextRun({ text: '3. RETENTION INSTRUCTION: ', font, size: bodySizeHalfPt, bold: true }),
        new TextRun({
          text:
            spec.part2.retentionInstruction ||
            'Retain this notice and insert immediately before the Table of Contents.',
          font,
          size: bodySizeHalfPt,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 100 },
      children: [
        new TextRun({ text: '4. VERIFICATION CLAUSE: ', font, size: bodySizeHalfPt, bold: true }),
        new TextRun({
          text:
            spec.part2.verificationClause ||
            `Holders of ${identity.documentId} will verify that the pen-and-ink changes and page changes indicated above have been entered.`,
          font,
          size: bodySizeHalfPt,
        }),
      ],
    }),
    createDocxTable(
      ['ROLE / METRIC', 'RESPONSIBLE AGENCY / IDENTIFIER'],
      [
        ['Custodian', spec.part2.custodian || identity.department],
        ['Preparing Activity', spec.part2.preparingActivity || identity.organization],
        ['Review Activities', spec.part2.reviewActivities || '—'],
        ['Project Number', spec.part2.projectNumber || identity.projectId],
        ['FSC', spec.part2.fsc || 'XXXX'],
      ],
      font,
      bodySizeHalfPt,
      accentHex
    ),
    new Paragraph({ spacing: { after: 100 }, children: [] }),
    createDocxTable(
      ['Revision', 'Date', 'Author', 'Summary of Changes', 'Affected Sections'],
      spec.part2.revisionLog.map((r) => [
        r.revision,
        r.date,
        r.author,
        r.summaryOfChanges,
        r.affectedSections,
      ]),
      font,
      bodySizeHalfPt,
      accentHex
    )
  );

  // PART III: Specification Body
  children.push(
    new Paragraph({ children: [new PageBreak()] }),
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 120 },
      children: [
        new TextRun({
          text: 'PART III — SPECIFICATION BODY (MIL-STD-961E STANDARD 6-SECTION STRUCTURE)',
          font,
          size: 24,
          bold: true,
          color: accentHex,
        }),
      ],
    })
  );

  spec.part3.sections
    .filter((s) => s.enabled)
    .forEach((sec, sIdx) => {
      const majorNum = sec.number.replace(/\.0$/, '') || String(sIdx + 1);
      children.push(
        new Paragraph({
          spacing: { before: 180, after: 80 },
          border: {
            bottom: { color: 'CBD5E1', size: 6, style: BorderStyle.SINGLE, space: 4 },
          },
          children: [
            new TextRun({
              text: `${sec.number}  ${sec.title.toUpperCase()}`,
              font,
              size: bodySizeHalfPt + 4,
              bold: true,
              color: accentHex,
            }),
          ],
        })
      );
      sec.subsections.forEach((sub, subIdx) =>
        appendSubsectionToDocx(
          sub,
          `${majorNum}.${subIdx + 1}`,
          children,
          font,
          bodySizeHalfPt,
          accentHex
        )
      );
    });

  // PART IV: Specification Sheet & Engineering Drawing Block (DD Form 672 / MS-Series Format)
  children.push(
    new Paragraph({ children: [new PageBreak()] }),
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 80 },
      children: [
        new TextRun({
          text: `PART IV — ${spec.part4.sheetTitle.toUpperCase()}`,
          font,
          size: 24,
          bold: true,
          color: accentHex,
        }),
      ],
    }),
    createDocxTable(
      ['COMPLIANCE / SYSTEM', 'REFERENCE VALUE'],
      [
        ['Approval', spec.part4.approvalLine || 'Form Approved — OMB No. 0704-0188'],
        ['Measurement Unit', identity.measurementSystem === 'Imperial' ? 'INCH-POUND' : 'METRIC'],
      ],
      font,
      bodySizeHalfPt,
      accentHex
    )
  );

  if (spec.part4.procurementClause) {
    children.push(
      new Paragraph({
        spacing: { before: 100, after: 100 },
        children: [
          new TextRun({ text: 'PROCUREMENT CLAUSE: ', font, size: bodySizeHalfPt, bold: true }),
          new TextRun({ text: spec.part4.procurementClause, font, size: bodySizeHalfPt }),
        ],
      })
    );
  }

  if (spec.part4.specSheetEntries.length > 0) {
    children.push(
      createDocxTable(
        ['Parameter', 'Specification Value', 'Unit / Verification Method'],
        spec.part4.specSheetEntries.map((e) => [
          e.parameter,
          `${e.specification}${e.proposed ? ' [PROPOSED]' : ''}`,
          e.unitOrMethod,
        ]),
        font,
        bodySizeHalfPt,
        accentHex
      )
    );
  }

  spec.part4.blocks.forEach((b) =>
    appendSpecBlockToDocx(b, children, font, bodySizeHalfPt, accentHex)
  );

  if (spec.part4.sheetRequirements && spec.part4.sheetRequirements.length > 0) {
    children.push(
      new Paragraph({
        spacing: { before: 120, after: 40 },
        children: [
          new TextRun({ text: 'SHEET REQUIREMENTS:', font, size: bodySizeHalfPt, bold: true, color: accentHex }),
        ],
      }),
      ...spec.part4.sheetRequirements.map(
        (req, i) =>
          new Paragraph({
            spacing: { after: 40 },
            indent: { left: 240 },
            children: [new TextRun({ text: `${i + 1}. ${req}`, font, size: bodySizeHalfPt })],
          })
      )
    );
  }

  if (spec.part4.engineeringNotes && spec.part4.engineeringNotes.length > 0) {
    children.push(
      new Paragraph({
        spacing: { before: 120, after: 40 },
        children: [
          new TextRun({ text: 'ENGINEERING NOTES:', font, size: bodySizeHalfPt, bold: true, color: accentHex }),
        ],
      }),
      ...spec.part4.engineeringNotes.map(
        (note, i) =>
          new Paragraph({
            spacing: { after: 40 },
            indent: { left: 240 },
            children: [new TextRun({ text: `${i + 1}. ${note}`, font, size: bodySizeHalfPt })],
          })
      )
    );
  }

  children.push(
    new Paragraph({
      spacing: { before: 140, after: 60 },
      children: [
        new TextRun({
          text: 'DD FORM 672 TITLE BLOCK',
          font,
          size: bodySizeHalfPt + 2,
          bold: true,
          color: accentHex,
        }),
      ],
    }),
    createDocxTable(
      ['ATTRIBUTE', 'DESIGNATION / VALUE'],
      [
        ['PREPARING ACTIVITY', spec.part4.titleBlock.preparingActivity || `${identity.organization} — ${identity.department}`],
        ['CUSTODIAN', spec.part4.titleBlock.custodian || spec.part2.custodian || '—'],
        ['REVIEW ACTIVITIES', spec.part4.titleBlock.reviewActivities || spec.part2.reviewActivities || '—'],
        ['USER ACTIVITIES', spec.part4.titleBlock.userActivities || '—'],
        ['PROJECT NUMBER', spec.part4.titleBlock.projectNumber || identity.projectId],
        ['DOCUMENT TYPE', spec.part4.titleBlock.documentType || 'MILITARY SPECIFICATION SHEET'],
        ['TITLE', spec.part4.titleBlock.specTitle || spec.name.toUpperCase()],
        ['SPECIFICATION SHEET NUMBER', spec.part4.titleBlock.specSheetNumber || spec.part4.titleBlock.drawingNumber],
        ['SUPERSEDING', spec.part4.titleBlock.superseding || '—'],
        ['EFFECTIVE DATE', spec.part4.titleBlock.effectiveDate || spec.part1.effectiveDate || identity.updatedAt.slice(0, 10)],
        ['FSC', spec.part4.titleBlock.fsc || spec.part2.fsc || '—'],
        ['DISTRIBUTION STATEMENT', spec.part4.titleBlock.distributionStatement || spec.part1.distributionStatement],
        ['DRAWING METADATA', `DWG ${spec.part4.titleBlock.drawingNumber} | Scale ${spec.part4.titleBlock.scale} | ${spec.part4.titleBlock.projection} | ${spec.part4.titleBlock.toleranceStandard}`],
        ['SHEET COUNT', spec.part4.titleBlock.sheetCount || 'Page 1 of 1 (DD Form 672)'],
      ],
      font,
      bodySizeHalfPt,
      accentHex
    )
  );

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: marginTwip,
              bottom: marginTwip,
              left: marginTwip,
              right: marginTwip,
            },
          },
        },
        children,
      },
    ],
  });

  return Packer.toBlob(doc);
}

export async function exportSpecificationToDocx(spec: SpecificationDocument) {
  const blob = await buildSpecificationDocxBlob(spec);
  const stem = sanitizeFilename(
    `${spec.identity.documentId || 'SPEC'}_${spec.name}_Rev${spec.identity.documentRevision}`,
    'XELIME_Specification'
  );
  triggerBlobDownload(blob, `${stem}.docx`);
}

function appendPdfLines(
  doc: jsPDF,
  text: string,
  x: number,
  yRef: { y: number },
  maxWidth: number,
  lineHeight: number,
  margin: number,
  pageHeight: number
) {
  const lines = doc.splitTextToSize(text, maxWidth) as string[];
  lines.forEach((line) => {
    if (yRef.y + lineHeight > pageHeight - margin) {
      doc.addPage();
      yRef.y = margin;
    }
    doc.text(line, x, yRef.y);
    yRef.y += lineHeight;
  });
}

function appendBlockToPdf(
  doc: jsPDF,
  block: SpecBlock,
  x: number,
  yRef: { y: number },
  maxWidth: number,
  margin: number,
  pageHeight: number,
  font: 'helvetica' | 'times' | 'courier',
  fontSize: number
) {
  const tag = block.proposed ? ' [PROPOSED]' : '';
  const lh = fontSize * 1.4;

  const ensureSpace = (needed: number) => {
    if (yRef.y + needed > pageHeight - margin) {
      doc.addPage();
      yRef.y = margin;
    }
  };

  switch (block.type) {
    case 'page_break':
      doc.addPage();
      yRef.y = margin;
      break;
    case 'heading':
      ensureSpace(22);
      doc.setFont(font, 'bold');
      doc.setFontSize(fontSize + 2);
      doc.setTextColor(15, 23, 42);
      appendPdfLines(doc, `${block.text}${tag}`, x, yRef, maxWidth, lh, margin, pageHeight);
      yRef.y += 4;
      break;
    case 'paragraph':
      if (!block.text.trim()) break;
      doc.setFont(font, 'normal');
      doc.setFontSize(fontSize);
      doc.setTextColor(30, 41, 59);
      appendPdfLines(doc, `${block.text}${tag}`, x, yRef, maxWidth, lh, margin, pageHeight);
      yRef.y += 4;
      break;
    case 'requirement':
      ensureSpace(26);
      doc.setFont(font, 'bold');
      doc.setFontSize(fontSize);
      doc.setTextColor(15, 23, 42);
      appendPdfLines(
        doc,
        `[${block.reqId}] ${block.title} (${block.priority} · ${block.verificationMethod})${tag}`,
        x,
        yRef,
        maxWidth,
        lh,
        margin,
        pageHeight
      );
      if (block.statement.trim()) {
        doc.setFont(font, 'normal');
        doc.setTextColor(51, 65, 85);
        appendPdfLines(doc, block.statement, x + 10, yRef, maxWidth - 10, lh, margin, pageHeight);
      }
      yRef.y += 4;
      break;
    case 'table':
      ensureSpace(24);
      if (block.caption) {
        doc.setFont(font, 'bold');
        doc.setFontSize(fontSize - 1);
        doc.setTextColor(71, 85, 105);
        appendPdfLines(doc, `Table: ${block.caption}${tag}`, x, yRef, maxWidth, lh, margin, pageHeight);
      }
      doc.setFont(font, 'bold');
      doc.setFontSize(fontSize - 1);
      doc.setTextColor(15, 23, 42);
      appendPdfLines(doc, block.headers.join(' | '), x, yRef, maxWidth, lh, margin, pageHeight);
      doc.setFont(font, 'normal');
      doc.setTextColor(51, 65, 85);
      block.rows.forEach((row) => {
        appendPdfLines(doc, row.join(' | '), x, yRef, maxWidth, lh, margin, pageHeight);
      });
      yRef.y += 6;
      break;
    case 'dimension':
      doc.setFont(font, 'normal');
      doc.setFontSize(fontSize);
      doc.setTextColor(15, 23, 42);
      appendPdfLines(
        doc,
        `Dimension — ${block.parameter}: ${block.nominal} ${block.tolerance} ${block.unit} [${block.measurementSystem}]${block.notes ? ` (${block.notes})` : ''}${tag}`,
        x,
        yRef,
        maxWidth,
        lh,
        margin,
        pageHeight
      );
      yRef.y += 3;
      break;
    case 'material':
      doc.setFont(font, 'normal');
      doc.setFontSize(fontSize);
      doc.setTextColor(15, 23, 42);
      appendPdfLines(
        doc,
        `Material — ${block.materialName} | Grade: ${block.specificationGrade} | Finish: ${block.finish} | ${block.properties}${tag}`,
        x,
        yRef,
        maxWidth,
        lh,
        margin,
        pageHeight
      );
      yRef.y += 3;
      break;
    case 'formula':
      doc.setFont('courier', 'normal');
      doc.setFontSize(fontSize);
      doc.setTextColor(15, 23, 42);
      appendPdfLines(
        doc,
        `${block.label}: ${block.expression} ${block.resultUnit ? `[${block.resultUnit}]` : ''}${tag}`,
        x,
        yRef,
        maxWidth,
        lh,
        margin,
        pageHeight
      );
      yRef.y += 3;
      break;
    case 'drawing':
      doc.setFont(font, 'bold');
      doc.setFontSize(fontSize);
      doc.setTextColor(15, 23, 42);
      appendPdfLines(
        doc,
        `Drawing ${block.drawingNumber}: ${block.title} (${block.scale}, ${block.projection}, ${block.sheetRef})${tag}`,
        x,
        yRef,
        maxWidth,
        lh,
        margin,
        pageHeight
      );
      if (block.notes) {
        doc.setFont(font, 'normal');
        appendPdfLines(doc, block.notes, x + 8, yRef, maxWidth - 8, lh, margin, pageHeight);
      }
      yRef.y += 4;
      break;
    case 'image':
      doc.setFont(font, 'italic');
      doc.setFontSize(fontSize - 0.5);
      doc.setTextColor(71, 85, 105);
      appendPdfLines(
        doc,
        `[Figure: ${block.caption || block.alt || 'Attached Image'}]${tag}`,
        x,
        yRef,
        maxWidth,
        lh,
        margin,
        pageHeight
      );
      yRef.y += 4;
      break;
    case 'note':
      doc.setFont(font, 'normal');
      doc.setFontSize(fontSize);
      doc.setTextColor(51, 65, 85);
      appendPdfLines(
        doc,
        `${block.noteKind.toUpperCase()}: ${block.text}${tag}`,
        x,
        yRef,
        maxWidth,
        lh,
        margin,
        pageHeight
      );
      yRef.y += 4;
      break;
    case 'checklist':
      doc.setFont(font, 'bold');
      doc.setFontSize(fontSize);
      doc.setTextColor(15, 23, 42);
      appendPdfLines(doc, `${block.title}${tag}`, x, yRef, maxWidth, lh, margin, pageHeight);
      doc.setFont(font, 'normal');
      block.items.forEach((it) => {
        appendPdfLines(
          doc,
          `${it.checked ? '[x]' : '[ ]'} ${it.text}`,
          x + 10,
          yRef,
          maxWidth - 10,
          lh,
          margin,
          pageHeight
        );
      });
      yRef.y += 4;
      break;
  }
}

export function buildSpecificationPdfBlob(spec: SpecificationDocument): Blob {
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const margin = Math.round(spec.formatting.pageMarginsInches * 72);
  const pageWidth = 612;
  const pageHeight = 792;
  const maxWidth = pageWidth - margin * 2;
  const font = mapPdfFont(spec.formatting.fontFamily);
  const fontSize = spec.formatting.fontSizePt;
  const [r, g, b] = hexToRgb(spec.formatting.accentColor);
  const yRef = { y: margin };
  const { identity } = spec;

  // Part I (MIL-STD-361-1 Self-Cover)
  doc.setFont(font, 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`PART I — ${spec.part1.documentTypeLabel || 'MILITARY SPECIFICATION'}`, margin, yRef.y);
  yRef.y += 20;

  doc.setFontSize(18);
  doc.setTextColor(r, g, b);
  appendPdfLines(doc, spec.name, margin, yRef, maxWidth, 22, margin, pageHeight);
  yRef.y += 4;

  doc.setFont(font, 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(71, 85, 105);
  appendPdfLines(doc, spec.part1.subtitle, margin, yRef, maxWidth, 15, margin, pageHeight);
  yRef.y += 10;

  doc.setDrawColor(203, 213, 225);
  doc.line(margin, yRef.y, pageWidth - margin, yRef.y);
  yRef.y += 14;

  const metaPairs = [
    `Measurement Sensitivity: ${spec.part1.measurementSensitivity || identity.measurementSystem}`,
    `Document ID: ${identity.documentId}   |   Revision: ${identity.documentRevision}   |   Effective Date: ${spec.part1.effectiveDate || identity.updatedAt.slice(0, 10)}`,
    `Superseding Notice: ${spec.part1.supersedingNotice || '—'}`,
    `Issuing Authority: ${spec.part1.issuingAuthority || `${identity.organization} — ${identity.department}`}`,
    `AMSC: ${spec.part1.amscNumber || 'AMSC N/A'}   |   FSC / Area: ${spec.part1.fscAreaCode || 'AREA XXXX / FSC XXXX'}`,
    `Project: ${identity.projectId} — ${identity.projectName} (${identity.designVersion})   |   Status: ${identity.status}`,
    `Distribution Statement: ${spec.part1.distributionStatement}`,
  ];
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  metaPairs.forEach((line) => {
    appendPdfLines(doc, line, margin, yRef, maxWidth, 13.5, margin, pageHeight);
  });
  yRef.y += 10;

  if (spec.part1.abstract.trim()) {
    doc.setFont(font, 'bold');
    doc.setFontSize(9.5);
    doc.text('ABSTRACT', margin, yRef.y);
    yRef.y += 13;
    doc.setFont(font, 'normal');
    appendPdfLines(doc, spec.part1.abstract, margin, yRef, maxWidth, 13.5, margin, pageHeight);
  }

  // Part II (MIL-STD-1519 Notice of Revision & Page Control)
  doc.addPage();
  yRef.y = margin;
  doc.setFont(font, 'bold');
  doc.setFontSize(12);
  doc.setTextColor(r, g, b);
  doc.text('PART II — NOTICE OF REVISION & PAGE CONTROL SHEET (MIL-STD-1519)', margin, yRef.y);
  yRef.y += 18;
  doc.setFont(font, 'normal');
  doc.setFontSize(fontSize);
  doc.setTextColor(51, 65, 85);
  appendPdfLines(
    doc,
    `Document: ${identity.documentId} | Notice: ${spec.part2.noticeNumber || 'NOTICE 1'} | Date: ${spec.part2.noticeDate || identity.updatedAt.slice(0, 10)}`,
    margin,
    yRef,
    maxWidth,
    14,
    margin,
    pageHeight
  );
  if (spec.part2.penAndInkChange) {
    appendPdfLines(doc, `1. PEN AND INK CHANGE: ${spec.part2.penAndInkChange}`, margin, yRef, maxWidth, 14, margin, pageHeight);
  }
  appendPdfLines(doc, `2. REVISED AND SUPERSEDED PAGES: ${spec.part2.pageControlSummary}`, margin, yRef, maxWidth, 14, margin, pageHeight);
  spec.part2.pageControlTable.forEach((row) => {
    appendPdfLines(
      doc,
      `• ${row.sectionOrPage} (${row.date}) -> Supersedes: ${row.supersededPage || row.sectionOrPage} (${row.supersededDate || row.status})`,
      margin + 10,
      yRef,
      maxWidth - 10,
      13,
      margin,
      pageHeight
    );
  });
  if (spec.part2.retentionInstruction) {
    appendPdfLines(doc, `3. RETENTION INSTRUCTION: ${spec.part2.retentionInstruction}`, margin, yRef, maxWidth, 14, margin, pageHeight);
  }
  if (spec.part2.verificationClause) {
    appendPdfLines(doc, `4. VERIFICATION CLAUSE: ${spec.part2.verificationClause}`, margin, yRef, maxWidth, 14, margin, pageHeight);
  }
  appendPdfLines(
    doc,
    `Custodian: ${spec.part2.custodian || identity.department} | Preparing Activity: ${spec.part2.preparingActivity || identity.organization} | Project: ${spec.part2.projectNumber || identity.projectId} | FSC: ${spec.part2.fsc || 'XXXX'}`,
    margin,
    yRef,
    maxWidth,
    14,
    margin,
    pageHeight
  );
  yRef.y += 6;
  spec.part2.revisionLog.forEach((rev) => {
    appendPdfLines(
      doc,
      `Rev ${rev.revision} (${rev.date}) by ${rev.author}: ${rev.summaryOfChanges} [${rev.affectedSections}]`,
      margin,
      yRef,
      maxWidth,
      14,
      margin,
      pageHeight
    );
  });

  // Part III (MIL-STD-961E Body)
  doc.addPage();
  yRef.y = margin;
  doc.setFont(font, 'bold');
  doc.setFontSize(12);
  doc.setTextColor(r, g, b);
  doc.text('PART III — SPECIFICATION BODY (MIL-STD-961E)', margin, yRef.y);
  yRef.y += 20;

  const renderSubPdf = (sub: SpecSubsection, numPrefix: string) => {
    if (yRef.y + 24 > pageHeight - margin) {
      doc.addPage();
      yRef.y = margin;
    }
    doc.setFont(font, 'bold');
    doc.setFontSize(fontSize + 0.5);
    doc.setTextColor(15, 23, 42);
    appendPdfLines(doc, `${numPrefix} ${sub.title}`, margin, yRef, maxWidth, 15, margin, pageHeight);
    yRef.y += 3;
    sub.blocks.forEach((blk) =>
      appendBlockToPdf(doc, blk, margin, yRef, maxWidth, margin, pageHeight, font, fontSize)
    );
    sub.children.forEach((child, cIdx) =>
      renderSubPdf(child, `${numPrefix}.${cIdx + 1}`)
    );
  };

  spec.part3.sections
    .filter((s) => s.enabled)
    .forEach((sec, sIdx) => {
      if (yRef.y + 28 > pageHeight - margin) {
        doc.addPage();
        yRef.y = margin;
      }
      doc.setFont(font, 'bold');
      doc.setFontSize(fontSize + 2);
      doc.setTextColor(r, g, b);
      doc.text(`${sec.number}  ${sec.title.toUpperCase()}`, margin, yRef.y);
      yRef.y += 16;
      const majorNum = sec.number.replace(/\.0$/, '') || String(sIdx + 1);
      sec.subsections.forEach((sub, subIdx) =>
        renderSubPdf(sub, `${majorNum}.${subIdx + 1}`)
      );
      yRef.y += 6;
    });

  // Part IV (DD Form 672 / MS-Series Specification Sheet & Engineering Drawing Block)
  doc.addPage();
  yRef.y = margin;
  doc.setFont(font, 'bold');
  doc.setFontSize(12);
  doc.setTextColor(r, g, b);
  doc.text(`PART IV — ${spec.part4.sheetTitle.toUpperCase()}`, margin, yRef.y);
  yRef.y += 16;
  doc.setFont(font, 'normal');
  doc.setFontSize(fontSize - 0.5);
  doc.setTextColor(51, 65, 85);
  appendPdfLines(
    doc,
    `Approval: ${spec.part4.approvalLine || 'Form Approved — OMB No. 0704-0188'} | Measurement Unit: ${identity.measurementSystem === 'Imperial' ? 'INCH-POUND' : 'METRIC'}`,
    margin,
    yRef,
    maxWidth,
    13,
    margin,
    pageHeight
  );
  if (spec.part4.procurementClause) {
    appendPdfLines(doc, `PROCUREMENT CLAUSE: ${spec.part4.procurementClause}`, margin, yRef, maxWidth, 13, margin, pageHeight);
    yRef.y += 4;
  }
  spec.part4.specSheetEntries.forEach((entry) => {
    appendPdfLines(
      doc,
      `• ${entry.parameter}: ${entry.specification}${entry.proposed ? ' [PROPOSED]' : ''} (${entry.unitOrMethod})`,
      margin,
      yRef,
      maxWidth,
      14,
      margin,
      pageHeight
    );
  });
  yRef.y += 8;
  spec.part4.blocks.forEach((blk) =>
    appendBlockToPdf(doc, blk, margin, yRef, maxWidth, margin, pageHeight, font, fontSize)
  );
  if (spec.part4.sheetRequirements && spec.part4.sheetRequirements.length > 0) {
    doc.setFont(font, 'bold');
    appendPdfLines(doc, 'SHEET REQUIREMENTS:', margin, yRef, maxWidth, 14, margin, pageHeight);
    doc.setFont(font, 'normal');
    spec.part4.sheetRequirements.forEach((req, idx) =>
      appendPdfLines(doc, `${idx + 1}. ${req}`, margin + 8, yRef, maxWidth - 8, 13, margin, pageHeight)
    );
    yRef.y += 4;
  }
  if (spec.part4.engineeringNotes && spec.part4.engineeringNotes.length > 0) {
    doc.setFont(font, 'bold');
    appendPdfLines(doc, 'ENGINEERING NOTES:', margin, yRef, maxWidth, 14, margin, pageHeight);
    doc.setFont(font, 'normal');
    spec.part4.engineeringNotes.forEach((note, idx) =>
      appendPdfLines(doc, `${idx + 1}. ${note}`, margin + 8, yRef, maxWidth - 8, 13, margin, pageHeight)
    );
    yRef.y += 6;
  }
  doc.setFont(font, 'bold');
  appendPdfLines(doc, 'DD FORM 672 TITLE BLOCK', margin, yRef, maxWidth, 14, margin, pageHeight);
  doc.setFont(font, 'normal');
  [
    `Preparing Activity: ${spec.part4.titleBlock.preparingActivity || identity.organization}`,
    `Custodian: ${spec.part4.titleBlock.custodian || spec.part2.custodian || '—'}`,
    `Spec Sheet No: ${spec.part4.titleBlock.specSheetNumber || spec.part4.titleBlock.drawingNumber} | FSC: ${spec.part4.titleBlock.fsc || '—'} | ${spec.part4.titleBlock.sheetCount || 'Page 1 of 1 (DD Form 672)'}`,
    `Drawing: ${spec.part4.titleBlock.drawingNumber} | Scale ${spec.part4.titleBlock.scale} | ${spec.part4.titleBlock.projection} | Tol: ${spec.part4.titleBlock.toleranceStandard}`,
  ].forEach((line) => appendPdfLines(doc, line, margin, yRef, maxWidth, 13, margin, pageHeight));

  return doc.output('blob');
}

export function exportSpecificationToPdf(spec: SpecificationDocument) {
  const blob = buildSpecificationPdfBlob(spec);
  const stem = sanitizeFilename(
    `${spec.identity.documentId || 'SPEC'}_${spec.name}_Rev${spec.identity.documentRevision}`,
    'XELIME_Specification'
  );
  triggerBlobDownload(blob, `${stem}.pdf`);
}

export async function buildDesignBriefDocxBlob(brief: DesignBriefDocument): Promise<Blob> {
  const font = mapDocxFont(brief.formatting.fontFamily);
  const size = Math.round(brief.formatting.fontSizePt * 2);
  const accentHex = hexToDocxColor(brief.formatting.accentColor);
  const marginTwip = convertInchesToTwip(brief.formatting.pageMarginsInches);

  const sections: Array<[string, string]> = [
    ['1. Executive Summary', brief.content.executiveSummary],
    ['2. Problem Statement & Opportunity', brief.content.problemStatement],
    ['3. Design Objectives', brief.content.designObjectives],
    ['4. Constraints & Scope Boundaries', brief.content.constraintsAndScope],
    ['5. Deliverables & Milestones', brief.content.deliverablesAndMilestones],
  ];

  const children: Array<Paragraph | Table> = [
    new Paragraph({
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: `${brief.metadata.organization} · DESIGN BRIEF (${brief.documentId} Rev ${brief.revision})`,
          font,
          size: 20,
          bold: true,
          color: '64748B',
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 120 },
      children: [
        new TextRun({ text: brief.title, font, size: 36, bold: true, color: accentHex }),
      ],
    }),
    new Paragraph({
      spacing: { after: 180 },
      children: [
        new TextRun({
          text: `Project: ${brief.metadata.projectId} — ${brief.metadata.projectName} · Designer: ${brief.metadata.designer || '—'} · Date: ${brief.metadata.date}`,
          font,
          size: Math.max(16, size - 2),
          color: '475569',
        }),
      ],
    }),
  ];

  sections.forEach(([title, body]) => {
    if (!body.trim()) return;
    children.push(
      new Paragraph({
        spacing: { before: 140, after: 60 },
        children: [new TextRun({ text: title, font, size: size + 2, bold: true, color: accentHex })],
      }),
      new Paragraph({
        spacing: { after: 100 },
        children: [new TextRun({ text: body, font, size, color: '1E293B' })],
      })
    );
  });

  if (brief.content.closingSignoff.trim()) {
    children.push(
      new Paragraph({
        spacing: { before: 180 },
        children: [new TextRun({ text: brief.content.closingSignoff, font, size, italics: true, color: '475569' })],
      })
    );
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: { margin: { top: marginTwip, bottom: marginTwip, left: marginTwip, right: marginTwip } },
        },
        children,
      },
    ],
  });

  return Packer.toBlob(doc);
}

export async function exportDesignBriefToDocx(brief: DesignBriefDocument) {
  const blob = await buildDesignBriefDocxBlob(brief);
  const stem = sanitizeFilename(`${brief.documentId}_${brief.title}_Rev${brief.revision}`, 'Design_Brief');
  triggerBlobDownload(blob, `${stem}.docx`);
}

export function buildDesignBriefPdfBlob(brief: DesignBriefDocument): Blob {
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const margin = Math.round(brief.formatting.pageMarginsInches * 72);
  const maxWidth = 612 - margin * 2;
  const pageHeight = 792;
  const font = mapPdfFont(brief.formatting.fontFamily);
  const yRef = { y: margin };

  doc.setFont(font, 'bold');
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(`${brief.metadata.organization} · DESIGN BRIEF (${brief.documentId} Rev ${brief.revision})`, margin, yRef.y);
  yRef.y += 20;

  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  appendPdfLines(doc, brief.title, margin, yRef, maxWidth, 22, margin, pageHeight);
  yRef.y += 4;

  doc.setFont(font, 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  appendPdfLines(
    doc,
    `Project: ${brief.metadata.projectId} — ${brief.metadata.projectName} · Designer: ${brief.metadata.designer || '—'} · Date: ${brief.metadata.date}`,
    margin,
    yRef,
    maxWidth,
    14,
    margin,
    pageHeight
  );
  yRef.y += 14;

  const sections: Array<[string, string]> = [
    ['1. Executive Summary', brief.content.executiveSummary],
    ['2. Problem Statement & Opportunity', brief.content.problemStatement],
    ['3. Design Objectives', brief.content.designObjectives],
    ['4. Constraints & Scope Boundaries', brief.content.constraintsAndScope],
    ['5. Deliverables & Milestones', brief.content.deliverablesAndMilestones],
  ];

  sections.forEach(([heading, body]) => {
    if (!body.trim()) return;
    doc.setFont(font, 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    appendPdfLines(doc, heading, margin, yRef, maxWidth, 16, margin, pageHeight);
    doc.setFont(font, 'normal');
    doc.setFontSize(brief.formatting.fontSizePt);
    doc.setTextColor(30, 41, 59);
    appendPdfLines(doc, body, margin, yRef, maxWidth, 15, margin, pageHeight);
    yRef.y += 8;
  });

  if (brief.content.closingSignoff.trim()) {
    doc.setFont(font, 'italic');
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    appendPdfLines(doc, brief.content.closingSignoff, margin, yRef, maxWidth, 14, margin, pageHeight);
  }

  return doc.output('blob');
}

export function exportDesignBriefToPdf(brief: DesignBriefDocument) {
  const blob = buildDesignBriefPdfBlob(brief);
  const stem = sanitizeFilename(`${brief.documentId}_${brief.title}_Rev${brief.revision}`, 'Design_Brief');
  triggerBlobDownload(blob, `${stem}.pdf`);
}

export function exportSpecificationToJson(spec: SpecificationDocument) {
  const blob = new Blob([JSON.stringify(spec, null, 2)], { type: 'application/json;charset=utf-8' });
  const stem = sanitizeFilename(`${spec.identity.documentId || 'SPEC'}_${spec.name}`, 'Specification');
  triggerBlobDownload(blob, `${stem}.json`);
}

export function exportFoundationToMarkdown(raw: FoundationRecord) {
  const fnd = normalizeFoundationRecord(raw);
  const md = buildFoundationMarkdown(fnd);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const stem = sanitizeFilename(
    `${fnd.documentId || 'XEL-DFD'}_${fnd.sections?.identity.designName || fnd.title}_Rev${fnd.revision || 'A'}`,
    'Design_Foundation'
  );
  triggerBlobDownload(blob, `${stem}.md`);
}

export async function buildFoundationDocxBlob(raw: FoundationRecord): Promise<Blob> {
  const fnd = normalizeFoundationRecord(raw);
  const sec = fnd.sections!;
  const fmt = fnd.formatting || {
    fontFamily: 'sans' as const,
    fontSizePt: 10,
    lineHeight: 1.45,
    pageMarginsInches: 0.75,
    accentColor: '#0F172A',
    paperColor: '#FFFFFF',
  };
  const font = mapDocxFont(fmt.fontFamily);
  const size = Math.round(fmt.fontSizePt * 2);
  const accentHex = hexToDocxColor(fmt.accentColor);
  const marginTwip = convertInchesToTwip(fmt.pageMarginsInches);
  const docType = getDocumentTypeMeta(fnd.documentType);
  const maturity = getMaturityMeta(fnd.maturityLevel);
  const adapt = DISCIPLINE_FOUNDATION_ADAPTATIONS[fnd.disciplineProfile || 'industrial_design'];

  const children: Array<Paragraph | Table> = [
    new Paragraph({
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: `${sec.identity.ownerProject || 'XELIME'} · ${docType.label.toUpperCase()} (${fnd.documentId || docType.code} REV ${fnd.revision || 'A'})`,
          font,
          size: 20,
          bold: true,
          color: '64748B',
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 100 },
      children: [
        new TextRun({
          text: sec.identity.designName || fnd.title,
          font,
          size: 36,
          bold: true,
          color: accentHex,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 180 },
      children: [
        new TextRun({
          text: `Version: ${fnd.designVersion || 'V01'} · Discipline: ${fnd.disciplineProfile} · Maturity: ${maturity.level} (${maturity.label}) · Lifecycle: ${fnd.lifecycleStage || 'DESIGN IDENTITY'}`,
          font,
          size: Math.max(16, size - 2),
          color: '475569',
        }),
      ],
    }),
  ];

  const addSectionHeading = (title: string, wfKey?: FoundationSectionKey) => {
    children.push(
      new Paragraph({
        spacing: { before: 160, after: 60 },
        children: [new TextRun({ text: title, font, size: size + 4, bold: true, color: accentHex })],
      })
    );
    if (wfKey && fnd.sectionWorkflows?.[wfKey]) {
      const wf = fnd.sectionWorkflows[wfKey]!;
      children.push(
        new Paragraph({
          spacing: { after: 80 },
          children: [
            new TextRun({
              text: `Workflow: ${wf.name} [${wf.status}] — ${wf.description}`,
              font,
              size: Math.max(16, size - 2),
              italics: true,
              color: '334155',
            }),
          ],
        })
      );
    }
  };

  const addField = (label: string, text: string) => {
    children.push(
      new Paragraph({
        spacing: { before: 60, after: 30 },
        children: [new TextRun({ text: label, font, size, bold: true, color: '0F172A' })],
      }),
      new Paragraph({
        spacing: { after: 80 },
        children: [new TextRun({ text: text.trim() || 'Not defined.', font, size, color: '334155' })],
      })
    );
  };

  addSectionHeading('1. Design Identity', '01');
  addField('Purpose', sec.identity.purpose);
  addField('User Goal', sec.identity.userGoal);
  if (sec.identity.targetUsers) addField('Target Users', sec.identity.targetUsers);
  if (sec.identity.problemStatement) addField('Problem Statement', sec.identity.problemStatement);

  addSectionHeading('2. Authoritative Base + References', '02');
  addField('Authoritative Base', sec.references.authoritativeBase);
  addField('Reference Summary', sec.references.referenceSummary);
  addField('Design Direction', sec.references.designDirection);
  if (sec.references.assets.length > 0) {
    children.push(
      createDocxTable(
        ['Asset Type', 'Title', 'Role', 'Rev', 'Reference'],
        sec.references.assets.map((a) => [
          a.assetType,
          a.title,
          a.role,
          a.revisionOrVersion || '—',
          a.referenceCodeOrUrl || '—',
        ]),
        font,
        size,
        accentHex
      )
    );
  }

  addSectionHeading(`3. ${adapt.section03Title.replace(/^03 · /, '')}`, '03');
  addField(adapt.section03Labels.mainViewOrForm, sec.structure.mainViewOrForm);
  addField(adapt.section03Labels.panelsOrSubsystems, sec.structure.panelsOrSubsystems);
  addField(adapt.section03Labels.tabsOrModules, sec.structure.tabsOrModules);
  addField(adapt.section03Labels.layoutRelationships, sec.structure.layoutRelationships);
  addField(
    'Envelope / Dimensions',
    `${adapt.section03Labels.widthOrLength}: ${sec.structure.widthOrLength || '—'} | ${adapt.section03Labels.height}: ${sec.structure.height || '—'} | ${adapt.section03Labels.minSizeOrDepth}: ${sec.structure.minSizeOrDepth || '—'}`
  );

  addSectionHeading(`4. ${adapt.section04Title.replace(/^04 · /, '')}`, '04');
  addField(adapt.section04Labels.mainControlsOrMechanisms, sec.functionality.mainControlsOrMechanisms);
  addField(adapt.section04Labels.displayedDataOrOutputs, sec.functionality.displayedDataOrOutputs);
  addField(adapt.section04Labels.primaryActionsOrOperations, sec.functionality.primaryActionsOrOperations);

  addSectionHeading('5. Design Lock Contract', '05');
  if (sec.designLock.lockItems.length > 0) {
    children.push(
      createDocxTable(
        ['Design Element', 'Status', 'Rationale'],
        sec.designLock.lockItems.map((l) => [l.element, l.status, l.rationale || '—']),
        font,
        size,
        accentHex
      )
    );
  }
  addField('LOCKED — Do Not Change', sec.designLock.lockedSummary);
  addField('CHANGE — Current Scope Only', sec.designLock.changeScopeSummary);

  addSectionHeading('6. Interaction Contract', '06');
  addField(adapt.section06Labels.interactionRules, sec.interaction.interactionRules);
  addField(adapt.section06Labels.keyboardOrControlInputs, sec.interaction.keyboardOrControlInputs);

  addSectionHeading(`7. ${adapt.section07Title.replace(/^07 · /, '')}`, '07');
  addField(adapt.section07Labels[0], sec.configurations.smallOrCompact);
  addField(adapt.section07Labels[1], sec.configurations.mediumOrStandard);
  addField(adapt.section07Labels[2], sec.configurations.largeOrExtended);
  addField(adapt.section07Labels[3], sec.configurations.fullOrExtreme);

  addSectionHeading(`8. ${adapt.section08Title.replace(/^08 · /, '')}`, '08');
  addField(adapt.section08Labels[0], sec.conditions.loadingOrStartup);
  addField(adapt.section08Labels[1], sec.conditions.readyOrNominal);
  addField(adapt.section08Labels[2], sec.conditions.emptyOrIdle);
  addField(adapt.section08Labels[3], sec.conditions.errorOrFailure);

  addSectionHeading(`9. ${adapt.section09Title.replace(/^09 · /, '')}`, '09');
  if (adapt.showSoftwareHostMode) addField('Preferred Host Mode', sec.integration.hostMode);
  addField(adapt.section09Labels.systemIntegrations, sec.integration.systemIntegrations);
  addField(adapt.section09Labels.dataOrMaterialSources, sec.integration.dataOrMaterialSources);
  addField(adapt.section09Labels.integrationBoundaries, sec.integration.integrationBoundaries);

  addSectionHeading('10. Validation Contract', '10');
  addField('Acceptance / Validation Checks', sec.validation.acceptanceChecks);
  addField('Known Risks / Open Questions', sec.validation.knownRisks);
  addField('Next Allowed Design Step', sec.validation.nextDesignStep);

  const doc = new Document({
    sections: [
      {
        properties: {
          page: { margin: { top: marginTwip, bottom: marginTwip, left: marginTwip, right: marginTwip } },
        },
        children,
      },
    ],
  });

  return Packer.toBlob(doc);
}

export async function exportFoundationToDocx(raw: FoundationRecord) {
  const fnd = normalizeFoundationRecord(raw);
  const blob = await buildFoundationDocxBlob(fnd);
  const stem = sanitizeFilename(
    `${fnd.documentId || 'XEL-DFD'}_${fnd.sections?.identity.designName || fnd.title}_Rev${fnd.revision || 'A'}`,
    'Design_Foundation'
  );
  triggerBlobDownload(blob, `${stem}.docx`);
}

export function buildFoundationPdfBlob(raw: FoundationRecord): Blob {
  const fnd = normalizeFoundationRecord(raw);
  const sec = fnd.sections!;
  const fmt = fnd.formatting || {
    fontFamily: 'sans' as const,
    fontSizePt: 10,
    lineHeight: 1.45,
    pageMarginsInches: 0.75,
    accentColor: '#0F172A',
    paperColor: '#FFFFFF',
  };
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const margin = Math.round(fmt.pageMarginsInches * 72);
  const maxWidth = 612 - margin * 2;
  const pageHeight = 792;
  const font = mapPdfFont(fmt.fontFamily);
  const yRef = { y: margin };
  const docType = getDocumentTypeMeta(fnd.documentType);
  const maturity = getMaturityMeta(fnd.maturityLevel);
  const adapt = DISCIPLINE_FOUNDATION_ADAPTATIONS[fnd.disciplineProfile || 'industrial_design'];

  doc.setFont(font, 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `${sec.identity.ownerProject || 'XELIME'} · ${docType.label.toUpperCase()} (${fnd.documentId || docType.code} REV ${fnd.revision || 'A'})`,
    margin,
    yRef.y
  );
  yRef.y += 18;

  doc.setFontSize(17);
  doc.setTextColor(15, 23, 42);
  appendPdfLines(doc, sec.identity.designName || fnd.title, margin, yRef, maxWidth, 21, margin, pageHeight);
  doc.setFont(font, 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  appendPdfLines(
    doc,
    `Version: ${fnd.designVersion || 'V01'} · Discipline: ${fnd.disciplineProfile} · Maturity: ${maturity.level} (${maturity.label}) · Stage: ${fnd.lifecycleStage || 'DESIGN IDENTITY'}`,
    margin,
    yRef,
    maxWidth,
    13,
    margin,
    pageHeight
  );
  yRef.y += 10;

  const writeSection = (heading: string, lines: Array<[string, string]>) => {
    if (yRef.y + 30 > pageHeight - margin) {
      doc.addPage();
      yRef.y = margin;
    }
    doc.setFont(font, 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    appendPdfLines(doc, heading, margin, yRef, maxWidth, 16, margin, pageHeight);
    lines.forEach(([label, val]) => {
      doc.setFont(font, 'bold');
      doc.setFontSize(9);
      doc.setTextColor(51, 65, 85);
      appendPdfLines(doc, label, margin, yRef, maxWidth, 13, margin, pageHeight);
      doc.setFont(font, 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(30, 41, 59);
      appendPdfLines(doc, val?.trim() || 'Not defined.', margin + 8, yRef, maxWidth - 8, 13, margin, pageHeight);
      yRef.y += 3;
    });
    yRef.y += 6;
  };

  writeSection('1. Design Identity', [
    ['Purpose', sec.identity.purpose],
    ['User Goal', sec.identity.userGoal],
    ['Target Users', sec.identity.targetUsers],
  ]);
  writeSection('2. Authoritative Base + References', [
    ['Authoritative Base', sec.references.authoritativeBase],
    ['Reference Summary', sec.references.referenceSummary],
    ['Design Direction', sec.references.designDirection],
    [
      'Reference Library',
      sec.references.assets
        .map((a) => `• [${a.role}] ${a.assetType}: ${a.title} (${a.referenceCodeOrUrl || '—'})`)
        .join('\n'),
    ],
  ]);
  writeSection(`3. ${adapt.section03Title.replace(/^03 · /, '')}`, [
    [adapt.section03Labels.mainViewOrForm, sec.structure.mainViewOrForm],
    [adapt.section03Labels.panelsOrSubsystems, sec.structure.panelsOrSubsystems],
    [adapt.section03Labels.layoutRelationships, sec.structure.layoutRelationships],
    [
      'Dimensions',
      `${sec.structure.widthOrLength || '—'} × ${sec.structure.height || '—'} × ${sec.structure.minSizeOrDepth || '—'}`,
    ],
  ]);
  writeSection(`4. ${adapt.section04Title.replace(/^04 · /, '')}`, [
    [adapt.section04Labels.mainControlsOrMechanisms, sec.functionality.mainControlsOrMechanisms],
    [adapt.section04Labels.displayedDataOrOutputs, sec.functionality.displayedDataOrOutputs],
    [adapt.section04Labels.primaryActionsOrOperations, sec.functionality.primaryActionsOrOperations],
  ]);
  writeSection('5. Design Lock Contract', [
    [
      'Design Lock Elements',
      sec.designLock.lockItems
        .map((l) => `• [${l.status}] ${l.element} — ${l.rationale || '—'}`)
        .join('\n'),
    ],
    ['LOCKED — Do Not Change', sec.designLock.lockedSummary],
    ['CHANGE — Current Scope', sec.designLock.changeScopeSummary],
  ]);
  writeSection('6. Interaction Contract', [
    [adapt.section06Labels.interactionRules, sec.interaction.interactionRules],
    [adapt.section06Labels.keyboardOrControlInputs, sec.interaction.keyboardOrControlInputs],
  ]);
  writeSection(`7. ${adapt.section07Title.replace(/^07 · /, '')}`, [
    [adapt.section07Labels[0], sec.configurations.smallOrCompact],
    [adapt.section07Labels[1], sec.configurations.mediumOrStandard],
    [adapt.section07Labels[2], sec.configurations.largeOrExtended],
    [adapt.section07Labels[3], sec.configurations.fullOrExtreme],
  ]);
  writeSection(`8. ${adapt.section08Title.replace(/^08 · /, '')}`, [
    [adapt.section08Labels[0], sec.conditions.loadingOrStartup],
    [adapt.section08Labels[1], sec.conditions.readyOrNominal],
    [adapt.section08Labels[2], sec.conditions.emptyOrIdle],
    [adapt.section08Labels[3], sec.conditions.errorOrFailure],
  ]);
  writeSection(`9. ${adapt.section09Title.replace(/^09 · /, '')}`, [
    [adapt.section09Labels.systemIntegrations, sec.integration.systemIntegrations],
    [adapt.section09Labels.dataOrMaterialSources, sec.integration.dataOrMaterialSources],
    [adapt.section09Labels.integrationBoundaries, sec.integration.integrationBoundaries],
  ]);
  writeSection('10. Validation Contract', [
    ['Acceptance / Validation Checks', sec.validation.acceptanceChecks],
    ['Known Risks / Open Questions', sec.validation.knownRisks],
    ['Next Allowed Design Step', sec.validation.nextDesignStep],
  ]);

  return doc.output('blob');
}

export function exportFoundationToPdf(raw: FoundationRecord) {
  const fnd = normalizeFoundationRecord(raw);
  const blob = buildFoundationPdfBlob(fnd);
  const stem = sanitizeFilename(
    `${fnd.documentId || 'XEL-DFD'}_${fnd.sections?.identity.designName || fnd.title}_Rev${fnd.revision || 'A'}`,
    'Design_Foundation'
  );
  triggerBlobDownload(blob, `${stem}.pdf`);
}
