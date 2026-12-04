export type AppModule =
  | 'profile'
  | 'projects'
  | 'knowledge'
  | 'foundation'
  | 'specifications'
  | 'prototypes'
  | 'verification'
  | 'documents'
  | 'ai_assistant';

export type MeasurementSystem = 'Metric' | 'Imperial';

export type SpecDocumentStatus =
  | 'Draft'
  | 'In Review'
  | 'Approved'
  | 'Released'
  | 'Obsolete';

export type ProjectStatus =
  | 'Concept'
  | 'Active'
  | 'Review'
  | 'Approved'
  | 'On Hold'
  | 'Archived'
  | 'Completed'
  | 'Draft';

export type SpecDisciplineId =
  | 'industrial_design'
  | 'product_design'
  | 'architecture'
  | 'mechanical_engineering'
  | 'electronics'
  | 'footwear'
  | 'apparel'
  | 'furniture'
  | 'software_design'
  | 'experimental_design'
  | 'custom';

export type SpecTemplateId =
  | 'mil_standard'
  | 'engineering_modern'
  | 'minimal_technical'
  | 'studio_dossier';

export type BriefTemplateId =
  | 'standard_brief'
  | 'modern_brief'
  | 'minimal_brief'
  | 'technical_brief';

export type DocumentFontFamily = 'sans' | 'serif' | 'editorial' | 'mono';

export type DriveExportFormat = 'google_doc' | 'docx' | 'pdf';

export type SpecPartId = 'part1' | 'part2' | 'part3' | 'part4';

export type SpecBodySectionKey =
  | 'scope'
  | 'applicable_documents'
  | 'requirements'
  | 'verification'
  | 'packaging'
  | 'notes';

export type SpecBlockType =
  | 'heading'
  | 'paragraph'
  | 'requirement'
  | 'table'
  | 'image'
  | 'drawing'
  | 'dimension'
  | 'material'
  | 'formula'
  | 'note'
  | 'checklist'
  | 'page_break';

export interface SpecBlockBase {
  id: string;
  type: SpecBlockType;
  proposed?: boolean;
  proposedReason?: string;
}

export interface HeadingBlock extends SpecBlockBase {
  type: 'heading';
  level: 1 | 2 | 3;
  text: string;
}

export interface ParagraphBlock extends SpecBlockBase {
  type: 'paragraph';
  text: string;
}

export interface RequirementBlock extends SpecBlockBase {
  type: 'requirement';
  reqId: string;
  title: string;
  statement: string;
  priority: 'Mandatory' | 'Recommended' | 'Optional';
  verificationMethod: 'Inspection' | 'Analysis' | 'Demonstration' | 'Test';
}

export interface TableBlock extends SpecBlockBase {
  type: 'table';
  caption: string;
  headers: string[];
  rows: string[][];
}

export interface ImageBlock extends SpecBlockBase {
  type: 'image';
  caption: string;
  url: string;
  alt: string;
  aspectNote?: string;
}

export interface DrawingBlock extends SpecBlockBase {
  type: 'drawing';
  drawingNumber: string;
  title: string;
  scale: string;
  projection: 'Third Angle' | 'First Angle' | 'Isometric' | 'Schematic';
  sheetRef: string;
  imageUrl?: string;
  notes: string;
}

export interface DimensionBlock extends SpecBlockBase {
  type: 'dimension';
  parameter: string;
  nominal: string;
  tolerance: string;
  unit: string;
  measurementSystem: MeasurementSystem;
  notes?: string;
}

export interface MaterialBlock extends SpecBlockBase {
  type: 'material';
  materialName: string;
  specificationGrade: string;
  finish: string;
  properties: string;
  supplierOrStandard?: string;
}

export interface FormulaBlock extends SpecBlockBase {
  type: 'formula';
  label: string;
  expression: string;
  variables: string;
  resultUnit: string;
}

export interface NoteBlock extends SpecBlockBase {
  type: 'note';
  noteKind: 'General' | 'Caution' | 'Warning' | 'Design Rationale';
  text: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  checked: boolean;
}

export interface ChecklistBlock extends SpecBlockBase {
  type: 'checklist';
  title: string;
  items: ChecklistItem[];
}

export interface PageBreakBlock extends SpecBlockBase {
  type: 'page_break';
  label?: string;
}

export type SpecBlock =
  | HeadingBlock
  | ParagraphBlock
  | RequirementBlock
  | TableBlock
  | ImageBlock
  | DrawingBlock
  | DimensionBlock
  | MaterialBlock
  | FormulaBlock
  | NoteBlock
  | ChecklistBlock
  | PageBreakBlock;

export interface SpecSubsection {
  id: string;
  title: string;
  blocks: SpecBlock[];
  children: SpecSubsection[];
}

export interface SpecBodySection {
  id: string;
  key: SpecBodySectionKey;
  number: string;
  title: string;
  enabled: boolean;
  subsections: SpecSubsection[];
}

export interface RevisionEntry {
  id: string;
  revision: string;
  date: string;
  author: string;
  summaryOfChanges: string;
  affectedSections: string;
}

export interface PageControlRow {
  id: string;
  sectionOrPage: string;
  revision: string;
  date: string;
  status: string;
  supersededPage?: string;
  supersededDate?: string;
}

export interface SpecSheetEntry {
  id: string;
  parameter: string;
  specification: string;
  unitOrMethod: string;
  proposed?: boolean;
}

export interface EngineeringTitleBlock {
  drawingNumber: string;
  scale: string;
  projection: 'Third Angle' | 'First Angle' | 'Isometric';
  sheetNumber: string;
  drawnBy: string;
  checkedBy: string;
  approvedBy: string;
  toleranceStandard: string;
  surfaceFinishDefault: string;
  preparingActivity?: string;
  custodian?: string;
  reviewActivities?: string;
  userActivities?: string;
  projectNumber?: string;
  documentType?: string;
  specTitle?: string;
  specSheetNumber?: string;
  superseding?: string;
  effectiveDate?: string;
  fsc?: string;
  distributionStatement?: string;
  sheetCount?: string;
}

export interface ProjectIdentityMeta {
  organization: string;
  designer: string;
  department: string;
  projectName: string;
  projectId: string;
  documentId: string;
  designVersion: string;
  documentRevision: string;
  status: SpecDocumentStatus;
  designClassification: string;
  measurementSystem: MeasurementSystem;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentFormatting {
  fontFamily: DocumentFontFamily;
  fontSizePt: number;
  lineHeight: number;
  pageMarginsInches: number;
  accentColor: string;
  paperColor: string;
}

export interface SpecificationDocument {
  id: string;
  name: string;
  linkedProjectId?: string;
  disciplineProfile: SpecDisciplineId;
  template: SpecTemplateId;
  identity: ProjectIdentityMeta;
  part1: {
    subtitle: string;
    documentTypeLabel: string;
    measurementSensitivity?: string;
    effectiveDate?: string;
    supersedingNotice?: string;
    issuingAuthority?: string;
    sealOrEmblemNote?: string;
    amscNumber?: string;
    fscAreaCode?: string;
    preparedBy: string;
    reviewedBy: string;
    approvedBy: string;
    distributionStatement: string;
    abstract: string;
    coverNotes: string;
  };
  part2: {
    noticeNumber?: string;
    noticeDate?: string;
    penAndInkChange?: string;
    retentionInstruction?: string;
    verificationClause?: string;
    custodian?: string;
    preparingActivity?: string;
    reviewActivities?: string;
    projectNumber?: string;
    fsc?: string;
    revisionLog: RevisionEntry[];
    pageControlSummary: string;
    pageControlTable: PageControlRow[];
  };
  part3: {
    sections: SpecBodySection[];
  };
  part4: {
    sheetTitle: string;
    sheetDescription: string;
    approvalLine?: string;
    procurementClause?: string;
    drawingFrameNote?: string;
    specSheetEntries: SpecSheetEntry[];
    sheetRequirements?: string[];
    engineeringNotes?: string[];
    titleBlock: EngineeringTitleBlock;
    blocks: SpecBlock[];
  };
  formatting: DocumentFormatting;
  driveFileId?: string;
  driveWebViewLink?: string;
  driveExportedAt?: string;
  driveFolderName?: string;
  driveSyncStatus?: 'synced' | 'pending_auth' | 'error';
  driveSyncError?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DesignBriefDocument {
  id: string;
  title: string;
  documentId: string;
  revision: string;
  linkedProjectId?: string;
  linkedSpecId?: string;
  disciplineProfile: SpecDisciplineId;
  template: BriefTemplateId;
  metadata: {
    organization: string;
    designer: string;
    department: string;
    projectName: string;
    projectId: string;
    date: string;
    audience: string;
    classification: string;
  };
  content: {
    executiveSummary: string;
    problemStatement: string;
    designObjectives: string;
    constraintsAndScope: string;
    deliverablesAndMilestones: string;
    closingSignoff: string;
  };
  formatting: DocumentFormatting;
  driveFileId?: string;
  driveWebViewLink?: string;
  driveExportedAt?: string;
  driveFolderName?: string;
  driveSyncStatus?: 'synced' | 'pending_auth' | 'error';
  driveSyncError?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DesignerProfile {
  organization: string;
  designerName: string;
  roleTitle: string;
  department: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  defaultMeasurementSystem: MeasurementSystem;
  defaultDiscipline: SpecDisciplineId;
  defaultClassification: string;
  standardsFamiliarity: string[];
  bio: string;
  updatedAt: string;
}

export interface DesignProject {
  id: string;
  projectId: string; // XEL-PRJ-0001
  projectName: string;
  organization: string;
  designer: string;
  department: string;
  contributors?: string[];
  designVersion: string; // V01
  designRevision?: string; // Rev A
  designClassification: string;
  measurementSystem: MeasurementSystem;
  disciplineProfile: SpecDisciplineId;
  status: ProjectStatus;
  maturity?: DesignMaturityLevel;
  summary: string;
  objectives?: string[];
  keyConstraints?: string[];
  targetStandards?: string[];
  tags?: string[];
  notes?: string;
  storageLocation?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DesignDecisionRecord {
  id: string;
  decisionId: string; // XEL-DEC-0001
  projectId: string;
  title: string;
  problem: string;
  alternatives: string[];
  selectedOption: string;
  reasoning: string;
  supportingEvidence: string;
  affectedComponents: string[];
  relatedRequirements: string[];
  status: 'Draft' | 'Approved' | 'Superseded';
  decisionDate: string;
  approvedBy: string;
  createdAt: string;
  updatedAt: string;
}

export type ProjectAssetCategory =
  | 'Image'
  | 'Vector'
  | 'CAD'
  | 'BIM'
  | '3D Model'
  | 'Document'
  | 'Spreadsheet'
  | 'Web Prototype'
  | 'Research Data'
  | 'External URL';

export interface ProjectAssetItem {
  id: string;
  assetId: string; // XEL-AST-0001
  projectId: string;
  category: ProjectAssetCategory;
  filename: string;
  fileType: string;
  url: string;
  storageLocation: string;
  revision: string;
  description: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ProjectComponentItem {
  id: string;
  componentId: string; // XEL-CMP-0001
  projectId: string;
  name: string;
  subsystem: string;
  materialId?: string;
  status: 'Concept' | 'Prototype' | 'Production' | 'Obsolete';
  specRef?: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectMaterialItem {
  id: string;
  materialId: string; // XEL-MAT-0001
  projectId: string;
  name: string;
  gradeOrStandard: string;
  finish: string;
  densityOrWeight: string;
  sustainabilityNotes: string;
  createdAt: string;
  updatedAt: string;
}

export type ProjectRelationshipType =
  | 'belongs_to'
  | 'derived_from'
  | 'references'
  | 'depends_on'
  | 'contains'
  | 'satisfies'
  | 'verified_by'
  | 'supersedes'
  | 'restricted_by'
  | 'affected_by'
  | 'documented_in'
  | 'conflicts_with';

export interface ProjectRelationshipItem {
  id: string;
  relationshipId: string; // XEL-REL-0001
  projectId: string;
  sourceId: string;
  sourceType: string;
  targetId: string;
  targetType: string;
  relationshipType: ProjectRelationshipType;
  notes?: string;
}

export type FoundationDocumentTypeId =
  | 'design_foundation'
  | 'design_intent'
  | 'concept_development'
  | 'design_lock_contract'
  | 'design_workflow'
  | 'design_reference_report'
  | 'design_maturity_report'
  | 'design_decision_record'
  | 'design_validation_plan';

export type DesignMaturityLevel =
  | 'D0'
  | 'D1'
  | 'D2'
  | 'D3'
  | 'D4'
  | 'D5'
  | 'D6'
  | 'D7'
  | 'D8';

export type DesignLockStatus =
  | 'LOCKED'
  | 'CHANGE'
  | 'EXPERIMENTAL'
  | 'UNDEFINED'
  | 'REVIEW'
  | 'REJECTED'
  | 'APPROVED';

export type ReferenceAssetType =
  | 'Sketch'
  | 'Render'
  | 'CAD file'
  | 'Technical drawing'
  | 'Research'
  | 'Material sample'
  | 'Existing product'
  | 'Website'
  | 'Document'
  | 'Prototype';

export type ReferenceAssetRole =
  | 'Authoritative'
  | 'Inspiration'
  | 'Supporting'
  | 'Experimental'
  | 'Obsolete';

export type FoundationWorkflowStatus =
  | 'Not Started'
  | 'Active'
  | 'Review'
  | 'Complete';

export type FoundationSectionKey =
  | '01'
  | '02'
  | '03'
  | '04'
  | '05'
  | '06'
  | '07'
  | '08'
  | '09'
  | '10';

export type FoundationLifecycleStage =
  | 'IDEA'
  | 'DESIGN IDENTITY'
  | 'RESEARCH & REFERENCES'
  | 'SELECT DESIGN WORKFLOW'
  | 'CONCEPT DEVELOPMENT'
  | 'DESIGN STRUCTURE'
  | 'VISUAL PROTOTYPE'
  | 'DESIGN REVIEW'
  | 'LOCK APPROVED ELEMENTS'
  | 'FUNCTIONAL PROTOTYPE'
  | 'FOUNDATION APPROVAL'
  | 'GENERATE SPECIFICATION'
  | 'DEVELOPMENT & TESTING'
  | 'VERIFICATION'
  | 'PRODUCTION';

export interface FoundationWorkflowConfig {
  id: string;
  workflowId: string;
  category: string;
  name: string;
  description: string;
  stages: string[];
  inputs: string;
  actions: string;
  outputs: string;
  dependencies: string;
  completionCriteria: string;
  status: FoundationWorkflowStatus;
  notes: string;
  isCustom?: boolean;
}

export interface FoundationMaturityEntry {
  id: string;
  fromLevel: DesignMaturityLevel;
  toLevel: DesignMaturityLevel;
  approvedBy: string;
  evidence: string;
  timestamp: string;
}

export interface ComponentMaturityEntry {
  id: string;
  componentName: string;
  maturityLevel: DesignMaturityLevel;
  notes?: string;
}

export interface FoundationLockItem {
  id: string;
  element: string;
  status: DesignLockStatus;
  category?: string;
  rationale: string;
  authorizedBy?: string;
  updatedAt: string;
}

export interface FoundationReferenceAsset {
  id: string;
  assetType: ReferenceAssetType;
  title: string;
  referenceCodeOrUrl: string;
  revisionOrVersion: string;
  role: ReferenceAssetRole;
  description: string;
  findingsOrRelevance: string;
  imageUrl?: string;
}

export type FoundationAiAction =
  | 'develop_idea'
  | 'define_purpose'
  | 'identify_missing'
  | 'suggest_workflow'
  | 'explore_alternatives'
  | 'review_structure'
  | 'identify_constraints'
  | 'review_lock'
  | 'suggest_next_step'
  | 'generate_requirements'
  | 'review_foundation';

export interface FoundationSectionsData {
  identity: {
    designName: string;
    ownerProject: string;
    purpose: string;
    userGoal: string;
    targetUsers: string;
    problemStatement: string;
  };
  references: {
    authoritativeBase: string;
    referenceSummary: string;
    designDirection: string;
    assets: FoundationReferenceAsset[];
  };
  structure: {
    mainViewOrForm: string;
    panelsOrSubsystems: string;
    tabsOrModules: string;
    layoutRelationships: string;
    widthOrLength: string;
    height: string;
    minSizeOrDepth: string;
  };
  functionality: {
    mainControlsOrMechanisms: string;
    displayedDataOrOutputs: string;
    primaryActionsOrOperations: string;
  };
  designLock: {
    lockedSummary: string;
    changeScopeSummary: string;
    lockItems: FoundationLockItem[];
  };
  interaction: {
    interactionRules: string;
    keyboardOrControlInputs: string;
  };
  configurations: {
    smallOrCompact: string;
    mediumOrStandard: string;
    largeOrExtended: string;
    fullOrExtreme: string;
  };
  conditions: {
    loadingOrStartup: string;
    readyOrNominal: string;
    emptyOrIdle: string;
    errorOrFailure: string;
  };
  integration: {
    hostMode: 'embedded' | 'native' | 'auto';
    systemIntegrations: string;
    dataOrMaterialSources: string;
    integrationBoundaries: string;
  };
  validation: {
    acceptanceChecks: string;
    knownRisks: string;
    nextDesignStep: string;
    decisionNotes: string;
  };
}

export interface FoundationRecord {
  id: string;
  projectId: string;
  title: string;
  documentType?: FoundationDocumentTypeId;
  documentCode?: string;
  documentId?: string;
  revision?: string;
  designVersion?: string;
  disciplineProfile?: SpecDisciplineId;
  maturityLevel?: DesignMaturityLevel;
  maturityHistory?: FoundationMaturityEntry[];
  componentMaturity?: ComponentMaturityEntry[];
  lifecycleStage?: FoundationLifecycleStage;
  linkedSpecId?: string;
  sections?: FoundationSectionsData;
  sectionWorkflows?: Partial<Record<FoundationSectionKey, FoundationWorkflowConfig>>;
  disciplineFields?: Record<string, string>;
  formatting?: DocumentFormatting;
  // Legacy Phase 1 fields retained for backward compatibility
  designIntent: string;
  developmentDirection: string;
  userContext: string;
  aestheticAndFunctionalPrinciples: string[];
  createdAt?: string;
  updatedAt: string;
}

export interface PrototypeRecord {
  id: string;
  projectId: string;
  prototypeCode: string;
  name: string;
  version: string;
  buildStage: 'Concept Mockup' | 'Engineering Prototype' | 'Pre-Production' | 'Validation Unit';
  status: 'Planned' | 'In Build' | 'Testing' | 'Evaluated' | 'Archived';
  materialsUsed: string;
  observations: string;
  createdAt: string;
  updatedAt: string;
}

export type SpecAiEditAction =
  | 'improve_writing'
  | 'develop_scope'
  | 'develop_notes'
  | 'standardize_spec'
  | 'simplify_requirements'
  | 'expand_detail'
  | 'fix_grammar'
  | 'remove_redundant';

export interface QualityCategoryResult {
  key:
    | 'document_identification'
    | 'scope_definition'
    | 'applicable_documents'
    | 'technical_requirements'
    | 'verification_definition'
    | 'packaging_requirements'
    | 'technical_notes'
    | 'formatting_consistency';
  label: string;
  weightPercent: number;
  score: number;
  maxScore: number;
  component: string;
  checksPassed: string[];
  deductions: Array<{
    reason: string;
    pointsDeducted: number;
    recommendation: string;
  }>;
}

export interface SpecificationQualityReport {
  specId: string;
  specName: string;
  disciplineProfile: SpecDisciplineId;
  totalScore: number;
  maxScore: number;
  proposedBlockCount: number;
  disclaimer: string;
  categories: QualityCategoryResult[];
  evaluatedAt: string;
}

export interface VerificationFinding {
  id: string;
  severity: 'critical' | 'warning' | 'suggestion';
  category:
    | 'identification'
    | 'scope'
    | 'applicable_documents'
    | 'requirements'
    | 'verification'
    | 'packaging'
    | 'notes'
    | 'consistency'
    | 'proposed_values';
  sectionLabel: string;
  title: string;
  description: string;
  recommendation: string;
  proposedFixText?: string;
}

export interface VerificationReviewRecord {
  id: string;
  specId: string;
  specName: string;
  projectId?: string;
  completenessScore: number;
  summary: string;
  disclaimer: string;
  findings: VerificationFinding[];
  aiSummary?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RevisionSnapshot {
  id: string;
  documentKind: 'specification' | 'brief';
  documentId: string;
  label: string;
  snapshotData: SpecificationDocument | DesignBriefDocument;
  createdAt: string;
}

export type StickyNoteThemeId =
  | 'purple'
  | 'yellow'
  | 'green'
  | 'blue'
  | 'pink'
  | 'graphite';

export interface StickyNoteItem {
  id: string;
  theme: StickyNoteThemeId;
  category: string;
  date: string;
  bannerType?: string;
  customImage?: string | null;
  title: string;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface DriveExportSettings {
  autoExportOnSave: boolean;
  defaultFormat: DriveExportFormat;
  organizeByProjectFolder: boolean;
}

export interface PendingDriveExportItem {
  id: string;
  kind: 'specification' | 'brief';
  documentId: string;
  format: DriveExportFormat;
  queuedAt: string;
}

export type AiSpecializationProfileId =
  | 'design_director'
  | 'industrial_designer'
  | 'product_engineer'
  | 'mechanical_engineer'
  | 'materials_analyst'
  | 'architectural_designer'
  | 'electronics_specialist'
  | 'software_designer'
  | 'manufacturing_analyst'
  | 'research_analyst'
  | 'technical_writer'
  | 'verification_analyst'
  | 'project_analyst'
  | 'creative_director';

export interface AiActionDefinition {
  id: string;
  actionId: string; // XEL-ACT-0001
  name: string;
  category: string;
  role: AiSpecializationProfileId;
  objective: string;
  instructions: string;
  outputFormat: 'text' | 'requirement_table' | 'component' | 'material' | 'decision' | 'json' | 'markdown';
  constraints: string;
  isCustom?: boolean;
}

export interface AiActivityRecord {
  id: string;
  executionId: string; // XEL-EXC-0001
  projectId: string;
  actionName: string;
  profileId: AiSpecializationProfileId;
  provider: string;
  model: string;
  timestamp: string;
  outputSummary: string;
  fullOutput: string;
  tokenUsage: { input: number; output: number; total: number };
  estimatedCost: number;
  approvalStatus: 'Pending' | 'Approved' | 'Rejected';
}

// ---------------------------------------------------------------------------
// Phase 5.1 — FOUNDRY Knowledge Workspace Types
// ---------------------------------------------------------------------------

export type KnowledgeWorkspaceMode =
  | 'notebook'
  | 'whiteboard'
  | 'research'
  | 'focus'
  | 'document_viewer'
  | 'components'
  | 'ai_assistant';

export type KnowledgeBlockType =
  | 'text'
  | 'table'
  | 'image'
  | 'drawing'
  | 'cad_ref'
  | 'equation'
  | 'chart'
  | 'material_comparison'
  | 'component_spec'
  | 'requirement'
  | 'design_lock'
  | 'verification_checklist'
  | 'design_decision'
  | 'prototype_record'
  | 'simulation'
  | 'research_reference'
  | 'html_prototype';

export type KnowledgeStudioToolId =
  | 'technical_reports'
  | 'design_briefs'
  | 'mind_maps'
  | 'diagrams'
  | 'charts'
  | 'equations'
  | 'simulations'
  | 'slide_decks'
  | 'material_comparisons'
  | 'specification_generator'
  | 'design_review'
  | 'prototype_planning';

export interface KnowledgeBlock {
  id: string;
  type: KnowledgeBlockType;
  title?: string;
  proposed?: boolean;
  proposedReason?: string;
  createdByAi?: boolean;
  sourceRefId?: string;
  // text & headings
  headingLevel?: 0 | 1 | 2 | 3; // 0 = body paragraph
  text?: string;
  // table & material_comparison
  headers?: string[];
  rows?: string[][];
  caption?: string;
  // image / sketch
  url?: string;
  alt?: string;
  sketchRole?: string;
  // engineering drawing
  drawingNumber?: string;
  scale?: string;
  projection?: 'Third Angle' | 'First Angle' | 'Isometric' | 'Schematic';
  sheetRef?: string;
  // cad_ref
  partNumber?: string;
  cadFormat?: string;
  revision?: string;
  envelopeDims?: string;
  massEstimate?: string;
  // equation
  expression?: string;
  variables?: string;
  computedResult?: string;
  resultUnit?: string;
  // chart / diagram
  chartKind?: 'bar' | 'line' | 'radar' | 'system_diagram' | 'mind_map';
  chartLabels?: string[];
  chartValues?: number[];
  chartUnit?: string;
  diagramMermaid?: string;
  diagramNodes?: Array<{ id: string; label: string; kind?: string }>;
  diagramEdges?: Array<{ from: string; to: string; label?: string }>;
  // component_spec
  componentCode?: string;
  subsystem?: string;
  materialName?: string;
  dimensions?: string;
  componentStatus?: 'Concept' | 'Prototype' | 'Production' | 'Obsolete';
  linkedComponentId?: string;
  // requirement
  reqId?: string;
  statement?: string;
  priority?: 'Mandatory' | 'Recommended' | 'Optional';
  verificationMethod?: 'Inspection' | 'Analysis' | 'Demonstration' | 'Test';
  // design_lock
  lockElement?: string;
  lockStatus?: DesignLockStatus;
  lockRationale?: string;
  authorizedBy?: string;
  // verification_checklist
  checklistItems?: Array<{
    id: string;
    text: string;
    checked: boolean;
    method?: string;
  }>;
  // design_decision
  decisionId?: string;
  problem?: string;
  alternatives?: string[];
  selectedOption?: string;
  reasoning?: string;
  decisionStatus?: 'Draft' | 'Approved' | 'Superseded';
  linkedDecisionId?: string;
  // prototype_record
  prototypeCode?: string;
  prototypeVersion?: string;
  buildStage?: 'Concept Mockup' | 'Engineering Prototype' | 'Pre-Production' | 'Validation Unit';
  prototypeStatus?: 'Planned' | 'In Build' | 'Testing' | 'Evaluated' | 'Archived';
  materialsUsed?: string;
  observations?: string;
  linkedPrototypeId?: string;
  // simulation & html_prototype
  simulationKind?: 'thermal' | 'structural' | 'kinematic' | 'tolerance_stack' | 'custom_html';
  simParams?: Record<string, number>;
  htmlContent?: string;
  // research_reference
  citation?: string;
  excerpt?: string;
  relevance?: string;
  sourceUrl?: string;
  // slide deck metadata (for studio generated slides inside html or text)
  slides?: Array<{ title: string; bullets: string[]; speakerNotes?: string }>;
}

export interface KnowledgeColumn {
  id: string;
  title: string;
  widthWeight: number; // e.g. 1..3
  blocks: KnowledgeBlock[];
}

export interface KnowledgeLinkedRecords {
  foundationIds: string[];
  specificationIds: string[];
  requirementIds: string[];
  componentIds: string[];
  materialIds: string[];
  decisionIds: string[];
  assetIds: string[];
  prototypeIds: string[];
  reviewIds: string[];
}

export interface KnowledgePage {
  id: string;
  pageCode: string; // XEL-KNW-0001
  projectId: string;
  parentPageId: string | null;
  title: string;
  subtitle?: string;
  summary?: string;
  tags: string[];
  status: 'Draft' | 'Active' | 'In Review' | 'Approved';
  columns: KnowledgeColumn[];
  linkedRecords: KnowledgeLinkedRecords;
  sourceIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface KnowledgeChunk {
  chunkIndex: number;
  content: string;
  tokenCount: number;
  metadata: {
    documentName: string;
    projectId?: string;
    pageNumber?: number;
    slideNumber?: number;
    sheetName?: string;
    sectionHeading?: string;
    revision: number;
  };
}

export interface KnowledgeSourceItem {
  id: string;
  sourceCode: string; // XEL-SRC-0001
  projectId: string;
  folderName: string;
  name: string;
  sourceType: 'file' | 'url' | 'note' | 'spec_import' | 'research_clip';
  format: string;
  mimeType: string;
  url?: string;
  fileSize: number;
  summary: string;
  extractedText: string;
  chunks: KnowledgeChunk[];
  tags: string[];
  linkedPageIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface WhiteboardNode {
  id: string;
  type: 'sticky' | 'card' | 'frame' | 'shape' | 'text' | 'html_card' | 'db_entity';
  title: string;
  content: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  zIndex: number;
  locked?: boolean;
  linkedEntityType?:
    | 'knowledge_page'
    | 'foundation'
    | 'specification'
    | 'requirement'
    | 'component'
    | 'material'
    | 'decision'
    | 'prototype'
    | 'source';
  linkedEntityId?: string;
  htmlContent?: string;
}

export interface WhiteboardEdge {
  id: string;
  fromId: string;
  toId: string;
  label?: string;
  style?: 'solid' | 'dashed';
}

export interface KnowledgeWhiteboardState {
  id: string;
  projectId: string;
  pageId: string;
  title: string;
  nodes: WhiteboardNode[];
  edges: WhiteboardEdge[];
  updatedAt: string;
}

