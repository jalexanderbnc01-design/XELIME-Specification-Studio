import {
  BriefTemplateId,
  DesignBriefDocument,
  DesignProject,
  DesignerProfile,
  DocumentFormatting,
  FoundationRecord,
  PrototypeRecord,
  SpecBodySection,
  SpecBodySectionKey,
  SpecDisciplineId,
  SpecTemplateId,
  SpecificationDocument,
} from '../types/spec';
import { SPEC_DISCIPLINE_PROFILES } from './specProfiles';

export const MIL_BODY_SECTION_DEFS: Array<{
  key: SpecBodySectionKey;
  number: string;
  title: string;
}> = [
  { key: 'scope', number: '1.0', title: 'Scope' },
  { key: 'applicable_documents', number: '2.0', title: 'Applicable Documents' },
  { key: 'requirements', number: '3.0', title: 'Requirements' },
  { key: 'verification', number: '4.0', title: 'Verification' },
  { key: 'packaging', number: '5.0', title: 'Packaging' },
  { key: 'notes', number: '6.0', title: 'Notes' },
];

export const DEFAULT_SPEC_FORMATTING: DocumentFormatting = {
  fontFamily: 'sans',
  fontSizePt: 10,
  lineHeight: 1.45,
  pageMarginsInches: 0.75,
  accentColor: '#0F172A',
  paperColor: '#FFFFFF',
};

export const DEFAULT_BRIEF_FORMATTING: DocumentFormatting = {
  fontFamily: 'sans',
  fontSizePt: 10.5,
  lineHeight: 1.5,
  pageMarginsInches: 0.85,
  accentColor: '#0F172A',
  paperColor: '#FFFFFF',
};

export const DEFAULT_DESIGNER_PROFILE: DesignerProfile = {
  organization: 'XELIME',
  designerName: '',
  roleTitle: '',
  department: 'Industrial Design',
  email: '',
  phone: '',
  location: '',
  website: '',
  defaultMeasurementSystem: 'Metric',
  defaultDiscipline: 'industrial_design',
  defaultClassification: 'Consumer Product',
  standardsFamiliarity: [],
  bio: '',
  updatedAt: new Date(0).toISOString(),
};

export function buildEmptyDesignerProfile(): DesignerProfile {
  return {
    ...DEFAULT_DESIGNER_PROFILE,
    standardsFamiliarity: [],
    updatedAt: new Date().toISOString(),
  };
}

export function generateId(prefix = 'id'): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function buildDefaultBodySections(
  discipline: SpecDisciplineId = 'industrial_design',
  options?: { starterContent?: boolean }
): SpecBodySection[] {
  const profileMeta = SPEC_DISCIPLINE_PROFILES[discipline];
  const includeStarter = Boolean(options?.starterContent);

  return MIL_BODY_SECTION_DEFS.map((def) => {
    const suggestedTitles = profileMeta.suggestedSubsections[def.key] || ['General'];
    return {
      id: generateId(`sec-${def.key}`),
      key: def.key,
      number: def.number,
      title: def.title,
      enabled: true,
      subsections: suggestedTitles.map((subTitle, idx) => {
        const blocks = [];
        if (includeStarter && def.key === 'scope' && idx === 0) {
          blocks.push({
            id: generateId('blk'),
            type: 'paragraph' as const,
            text: `This specification establishes the physical, material, performance, and verification requirements for the ${profileMeta.label.toLowerCase()} assembly.`,
          });
        } else if (includeStarter && def.key === 'applicable_documents' && idx === 0) {
          blocks.push({
            id: generateId('blk'),
            type: 'table' as const,
            caption: 'Referenced Standards and Specifications',
            headers: ['Document ID', 'Title / Standard', 'Applicability'],
            rows: profileMeta.recommendedStandards.map((std) => [
              std,
              `${profileMeta.label} Reference Standard`,
              'Mandatory unless tailored',
            ]),
          });
        } else if (includeStarter && def.key === 'requirements' && idx === 0) {
          blocks.push({
            id: generateId('blk'),
            type: 'requirement' as const,
            reqId: 'REQ-3.1-01',
            title: 'Primary Functional Integrity',
            statement:
              'The assembly shall maintain full structural and functional operation under nominal service conditions without permanent deformation.',
            priority: 'Mandatory' as const,
            verificationMethod: 'Test' as const,
          });
        } else if (includeStarter && def.key === 'verification' && idx === 0) {
          blocks.push({
            id: generateId('blk'),
            type: 'checklist' as const,
            title: 'Baseline Qualification Checklist',
            items: [
              {
                id: generateId('chk'),
                text: 'Visual & dimensional inspection against Part IV engineering drawing block.',
                checked: false,
              },
              {
                id: generateId('chk'),
                text: 'Material certificates verified against Section 3.0 callouts.',
                checked: false,
              },
            ],
          });
        } else if (includeStarter && def.key === 'packaging' && idx === 0) {
          blocks.push({
            id: generateId('blk'),
            type: 'paragraph' as const,
            text: 'Units shall be individually protected against abrasion, moisture ingress, and transit shock during handling and shipment.',
          });
        } else if (includeStarter && def.key === 'notes' && idx === 0) {
          blocks.push({
            id: generateId('blk'),
            type: 'note' as const,
            noteKind: 'General' as const,
            text: `Units follow ${profileMeta.defaultUnitsNote}. Unconfirmed proposed AI values must be verified before release.`,
          });
        } else {
          blocks.push({
            id: generateId('blk'),
            type: 'paragraph' as const,
            text: '',
          });
        }

        return {
          id: generateId('sub'),
          title: subTitle,
          blocks,
          children: [],
        };
      }),
    };
  });
}

export function buildMilStdMainBodySections(itemName = '[Item / System Name]'): SpecBodySection[] {
  return [
    {
      id: generateId('sec-scope'),
      key: 'scope',
      number: '1.0',
      title: 'Scope',
      enabled: true,
      subsections: [
        {
          id: generateId('sub'),
          title: 'Scope',
          blocks: [
            {
              id: generateId('blk'),
              type: 'paragraph',
              text: `This specification establishes the performance, design, material, manufacturing, and verification requirements for ${itemName}, hereinafter referred to as the [Component / Assembly].`,
            },
          ],
          children: [],
        },
        {
          id: generateId('sub'),
          title: 'Classification',
          blocks: [
            {
              id: generateId('blk'),
              type: 'paragraph',
              text: 'The [Component / Assembly] shall be furnished in the following types, classes, grades, and dash sizes as specified (see 6.2):\n• Type I: Standard Service Configuration\n• Type II: Severe Environment / High-Load Configuration\n• Class A: Corrosion-Resistant Steel (CRES)\n• Class B: Anodized Aluminum Alloy',
            },
          ],
          children: [],
        },
      ],
    },
    {
      id: generateId('sec-docs'),
      key: 'applicable_documents',
      number: '2.0',
      title: 'Applicable Documents',
      enabled: true,
      subsections: [
        {
          id: generateId('sub'),
          title: 'General',
          blocks: [
            {
              id: generateId('blk'),
              type: 'paragraph',
              text: 'The documents listed in this section are specified in Sections 3, 4, or 5 of this specification. This section does not include documents cited in other sections of this specification or recommended for additional information or as examples.',
            },
          ],
          children: [],
        },
        {
          id: generateId('sub'),
          title: 'Government documents',
          blocks: [],
          children: [
            {
              id: generateId('sub'),
              title: 'Specifications, standards, and handbooks',
              blocks: [
                {
                  id: generateId('blk'),
                  type: 'paragraph',
                  text: 'The following specifications, standards, and handbooks form a part of this document to the extent specified herein. Unless otherwise specified, the issues of these documents are those cited in the solicitation or contract.',
                },
                {
                  id: generateId('blk'),
                  type: 'table',
                  caption: 'Government Specifications and Standards',
                  headers: ['Category', 'Document ID', 'Title'],
                  rows: [
                    ['Federal Specification', 'QQ-P-416', 'Plating, Cadmium (Electrodeposited)'],
                    ['Federal Specification', 'QQ-P-35', 'Passivation Treatments for Corrosion-Resistant Steel'],
                    ['DoD Specification', 'MIL-PRF-XXXXX', 'Parent System Performance Specification'],
                    ['DoD Specification', 'MIL-L-46010', 'Lubricant, Solid Film, Heat Cured'],
                    ['DoD Standard', 'MIL-STD-130', 'Identification Marking of U.S. Military Property'],
                    ['DoD Standard', 'MIL-STD-810', 'Environmental Engineering Considerations and Laboratory Tests'],
                    ['DoD Standard', 'MIL-STD-961', 'Defense and Program-Unique Specifications Format and Content'],
                  ],
                },
              ],
              children: [],
            },
            {
              id: generateId('sub'),
              title: 'Other Government documents, drawings, and publications',
              blocks: [
                {
                  id: generateId('blk'),
                  type: 'paragraph',
                  text: 'The following other Government documents, drawings, and publications form a part of this document to the extent specified herein. Unless otherwise specified, the issues are those cited in the solicitation:\n• Technical Manuals (TMs), Interface Control Documents (ICDs), and Engineering Drawings as designated.',
                },
              ],
              children: [],
            },
          ],
        },
        {
          id: generateId('sub'),
          title: 'Non-Government publications',
          blocks: [
            {
              id: generateId('blk'),
              type: 'table',
              caption: 'Non-Government Standards (SAE / ASTM)',
              headers: ['Organization', 'Document ID', 'Title'],
              rows: [
                ['SAE International', 'SAE AMS-QQ-S-763', 'Steel Bars, Wire, Shapes, and Forgings, Corrosion Resistant'],
                ['SAE International', 'SAE AS9100', 'Quality Management Systems — Requirements for Aviation, Space, and Defense Organizations'],
                ['ASTM International', 'ASTM E8 / E8M', 'Standard Test Methods for Tension Testing of Metallic Materials'],
              ],
            },
          ],
          children: [],
        },
        {
          id: generateId('sub'),
          title: 'Order of precedence',
          blocks: [
            {
              id: generateId('blk'),
              type: 'paragraph',
              text: 'Unless otherwise noted herein or in the contract, in the event of a conflict between the text of this document and the references cited herein, the text of this document takes precedence. Nothing in this document, however, supersedes applicable laws and regulations unless a specific exemption has been obtained.',
            },
          ],
          children: [],
        },
      ],
    },
    {
      id: generateId('sec-req'),
      key: 'requirements',
      number: '3.0',
      title: 'Requirements',
      enabled: true,
      subsections: [
        {
          id: generateId('sub'),
          title: 'First article / Qualification',
          blocks: [
            {
              id: generateId('blk'),
              type: 'paragraph',
              text: 'When specified (see 6.2), a sample shall be subjected to first article inspection in accordance with 4.2.',
            },
          ],
          children: [],
        },
        {
          id: generateId('sub'),
          title: 'Materials',
          blocks: [
            {
              id: generateId('blk'),
              type: 'material',
              materialName: 'Corrosion-Resistant Steel (CRES)',
              specificationGrade: 'QQ-S-763, Form 1, Condition A (FS 302 / 304 / 316)',
              finish: 'Cadmium plate per QQ-P-416 or Passivate per QQ-P-35',
              properties: 'Free from defects, seams, laps, cracks, or inclusions that adversely affect performance or service life.',
              supplierOrStandard: 'SAE AMS-QQ-S-763',
            },
          ],
          children: [],
        },
        {
          id: generateId('sub'),
          title: 'Design and construction',
          blocks: [
            {
              id: generateId('blk'),
              type: 'paragraph',
              text: 'The item shall conform to the dimensions, tolerances, and geometric configurations shown on Figure 1 / Specification Sheet MSXXXXX.',
            },
          ],
          children: [],
        },
        {
          id: generateId('sub'),
          title: 'Performance characteristics',
          blocks: [],
          children: [
            {
              id: generateId('sub'),
              title: 'Operating temperature range',
              blocks: [
                {
                  id: generateId('blk'),
                  type: 'requirement',
                  reqId: 'REQ-3.4.1',
                  title: 'Operating Temperature Envelope',
                  statement: 'The assembly shall operate continuously across -65°F to +275°F (-54°C to +135°C) without structural or functional degradation.',
                  priority: 'Mandatory',
                  verificationMethod: 'Test',
                },
              ],
              children: [],
            },
            {
              id: generateId('sub'),
              title: 'Structural / Mechanical load',
              blocks: [
                {
                  id: generateId('blk'),
                  type: 'requirement',
                  reqId: 'REQ-3.4.2',
                  title: 'Ultimate Tensile & Shear Load',
                  statement: 'Shall withstand [X,XXX] lbf ultimate tensile / shear load without permanent deformation.',
                  priority: 'Mandatory',
                  verificationMethod: 'Test',
                },
              ],
              children: [],
            },
            {
              id: generateId('sub'),
              title: 'Environmental resistance',
              blocks: [
                {
                  id: generateId('blk'),
                  type: 'requirement',
                  reqId: 'REQ-3.4.3',
                  title: 'Environmental Qualification',
                  statement: 'Shall withstand salt fog, humidity, vibration, and thermal shock per MIL-STD-810 without degradation.',
                  priority: 'Mandatory',
                  verificationMethod: 'Test',
                },
              ],
              children: [],
            },
          ],
        },
        {
          id: generateId('sub'),
          title: 'Dimensions and tolerances',
          blocks: [
            {
              id: generateId('blk'),
              type: 'dimension',
              parameter: 'Edge Break & Burr Removal',
              nominal: '0.005–0.015',
              tolerance: 'max',
              unit: 'in',
              measurementSystem: 'Imperial',
              notes: 'Break sharp edges and remove all burrs unless otherwise specified.',
            },
          ],
          children: [],
        },
        {
          id: generateId('sub'),
          title: 'Finish and protective coatings',
          blocks: [
            {
              id: generateId('blk'),
              type: 'paragraph',
              text: 'Surfaces shall be finished in accordance with Table II (e.g., Cadmium plate per QQ-P-416, Type II, Class 2, or Passivate per QQ-P-35).',
            },
          ],
          children: [],
        },
        {
          id: generateId('sub'),
          title: 'Identification and marking',
          blocks: [
            {
              id: generateId('blk'),
              type: 'paragraph',
              text: 'Each unit shall be permanently and legibly marked in accordance with MIL-STD-130 with the Part or Identifying Number (PIN), CAGE code, and lot/serial number.',
            },
          ],
          children: [],
        },
        {
          id: generateId('sub'),
          title: 'Workmanship',
          blocks: [
            {
              id: generateId('blk'),
              type: 'paragraph',
              text: 'Items shall be manufactured and processed in a thorough, workmanlike manner free of burrs, tool marks, nicks, corrosion, or foreign matter.',
            },
          ],
          children: [],
        },
      ],
    },
    {
      id: generateId('sec-ver'),
      key: 'verification',
      number: '4.0',
      title: 'Verification',
      enabled: true,
      subsections: [
        {
          id: generateId('sub'),
          title: 'Classification of inspections',
          blocks: [
            {
              id: generateId('blk'),
              type: 'paragraph',
              text: 'The inspection requirements specified herein are classified as follows:\na. First article inspection (see 4.2)\nb. Conformance inspection (see 4.3)',
            },
          ],
          children: [],
        },
        {
          id: generateId('sub'),
          title: 'First article inspection',
          blocks: [
            {
              id: generateId('blk'),
              type: 'paragraph',
              text: 'First article inspection shall consist of all examinations and tests specified in Table III.',
            },
          ],
          children: [],
        },
        {
          id: generateId('sub'),
          title: 'Conformance inspection',
          blocks: [
            {
              id: generateId('blk'),
              type: 'paragraph',
              text: 'Conformance inspection shall consist of Group A (visual and dimensional examination) and Group B (destructive/non-destructive sampling tests).',
            },
            {
              id: generateId('blk'),
              type: 'table',
              caption: 'TABLE III. REQUIREMENT VERIFICATION MATRIX',
              headers: [
                'REQUIREMENT PARAGRAPH',
                'TITLE',
                'VERIFICATION METHOD',
                'TEST / INSPECTION PARAGRAPH',
              ],
              rows: [
                ['3.2', 'Materials', 'Analysis / Certification', '4.4.1'],
                ['3.3', 'Design & Construction', 'Examination', '4.4.2'],
                ['3.4', 'Performance Characteristics', 'Test', '4.4.3'],
                ['3.5', 'Dimensions & Tolerances', 'Examination', '4.4.4'],
                ['3.6', 'Finish & Coatings', 'Inspection / Test', '4.4.5'],
                ['3.7', 'Identification & Marking', 'Examination', '4.4.6'],
              ],
            },
          ],
          children: [],
        },
      ],
    },
    {
      id: generateId('sec-pkg'),
      key: 'packaging',
      number: '5.0',
      title: 'Packaging',
      enabled: true,
      subsections: [
        {
          id: generateId('sub'),
          title: 'Packaging',
          blocks: [
            {
              id: generateId('blk'),
              type: 'paragraph',
              text: 'For acquisition purposes, the packaging requirements shall be as specified in the contract or order (see 6.2). When actual packaging of material is to be performed by DoD or in-house contractor personnel, these personnel need to contact the responsible packaging activity to ascertain packaging requirements.',
            },
          ],
          children: [],
        },
      ],
    },
    {
      id: generateId('sec-notes'),
      key: 'notes',
      number: '6.0',
      title: 'Notes',
      enabled: true,
      subsections: [
        {
          id: generateId('sub'),
          title: 'Intended use',
          blocks: [
            {
              id: generateId('blk'),
              type: 'paragraph',
              text: `The ${itemName} covered by this specification is intended for use in [Airframe / Ground Vehicle / Electronic / Maritime Subsystem Applications].`,
            },
          ],
          children: [],
        },
        {
          id: generateId('sub'),
          title: 'Acquisition requirements',
          blocks: [
            {
              id: generateId('blk'),
              type: 'paragraph',
              text: 'Acquisition documents should specify the following:\na. Title, number, and date of this specification.\nb. Part or Identifying Number (PIN) and dash size required (see 1.2 and 6.3).\nc. Whether first article inspection is required (see 3.1).\nd. Packaging requirements (see 5.1).',
            },
          ],
          children: [],
        },
        {
          id: generateId('sub'),
          title: 'Part or identifying number (PIN) breakdown',
          blocks: [
            {
              id: generateId('blk'),
              type: 'note',
              noteKind: 'General',
              text: 'Format: MSXXXXX + [Finish Code] + [Dash No.] + - + [Length Code] + [Lubrication Suffix]\nExample: MS20253 P 3 - 025 L\n• MS20253 — Basic Specification Sheet Number\n• P — Finish Code (P = Cadmium Plated; - = Passivated)\n• 3 — Diameter Dash Number (see Table I)\n• -025 — Length in hundredths of an inch (0.25 in.)\n• L — Lubrication Suffix (L = Solid Film Lubricant; omit if unlubricated)',
            },
          ],
          children: [],
        },
        {
          id: generateId('sub'),
          title: 'Subject term (key word) listing',
          blocks: [
            {
              id: generateId('blk'),
              type: 'paragraph',
              text: 'Fastener, Pin, Hinge, Corrosion-Resistant Steel, Structural Hardware, Dash Number.',
            },
          ],
          children: [],
        },
        {
          id: generateId('sub'),
          title: 'Superseding data',
          blocks: [
            {
              id: generateId('blk'),
              type: 'paragraph',
              text: 'This specification supersedes [Previous Document ID], dated Date.',
            },
          ],
          children: [],
        },
        {
          id: generateId('sub'),
          title: 'Changes from previous issue',
          blocks: [
            {
              id: generateId('blk'),
              type: 'paragraph',
              text: 'Marginal notations are not used in this revision to identify changes with respect to the previous issue due to the extent of the changes.',
            },
          ],
          children: [],
        },
      ],
    },
  ];
}

export function createSpecificationDocument(params?: {
  name?: string;
  disciplineProfile?: SpecDisciplineId;
  template?: SpecTemplateId;
  profile?: DesignerProfile;
  project?: DesignProject;
  documentId?: string;
  starterContent?: boolean;
  useMilStdMainStructure?: boolean;
}): SpecificationDocument {
  const now = new Date().toISOString();
  const today = now.slice(0, 10);
  const discipline =
    params?.disciplineProfile ||
    params?.project?.disciplineProfile ||
    params?.profile?.defaultDiscipline ||
    'industrial_design';
  const profileMeta = SPEC_DISCIPLINE_PROFILES[discipline];
  const project = params?.project;
  const designerProfile = params?.profile;

  const organization =
    project?.organization?.trim() ||
    designerProfile?.organization?.trim() ||
    'XELIME';
  const designer =
    project?.designer?.trim() ||
    designerProfile?.designerName?.trim() ||
    '';
  const department =
    project?.department?.trim() ||
    designerProfile?.department?.trim() ||
    'Industrial Design';
  const projectName = project?.projectName?.trim() || 'SYSTEM, SUBSYSTEM, OR COMPONENT NAME';
  const projectId = project?.projectId?.trim() || 'XEL-PRJ-0001';
  const documentId = params?.documentId?.trim() || 'MIL-DTL-XXXXX';
  const designVersion = project?.designVersion?.trim() || 'V01';
  const measurementSystem =
    project?.measurementSystem ||
    designerProfile?.defaultMeasurementSystem ||
    'Metric';
  const classification =
    project?.designClassification?.trim() ||
    designerProfile?.defaultClassification ||
    profileMeta.defaultClassification;

  const template = params?.template || 'mil_standard';
  const useMilStdMain =
    params?.useMilStdMainStructure ?? (template === 'mil_standard' && params?.starterContent !== false);

  return {
    id: generateId('spec'),
    name: params?.name?.trim() || `${projectName} Specification`,
    linkedProjectId: project?.id,
    disciplineProfile: discipline,
    template,
    identity: {
      organization,
      designer,
      department,
      projectName,
      projectId,
      documentId,
      designVersion,
      documentRevision: 'A',
      status: 'Draft',
      designClassification: classification,
      measurementSystem,
      createdAt: now,
      updatedAt: now,
    },
    part1: {
      subtitle: 'GENERAL REQUIREMENTS, DESIGN, AND PERFORMANCE SPECIFICATION',
      documentTypeLabel: 'MILITARY SPECIFICATION',
      measurementSensitivity:
        measurementSystem === 'Imperial'
          ? 'INCH-POUND (or NOT MEASUREMENT SENSITIVE)'
          : 'METRIC (or NOT MEASUREMENT SENSITIVE)',
      effectiveDate: today,
      supersedingNotice: 'SUPERSEDING MIL-XXX-XXXXX(XX), dated Date (See 6.5)',
      issuingAuthority: `${organization} — ${department}`,
      sealOrEmblemNote: '(Agency / Command / Organization Seal or Emblem)',
      amscNumber: 'AMSC N/A',
      fscAreaCode: 'AREA XXXX / FSC XXXX',
      preparedBy: designer || department,
      reviewedBy: '',
      approvedBy: '',
      distributionStatement:
        'DISTRIBUTION STATEMENT A. Approved for public release; distribution is unlimited.',
      abstract:
        params?.starterContent
          ? `Technical specification establishing performance, design, material, manufacturing, and verification requirements for ${projectName}.`
          : '',
      coverNotes: '',
    },
    part2: {
      noticeNumber: 'NOTICE 1',
      noticeDate: today,
      penAndInkChange:
        'Record any immediate manual text or classification substitutions required on existing copies (e.g., on self-cover, change "MILITARY SPECIFICATION" to "MILITARY STANDARD").',
      retentionInstruction:
        'Retain this notice and insert immediately before the Table of Contents.',
      verificationClause: `Holders of ${documentId} will verify that the pen-and-ink changes and the page changes and additions indicated above have been entered. This notice page will be retained as a check sheet until the specification is completely revised or canceled.`,
      custodian: `${department} / Custodian Activity`,
      preparingActivity: `${organization} — ${department}`,
      reviewActivities: 'Engineering / QA Review Activity',
      projectNumber: projectId,
      fsc: 'XXXX',
      revisionLog: [
        {
          id: generateId('rev'),
          revision: 'A',
          date: today,
          author: designer || department || 'Designer',
          summaryOfChanges: 'Initial specification baseline release (Draft).',
          affectedSections: 'All (Parts I–IV)',
        },
      ],
      pageControlSummary: `TO ALL HOLDERS OF ${documentId}: Retain this notice and verify page changes and additions entered below.`,
      pageControlTable: [
        {
          id: generateId('pgc'),
          sectionOrPage: 'Self-cover',
          revision: 'A',
          date: today,
          status: 'Active',
          supersededPage: '(REPRINTED WITHOUT CHANGE)',
          supersededDate: '—',
        },
        {
          id: generateId('pgc'),
          sectionOrPage: 'ii (Contents)',
          revision: 'A',
          date: today,
          status: 'Active',
          supersededPage: 'ii',
          supersededDate: today,
        },
        {
          id: generateId('pgc'),
          sectionOrPage: '1',
          revision: 'A',
          date: today,
          status: 'Active',
          supersededPage: '1',
          supersededDate: today,
        },
        {
          id: generateId('pgc'),
          sectionOrPage: '2',
          revision: 'A',
          date: today,
          status: 'Active',
          supersededPage: '2',
          supersededDate: today,
        },
        {
          id: generateId('pgc'),
          sectionOrPage: '3',
          revision: 'A',
          date: today,
          status: 'Active',
          supersededPage: '(NEW PAGE)',
          supersededDate: '—',
        },
      ],
    },
    part3: {
      sections: useMilStdMain
        ? buildMilStdMainBodySections(projectName)
        : buildDefaultBodySections(discipline, {
            starterContent: params?.starterContent,
          }),
    },
    part4: {
      sheetTitle: 'Specification Sheet & Engineering Drawing Block (DD Form 672 / MS-Series Format)',
      sheetDescription:
        'Consolidated technical parameters, dimensional callouts, sheet requirements, engineering notes, and DD Form 672 title block.',
      approvalLine: 'Form Approved — OMB No. 0704-0188',
      procurementClause:
        'THE REQUIREMENTS FOR ACQUIRING THE PRODUCT DESCRIBED HEREIN SHALL CONSIST OF THIS SPECIFICATION SHEET AND THE ISSUE OF THE GOVERNING SPECIFICATION LISTED IN THAT ISSUE OF THE ASSIST / DODISS CITED IN THE SOLICITATION.',
      drawingFrameNote:
        '[INSERT ORTHOGRAPHIC ENGINEERING DRAWING / CAD SCHEMATIC HERE — FRONT, SIDE, AND DETAIL VIEWS WITH CRITICAL DATUMS, CHAMFERS, AND TOLERANCE CALLOUTS]',
      specSheetEntries: profileMeta.specSheetFields.map((f) => ({
        id: generateId('sse'),
        parameter: f.parameter,
        specification: params?.starterContent ? 'TBD — Specify target value' : '',
        unitOrMethod: f.unitOrMethod,
      })),
      sheetRequirements: [
        'MATERIAL: Corrosion-resistant steel per QQ-S-763, Form 1, Condition A, straightened and cut to length; Composition FS 302, FS 304, or FS 316.',
        'FINISH: Cadmium plate per QQ-P-416, Type II, Class 2, or passivate per QQ-P-35.',
        'LUBRICATION: When specified, apply solid film lubricant per MIL-L-46010.',
      ],
      engineeringNotes: [
        measurementSystem === 'Imperial'
          ? 'Dimensions are in inches unless otherwise specified.'
          : 'Dimensions are in millimeters unless otherwise specified.',
        'Remove all burrs and sharp edges (0.005–0.015 in. / 0.13–0.38 mm).',
        '(R) Denotes change from previous revision.',
        'Interchangeability relationship: Universal and later parts of like dash numbers are universally, functionally, and dimensionally interchangeable.',
        'For design feature purposes, this standard takes precedence over procurement documents referenced herein.',
        'Referenced documents shall be of the issue in effect on date of invitations for bid.',
      ],
      titleBlock: {
        drawingNumber: `${documentId}-DWG-01`,
        scale: '1:1',
        projection: 'Third Angle',
        sheetNumber: '1 OF 1',
        drawnBy: designer || department,
        checkedBy: '',
        approvedBy: '',
        toleranceStandard:
          measurementSystem === 'Metric' ? 'ISO 2768-m' : 'ASME Y14.5',
        surfaceFinishDefault: 'Ra 1.6 µm unless noted',
        preparingActivity: `${organization} — ${department}`,
        custodian: `${department} / Custodian Activity`,
        reviewActivities: 'Service / Agency Codes',
        userActivities: 'Service / Agency Codes',
        projectNumber: projectId,
        documentType: 'MILITARY SPECIFICATION SHEET',
        specTitle: projectName.toUpperCase(),
        specSheetNumber: 'MSXXXXX X',
        superseding: 'MSXXXXX X, dated Date',
        effectiveDate: today,
        fsc: '5315',
        distributionStatement:
          'DISTRIBUTION STATEMENT A: Approved for public release; distribution is unlimited.',
        sheetCount: 'Page 1 of 1 (DD Form 672)',
      },
      blocks: params?.starterContent
        ? [
            {
              id: generateId('blk'),
              type: 'table',
              caption: 'TABLE I. DASH NUMBER DIMENSIONS',
              headers: ['DASH NO.', '1', '2', '3', '4', '5'],
              rows: [
                ['ØD (+0.000 / -0.001 in.)', '.062', '.093', '.125', '.156', '.188'],
                ['MIN. SHEAR LOAD (LBF)', '180', '400', '725', '1,130', '1,630'],
                ['WEIGHT / 100 PCS (LB)', '0.08', '0.19', '0.35', '0.55', '0.80'],
              ],
            },
            {
              id: generateId('blk'),
              type: 'drawing',
              drawingNumber: `${documentId}-DWG-01`,
              title: `${projectName} Orthographic Engineering Drawing`,
              scale: '1:1',
              projection: 'Third Angle',
              sheetRef: 'Page 1 of 1 (DD Form 672)',
              notes: 'Front, side, and detail views with critical datums, chamfers, and tolerance callouts.',
            },
          ]
        : [],
    },
    formatting: { ...DEFAULT_SPEC_FORMATTING },
    createdAt: now,
    updatedAt: now,
  };
}

export function createMilStdMainTemplateSpec(
  profile?: DesignerProfile,
  project?: DesignProject
): SpecificationDocument {
  return createSpecificationDocument({
    name: 'MIL-STD-961E / DD Form 672 — Main Specification Template',
    disciplineProfile: 'mechanical_engineering',
    template: 'mil_standard',
    profile,
    project: project || {
      id: generateId('prj'),
      projectId: 'XXXX-XXXX',
      projectName: 'SYSTEM, SUBSYSTEM, OR COMPONENT NAME',
      organization: 'DEPARTMENT OF DEFENSE — UNITED STATES OF AMERICA',
      designer: profile?.designerName || 'Preparing Activity',
      department: 'Army - XX / Navy - XX / Air Force - XX',
      designVersion: 'V01',
      designClassification: 'MILITARY SPECIFICATION',
      measurementSystem: 'Imperial',
      disciplineProfile: 'mechanical_engineering',
      status: 'Draft',
      summary:
        'Master MIL-STD-361-1 / MIL-STD-1519 / MIL-STD-961E / DD Form 672 specification template with self-cover, notice of revision, 6-section specification body, and engineering drawing specification sheet.',
      objectives: [
        'Provide standardized MIL-STD-961E 6-section structure.',
        'Maintain DD Form 672 specification sheet and engineering drawing block traceability.',
      ],
      keyConstraints: ['MIL-STD-961E format', 'DD Form 672 compliance'],
      targetStandards: ['MIL-STD-961', 'MIL-STD-810', 'MIL-STD-130', 'SAE AS9100'],
      notes: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    documentId: 'MIL-DTL-XXXXX',
    starterContent: true,
    useMilStdMainStructure: true,
  });
}

export function createUltratechStarterSpec(
  profile?: DesignerProfile,
  project?: DesignProject
): SpecificationDocument {
  const now = new Date().toISOString();
  const base = createSpecificationDocument({
    name: 'Ultratech Backpack — Detail Specification',
    disciplineProfile: 'industrial_design',
    template: 'mil_standard',
    profile,
    project: project || {
      id: generateId('prj'),
      projectId: 'XEL-PRJ-0001',
      projectName: 'Ultratech Backpack',
      organization: 'XELIME',
      designer: profile?.designerName || 'Lead Industrial Designer',
      department: 'Industrial Design',
      designVersion: 'V01',
      designClassification: 'Consumer Product',
      measurementSystem: 'Metric',
      disciplineProfile: 'industrial_design',
      status: 'Draft',
      summary:
        'Weather-resistant technical carry system designed for daily modular load carriage and protective electronics transport.',
      objectives: [
        'Achieve 24 L internal volume within airline personal-item envelope.',
        'Sustain 15 kg dynamic strap load without seam delamination.',
      ],
      keyConstraints: ['Target weight under 1,150 g', 'PFAS-free DWR outer shell'],
      targetStandards: ['ASTM D4169', 'ISO 2768-m', 'AATCC 22'],
      notes: '',
      createdAt: now,
      updatedAt: now,
    },
    documentId: 'XEL-DTL-0001',
    starterContent: false,
  });

  base.part1.abstract =
    'This MIL-STD-inspired detail specification defines the geometric envelope, textile and hardware materials, structural load requirements, environmental resistance, verification testing, and delivery packaging for the XELIME Ultratech Backpack (V01).';

  base.part3.sections = [
    {
      id: generateId('sec-scope'),
      key: 'scope',
      number: '1.0',
      title: 'Scope',
      enabled: true,
      subsections: [
        {
          id: generateId('sub'),
          title: 'Purpose & Product Intent',
          blocks: [
            {
              id: generateId('blk'),
              type: 'paragraph',
              text: 'This specification establishes the design, material, mechanical, and verification requirements for the XELIME Ultratech Backpack (XEL-PRJ-0001, Version V01), a weather-sealed 24-liter technical daypack engineered for daily equipment transport.',
            },
          ],
          children: [],
        },
        {
          id: generateId('sub'),
          title: 'Classification & Operating Environment',
          blocks: [
            {
              id: generateId('blk'),
              type: 'paragraph',
              text: 'Classified as a Consumer Product for all-weather urban and light-field carry across ambient temperatures from -10 °C to +45 °C.',
            },
          ],
          children: [],
        },
      ],
    },
    {
      id: generateId('sec-docs'),
      key: 'applicable_documents',
      number: '2.0',
      title: 'Applicable Documents',
      enabled: true,
      subsections: [
        {
          id: generateId('sub'),
          title: 'Referenced Standards',
          blocks: [
            {
              id: generateId('blk'),
              type: 'table',
              caption: 'Applicable Textile, Hardware, and Transit Standards',
              headers: ['Standard / ID', 'Title', 'Scope of Application'],
              rows: [
                ['ASTM D5034', 'Breaking Strength & Elongation of Textile Fabrics', 'Primary shell & lining tensile validation'],
                ['AATCC 22', 'Water Repellency: Spray Test', 'PFAS-free DWR outer coating verification'],
                ['ASTM D4169', 'Performance Testing of Shipping Containers', 'Distribution packaging qualification'],
              ],
            },
          ],
          children: [],
        },
      ],
    },
    {
      id: generateId('sec-req'),
      key: 'requirements',
      number: '3.0',
      title: 'Requirements',
      enabled: true,
      subsections: [
        {
          id: generateId('sub'),
          title: 'General Dimensional & Mass Requirements',
          blocks: [
            {
              id: generateId('blk'),
              type: 'dimension',
              parameter: 'External Envelope (H × W × D)',
              nominal: '470 × 305 × 175',
              tolerance: '± 5.0',
              unit: 'mm',
              measurementSystem: 'Metric',
              notes: 'Measured lightly stuffed to nominal 24 L profile.',
            },
            {
              id: generateId('blk'),
              type: 'dimension',
              parameter: 'Empty Assembly Mass',
              nominal: '1120',
              tolerance: '± 45',
              unit: 'g',
              measurementSystem: 'Metric',
              notes: 'Includes removable sternum strap and internal frame sheet.',
            },
          ],
          children: [],
        },
        {
          id: generateId('sub'),
          title: 'Materials & Hardware',
          blocks: [
            {
              id: generateId('blk'),
              type: 'material',
              materialName: '420D High-Tenacity Recycled Nylon Ripstop',
              specificationGrade: 'Carbonate-coated PU back + PFAS-free DWR face',
              finish: 'Matte Technical Charcoal',
              properties: 'Hydrostatic head >= 1500 mm; Tear strength >= 45 N',
              supplierOrStandard: 'AATCC 127 / ASTM D2261',
            },
            {
              id: generateId('blk'),
              type: 'requirement',
              reqId: 'REQ-3.2-01',
              title: 'Shoulder Harness Dynamic Load Capacity',
              statement:
                'The shoulder harness and upper grab handle anchor seams shall sustain 5,000 drop cycles with a 15 kg distributed payload without stitch failure or bar-tack tearing.',
              priority: 'Mandatory',
              verificationMethod: 'Test',
            },
          ],
          children: [],
        },
      ],
    },
    {
      id: generateId('sec-ver'),
      key: 'verification',
      number: '4.0',
      title: 'Verification',
      enabled: true,
      subsections: [
        {
          id: generateId('sub'),
          title: 'Qualification & Inspection Matrix',
          blocks: [
            {
              id: generateId('blk'),
              type: 'table',
              caption: 'Requirement Verification Matrix',
              headers: ['Req ID', 'Method', 'Sample Size', 'Acceptance Criteria'],
              rows: [
                ['Envelope & Mass', 'Inspection', '5 units (FAI)', 'Within ±5.0 mm and <= 1165 g'],
                ['REQ-3.2-01', 'Test', '3 units', 'Zero seam rupture after 5,000 cycles at 15 kg'],
              ],
            },
          ],
          children: [],
        },
      ],
    },
    {
      id: generateId('sec-pkg'),
      key: 'packaging',
      number: '5.0',
      title: 'Packaging',
      enabled: true,
      subsections: [
        {
          id: generateId('sub'),
          title: 'Unit Protection & Labeling',
          blocks: [
            {
              id: generateId('blk'),
              type: 'paragraph',
              text: 'Each unit shall ship flat-packed in a 100% recycled PE/kraft protective sleeve with 10 g silica desiccant sachet and exterior barcode/SKU label matching Document ID XEL-DTL-0001.',
            },
          ],
          children: [],
        },
      ],
    },
    {
      id: generateId('sec-notes'),
      key: 'notes',
      number: '6.0',
      title: 'Notes',
      enabled: true,
      subsections: [
        {
          id: generateId('sub'),
          title: 'Design Rationale & Revision Notes',
          blocks: [
            {
              id: generateId('blk'),
              type: 'note',
              noteKind: 'Design Rationale',
              text: 'Suspended laptop sleeve maintains 25 mm clearance above bottom panel to mitigate drop impact energy.',
            },
          ],
          children: [],
        },
      ],
    },
  ];

  base.part4.specSheetEntries = [
    {
      id: generateId('sse'),
      parameter: 'Internal Cargo Volume',
      specification: '24 L nominal',
      unitOrMethod: 'ASTM F2153 volumetric bead fill',
    },
    {
      id: generateId('sse'),
      parameter: 'External Dimensions',
      specification: '470 × 305 × 175 mm (± 5 mm)',
      unitOrMethod: 'Calibrated fixture',
    },
    {
      id: generateId('sse'),
      parameter: 'Primary Shell Textile',
      specification: '420D Recycled Nylon Ripstop, PU + DWR',
      unitOrMethod: 'Supplier COA & AATCC 22',
    },
    {
      id: generateId('sse'),
      parameter: 'Primary Zippers',
      specification: 'YKK #8 AquaGuard Reverse Coil',
      unitOrMethod: 'Incoming visual & cycle check',
    },
  ];

  return base;
}

export function createDesignBriefDocument(params?: {
  title?: string;
  disciplineProfile?: SpecDisciplineId;
  template?: BriefTemplateId;
  profile?: DesignerProfile;
  project?: DesignProject;
  linkedSpec?: SpecificationDocument;
}): DesignBriefDocument {
  const now = new Date().toISOString();
  const designer =
    params?.project?.designer || params?.profile?.designerName || '';
  const org = params?.project?.organization || params?.profile?.organization || 'XELIME';
  const dept =
    params?.project?.department || params?.profile?.department || 'Industrial Design';
  const projectName = params?.project?.projectName || 'New Design Project';
  const projectId = params?.project?.projectId || 'XEL-PRJ-0001';

  return {
    id: generateId('brief'),
    title: params?.title?.trim() || `${projectName} — Design Brief`,
    documentId: `XEL-BRF-${Math.floor(100 + Math.random() * 900)}`,
    revision: 'A',
    linkedProjectId: params?.project?.id,
    linkedSpecId: params?.linkedSpec?.id,
    disciplineProfile:
      params?.disciplineProfile ||
      params?.project?.disciplineProfile ||
      params?.profile?.defaultDiscipline ||
      'industrial_design',
    template: params?.template || 'standard_brief',
    metadata: {
      organization: org,
      designer,
      department: dept,
      projectName,
      projectId,
      date: now.slice(0, 10),
      audience: 'Engineering & Product Leadership',
      classification:
        params?.project?.designClassification ||
        params?.profile?.defaultClassification ||
        'Consumer Product',
    },
    content: {
      executiveSummary: '',
      problemStatement: '',
      designObjectives: '',
      constraintsAndScope: '',
      deliverablesAndMilestones: '',
      closingSignoff: designer
        ? `Prepared by ${designer}, ${dept} — ${org}`
        : `Prepared by ${dept} — ${org}`,
    },
    formatting: { ...DEFAULT_BRIEF_FORMATTING },
    createdAt: now,
    updatedAt: now,
  };
}

export function createDesignProject(params?: Partial<DesignProject>): DesignProject {
  const now = new Date().toISOString();
  return {
    id: params?.id || generateId('prj'),
    projectId: params?.projectId || 'XEL-PRJ-0001',
    projectName: params?.projectName || 'Untitled Project',
    organization: params?.organization || 'XELIME',
    designer: params?.designer || '',
    department: params?.department || 'Industrial Design',
    designVersion: params?.designVersion || 'V01',
    designClassification: params?.designClassification || 'Consumer Product',
    measurementSystem: params?.measurementSystem || 'Metric',
    disciplineProfile: params?.disciplineProfile || 'industrial_design',
    status: params?.status || 'Draft',
    summary: params?.summary || '',
    objectives: params?.objectives || [],
    keyConstraints: params?.keyConstraints || [],
    targetStandards: params?.targetStandards || [],
    notes: params?.notes || '',
    createdAt: params?.createdAt || now,
    updatedAt: now,
  };
}

export function createFoundationRecord(projectId: string, title = 'Design Foundation'): FoundationRecord {
  return {
    id: generateId('fnd'),
    projectId,
    title,
    designIntent: '',
    developmentDirection: '',
    userContext: '',
    aestheticAndFunctionalPrinciples: [],
    updatedAt: new Date().toISOString(),
  };
}

export function createPrototypeRecord(params?: Partial<PrototypeRecord>): PrototypeRecord {
  const now = new Date().toISOString();
  return {
    id: params?.id || generateId('prt'),
    projectId: params?.projectId || '',
    prototypeCode: params?.prototypeCode || 'XEL-PRT-001',
    name: params?.name || 'Engineering Mockup A',
    version: params?.version || 'V01',
    buildStage: params?.buildStage || 'Engineering Prototype',
    status: params?.status || 'Planned',
    materialsUsed: params?.materialsUsed || '',
    observations: params?.observations || '',
    createdAt: params?.createdAt || now,
    updatedAt: now,
  };
}
