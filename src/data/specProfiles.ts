import {
  SpecBodySectionKey,
  SpecDisciplineId,
} from '../types/spec';

export interface SpecDisciplineProfileMeta {
  id: SpecDisciplineId;
  label: string;
  shortLabel: string;
  description: string;
  defaultClassification: string;
  defaultUnitsNote: string;
  suggestedSubsections: Partial<Record<SpecBodySectionKey, string[]>>;
  recommendedStandards: string[];
  specSheetFields: Array<{ parameter: string; unitOrMethod: string }>;
}

export const SPEC_DISCIPLINE_PROFILES: Record<
  SpecDisciplineId,
  SpecDisciplineProfileMeta
> = {
  industrial_design: {
    id: 'industrial_design',
    label: 'Industrial Design',
    shortLabel: 'Industrial',
    description:
      'Physical consumer & commercial products, ergonomics, CMF, enclosure geometry, and manufacturing tolerances.',
    defaultClassification: 'Consumer Product',
    defaultUnitsNote: 'Metric (mm / g) primary with ISO 2768-m general tolerances',
    suggestedSubsections: {
      scope: ['Purpose & Product Intent', 'Operational Environment', 'Classification'],
      applicable_documents: ['Industry Standards', 'Safety & Compliance References'],
      requirements: [
        'General Functional Requirements',
        'Ergonomics & Human Factors',
        'Materials, Finishes & CMF',
        'Dimensional & Mass Constraints',
        'Environmental & Durability Performance',
      ],
      verification: ['Inspection & Dimensional Checks', 'Drop, Wear & Load Testing'],
      packaging: ['Primary Protective Packaging', 'Labeling & Unit Identification'],
      notes: ['Intended Use & Constraints', 'Ordering & Revision Notes'],
    },
    recommendedStandards: ['ISO 2768-m', 'ASTM D4169', 'RoHS 3 (EU 2015/863)'],
    specSheetFields: [
      { parameter: 'Overall Envelope (L × W × H)', unitOrMethod: 'mm / Caliper & CMM' },
      { parameter: 'Target Mass', unitOrMethod: 'g / Calibrated Scale' },
      { parameter: 'Primary Structural Material', unitOrMethod: 'Material Cert / Datasheet' },
      { parameter: 'Surface Finish & Color', unitOrMethod: 'Visual & Glossmeter' },
    ],
  },
  product_design: {
    id: 'product_design',
    label: 'Product Design',
    shortLabel: 'Product',
    description:
      'End-to-end physical or hybrid hardware/digital products, user workflows, and functional acceptance criteria.',
    defaultClassification: 'Commercial Product',
    defaultUnitsNote: 'Metric primary with user-facing acceptance tolerances',
    suggestedSubsections: {
      scope: ['Product Definition', 'Target User & Use Cases'],
      applicable_documents: ['Design Guidelines & External Standards'],
      requirements: [
        'Core Functional Requirements',
        'User Interaction & Usability',
        'Materials & Surface Aesthetics',
        'Reliability & Serviceability',
      ],
      verification: ['Functional Acceptance Matrix', 'Usability & Field Validation'],
      packaging: ['Retail & Transit Packaging', 'Included Documentation'],
      notes: ['Assumptions & Dependencies', 'Definitions'],
    },
    recommendedStandards: ['ISO 9241-210', 'ISO 9001'],
    specSheetFields: [
      { parameter: 'Product Footprint', unitOrMethod: 'mm' },
      { parameter: 'Operating Temperature Range', unitOrMethod: '°C' },
      { parameter: 'Ingress Protection Target', unitOrMethod: 'IEC 60529' },
    ],
  },
  architecture: {
    id: 'architecture',
    label: 'Architecture',
    shortLabel: 'Architecture',
    description:
      'Spatial assemblies, envelope systems, building code references, structural interfaces, and schedule tables.',
    defaultClassification: 'Architectural System',
    defaultUnitsNote: 'Metric (mm / m) or Imperial (ft-in) per project jurisdiction',
    suggestedSubsections: {
      scope: ['Project Scope & Spatial Boundaries', 'System Classification'],
      applicable_documents: ['Building Codes & Zoning', 'Material & Structural Standards'],
      requirements: [
        'Spatial & Geometric Requirements',
        'Envelope, Thermal & Acoustic Performance',
        'Materials, Assemblies & Finishes',
        'Life Safety & Accessibility',
      ],
      verification: ['Submittal & Shop Drawing Review', 'Field Inspection & Commissioning'],
      packaging: ['Site Delivery, Protection & Storage'],
      notes: ['Code Assumptions', 'Drawing Coordination Notes'],
    },
    recommendedStandards: ['IBC', 'ASHRAE 90.1', 'ASTM E119', 'ADA Standards'],
    specSheetFields: [
      { parameter: 'Floor-to-Floor / Clear Height', unitOrMethod: 'm / Laser Survey' },
      { parameter: 'Thermal Transmittance (U-Value)', unitOrMethod: 'W/(m²·K)' },
      { parameter: 'Fire Resistance Rating', unitOrMethod: 'Hours / ASTM E119' },
    ],
  },
  mechanical_engineering: {
    id: 'mechanical_engineering',
    label: 'Mechanical Engineering',
    shortLabel: 'Mechanical',
    description:
      'Precision mechanisms, load paths, GD&T tolerances, material grades, fasteners, and environmental qualification.',
    defaultClassification: 'Mechanical Assembly',
    defaultUnitsNote: 'Metric (mm, N, MPa) with ASME Y14.5 GD&T callouts',
    suggestedSubsections: {
      scope: ['Assembly Scope', 'System Interfaces & Boundary Conditions'],
      applicable_documents: ['ASME / ISO Mechanical Standards', 'Referenced Drawings'],
      requirements: [
        'Kinematic & Structural Performance',
        'Geometric Dimensioning & Tolerancing',
        'Materials, Heat Treatment & Coatings',
        'Thermal, Vibration & Fatigue Limits',
      ],
      verification: ['First Article Inspection (FAI)', 'Static Load & Fatigue Testing'],
      packaging: ['Corrosion Prevention & ESD/Shock Packaging', 'Part Marking'],
      notes: ['Tolerance Stack-Up Notes', 'Tooling & Machining Considerations'],
    },
    recommendedStandards: ['ASME Y14.5', 'ISO 2768-f', 'ASTM A240', 'MIL-STD-810'],
    specSheetFields: [
      { parameter: 'Max Operating Load', unitOrMethod: 'N / Load Cell' },
      { parameter: 'General Linear Tolerance', unitOrMethod: 'mm / ISO 2768' },
      { parameter: 'Yield Safety Factor', unitOrMethod: 'Ratio / FEA & Test' },
    ],
  },
  electronics: {
    id: 'electronics',
    label: 'Electronics',
    shortLabel: 'Electronics',
    description:
      'PCB assemblies, power budgets, electrical interfaces, EMC/EMI compliance, thermal dissipation, and firmware hooks.',
    defaultClassification: 'Electronic Hardware',
    defaultUnitsNote: 'SI electrical units (V, A, W, Hz, °C) and IPC class callouts',
    suggestedSubsections: {
      scope: ['Electrical System Scope', 'Operating Modes'],
      applicable_documents: ['IPC & UL Safety Standards', 'FCC / CE EMC Directives'],
      requirements: [
        'Power Supply & Consumption Budget',
        'Electrical & Signal Interfaces',
        'PCB Fabrication & Assembly (IPC Class)',
        'EMC / ESD & Thermal Limits',
      ],
      verification: ['Bench Electrical Characterization', 'Burn-In & EMC Pre-Compliance'],
      packaging: ['ESD Shielding & Moisture Barrier Bagging', 'Serial & Regulatory Labeling'],
      notes: ['Schematic & BOM References', 'Test Point Access Notes'],
    },
    recommendedStandards: ['IPC-A-610 Class 2', 'IEC 62368-1', 'FCC Part 15', 'RoHS'],
    specSheetFields: [
      { parameter: 'Input Supply Voltage', unitOrMethod: 'V DC / Bench DMM' },
      { parameter: 'Peak Power Dissipation', unitOrMethod: 'W / Thermal Probe' },
      { parameter: 'ESD Contact / Air Rating', unitOrMethod: 'kV / IEC 61000-4-2' },
    ],
  },
  footwear: {
    id: 'footwear',
    label: 'Footwear',
    shortLabel: 'Footwear',
    description:
      'Last geometry, upper patterning, midsole durometer, outsole traction, bonding peel strength, and sizing grading.',
    defaultClassification: 'Technical Footwear',
    defaultUnitsNote: 'Metric (mm, Shore C/A, N/mm) across full size run',
    suggestedSubsections: {
      scope: ['Footwear Category & Terrain Scope', 'Size Range & Last Reference'],
      applicable_documents: ['SATRA & ASTM Footwear Test Standards'],
      requirements: [
        'Upper Construction & Breathability',
        'Midsole Cushioning & Durometer',
        'Outsole Compound & Slip Resistance',
        'Seam, Bond Strength & Flex Durability',
      ],
      verification: ['Bond Peel & Flex Fatigue Testing', 'Wear Trial Protocol'],
      packaging: ['Shoe Box, Tissue & Desiccant', 'Size & Country-of-Origin Labeling'],
      notes: ['Grading Increments', 'Colorway & Trim Callouts'],
    },
    recommendedStandards: ['SATRA TM411', 'ASTM F2913', 'ISO 20344'],
    specSheetFields: [
      { parameter: 'Stack Height (Heel / Forefoot)', unitOrMethod: 'mm / Section Cut' },
      { parameter: 'Midsole Hardness', unitOrMethod: 'Asker C / Durometer' },
      { parameter: 'Sole-to-Upper Peel Strength', unitOrMethod: 'N/mm / SATRA TM411' },
    ],
  },
  apparel: {
    id: 'apparel',
    label: 'Apparel',
    shortLabel: 'Apparel',
    description:
      'Garment tech pack specifications, fabric GSM, stitch density, seam construction, wash shrinkage, and size grading.',
    defaultClassification: 'Technical Apparel',
    defaultUnitsNote: 'Metric (cm, GSM, SPI) with Point of Measure (POM) tolerances',
    suggestedSubsections: {
      scope: ['Garment Silhouette & Intended Layering', 'Size Grading Scope'],
      applicable_documents: ['AATCC & ASTM Textile Standards'],
      requirements: [
        'Shell, Lining & Trim Specifications',
        'Seam Construction & Stitch Density (SPI)',
        'Colorfastness, Shrinkage & Water Repellency',
        'Point of Measure (POM) Grading Tolerances',
      ],
      verification: ['Garment Measurement Audit', 'Wash & Abrasion Testing'],
      packaging: ['Polybag / Recyclable Fold Pack', 'Care Label & Hangtag Placement'],
      notes: ['Marker Efficiency & Cutting Notes', 'Care & Wash Instructions'],
    },
    recommendedStandards: ['ASTM D3776', 'AATCC 135', 'ISO 6330'],
    specSheetFields: [
      { parameter: 'Main Shell Fabric Weight', unitOrMethod: 'g/m² (GSM)' },
      { parameter: 'Stitch Density', unitOrMethod: 'Stitches / Inch (SPI)' },
      { parameter: 'Dimensional Stability (Wash)', unitOrMethod: '% / AATCC 135' },
    ],
  },
  furniture: {
    id: 'furniture',
    label: 'Furniture',
    shortLabel: 'Furniture',
    description:
      'Joinery, structural load ratings, upholstery flame/abrasion standards, knock-down hardware, and surface finishes.',
    defaultClassification: 'Contract / Residential Furniture',
    defaultUnitsNote: 'Metric (mm, kg, cycles) with BIFMA load references',
    suggestedSubsections: {
      scope: ['Piece Classification & Use Environment', 'Configuration Variants'],
      applicable_documents: ['ANSI/BIFMA & Fire Retardancy Standards'],
      requirements: [
        'Structural Frame & Joinery Requirements',
        'Wood, Metal & Upholstery Finishes',
        'Static, Dynamic & Stability Performance',
        'Hardware & Assembly Tolerances',
      ],
      verification: ['Static Seat/Surface Load Test', 'Cycle Fatigue & Stability Test'],
      packaging: ['Flat-Pack / Blanket Wrap Protection', 'Assembly Hardware Kit'],
      notes: ['Knock-Down Assembly Sequence', 'Care & Maintenance Notes'],
    },
    recommendedStandards: ['ANSI/BIFMA X5.1', 'ASTM D3574', 'TB 117-2013'],
    specSheetFields: [
      { parameter: 'Rated Static Load Capacity', unitOrMethod: 'kg / BIFMA Static Test' },
      { parameter: 'Upholstery Abrasion', unitOrMethod: 'Double Rubs / Wyzenbeek' },
      { parameter: 'Overall Assembled Footprint', unitOrMethod: 'mm' },
    ],
  },
  software_design: {
    id: 'software_design',
    label: 'Software Design',
    shortLabel: 'Software',
    description:
      'System architecture, functional requirements, API/data contracts, performance budgets, security controls, and test gates.',
    defaultClassification: 'Software System Specification',
    defaultUnitsNote: 'ms latency, % availability, throughput, and RFC/ISO references',
    suggestedSubsections: {
      scope: ['System Purpose & Context', 'Users & External Integrations'],
      applicable_documents: ['Security, Accessibility & Protocol Standards'],
      requirements: [
        'Functional Behavior & Workflows',
        'Data Models & API Contracts',
        'Performance, Reliability & Scalability',
        'Security, Privacy & Accessibility',
      ],
      verification: ['Unit, Integration & E2E Test Matrix', 'Load & Security Verification'],
      packaging: ['Build Artifacts, Release Packaging & Deployment Manifest'],
      notes: ['Architecture Decisions & Trade-offs', 'Operational Runbook Notes'],
    },
    recommendedStandards: ['WCAG 2.2 AA', 'OWASP ASVS', 'OpenAPI 3.1', 'ISO/IEC 25010'],
    specSheetFields: [
      { parameter: 'P95 API Response Time', unitOrMethod: 'ms / Load Test' },
      { parameter: 'Target Availability', unitOrMethod: '% / SLA Telemetry' },
      { parameter: 'Accessibility Conformance', unitOrMethod: 'WCAG 2.2 AA Audit' },
    ],
  },
  experimental_design: {
    id: 'experimental_design',
    label: 'Experimental Design',
    shortLabel: 'Experimental',
    description:
      'R&D prototypes, hypothesis-driven assemblies, novel material trials, instrumentation setups, and open unknowns.',
    defaultClassification: 'R&D / Experimental System',
    defaultUnitsNote: 'SI units with explicit uncertainty bounds',
    suggestedSubsections: {
      scope: ['Experimental Objective & Hypothesis', 'Boundary Conditions'],
      applicable_documents: ['Lab Safety & Reference Literature'],
      requirements: [
        'Baseline Architecture & Parameters',
        'Experimental Materials & Fabrication',
        'Instrumentation & Telemetry Hooks',
        'Safety Interlocks & Operating Envelope',
      ],
      verification: ['Bench Characterization Protocol', 'Failure Mode Observations'],
      packaging: ['Sample Containment, Labeling & Chain of Custody'],
      notes: ['Open Questions & Next Iterations', 'Observed Anomalies'],
    },
    recommendedStandards: ['ISO/IEC 17025 (Reference)', 'Lab Safety SOP'],
    specSheetFields: [
      { parameter: 'Primary Controlled Variable', unitOrMethod: 'SI Units ± Uncertainty' },
      { parameter: 'Sample Size / Trial Count', unitOrMethod: 'n Trials' },
    ],
  },
  custom: {
    id: 'custom',
    label: 'Custom Profile',
    shortLabel: 'Custom',
    description:
      'Flexible MIL-STD-inspired specification layout tailored manually to any bespoke discipline or hybrid domain.',
    defaultClassification: 'Technical Specification',
    defaultUnitsNote: 'User-defined Metric or Imperial units',
    suggestedSubsections: {
      scope: ['Purpose & Applicability'],
      applicable_documents: ['Referenced Documents'],
      requirements: ['General Requirements', 'Detailed Technical Requirements'],
      verification: ['Inspection & Verification Methods'],
      packaging: ['Preparation for Delivery'],
      notes: ['General Notes & Definitions'],
    },
    recommendedStandards: ['MIL-STD-961 (Structural Reference)'],
    specSheetFields: [
      { parameter: 'Key Parameter 1', unitOrMethod: 'Unit / Method' },
      { parameter: 'Key Parameter 2', unitOrMethod: 'Unit / Method' },
    ],
  },
};

export const SPEC_DISCIPLINE_LIST: SpecDisciplineProfileMeta[] = Object.values(
  SPEC_DISCIPLINE_PROFILES
);
