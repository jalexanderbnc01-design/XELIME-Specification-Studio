import {
  DesignLockStatus,
  DesignMaturityLevel,
  DesignProject,
  DesignerProfile,
  FoundationDocumentTypeId,
  FoundationLifecycleStage,
  FoundationLockItem,
  FoundationRecord,
  FoundationSectionKey,
  FoundationSectionsData,
  FoundationWorkflowConfig,
  ReferenceAssetRole,
  ReferenceAssetType,
  SpecBlock,
  SpecDisciplineId,
  SpecificationDocument,
} from '../types/spec';
import {
  DEFAULT_SPEC_FORMATTING,
  createSpecificationDocument,
  generateId,
} from './defaultSpecData';

export const FOUNDATION_DOCUMENT_TYPES: Array<{
  id: FoundationDocumentTypeId;
  code: string;
  label: string;
  description: string;
}> = [
  {
    id: 'design_foundation',
    code: 'XEL-DFD',
    label: 'Design Foundation Document',
    description: 'Master 10-section foundation controlling identity, structure, locks, workflows, and validation.',
  },
  {
    id: 'design_intent',
    code: 'XEL-DID',
    label: 'Design Intent Document',
    description: 'Problem framing, user goals, design direction, and primary value proposition.',
  },
  {
    id: 'concept_development',
    code: 'XEL-CDD',
    label: 'Concept Development Document',
    description: 'Exploratory concepts, precedent references, trade-offs, and structural alternatives.',
  },
  {
    id: 'design_lock_contract',
    code: 'XEL-DLC',
    label: 'Design Lock Contract',
    description: 'Strict boundary contract defining LOCKED, CHANGE, EXPERIMENTAL, and APPROVED elements.',
  },
  {
    id: 'design_workflow',
    code: 'XEL-DWF',
    label: 'Design Workflow Document',
    description: 'Development methodology, ordered stages, inputs, outputs, and completion criteria.',
  },
  {
    id: 'design_reference_report',
    code: 'XEL-DRR',
    label: 'Design Reference Report',
    description: 'Authoritative base, sketches, CAD files, material samples, and research precedents.',
  },
  {
    id: 'design_maturity_report',
    code: 'XEL-DMR',
    label: 'Design Maturity Report',
    description: 'D0–D8 readiness evidence log across project and component levels.',
  },
  {
    id: 'design_decision_record',
    code: 'XEL-DDR',
    label: 'Design Decision Record',
    description: 'Architectural and material trade-off decisions with rationale and constraints.',
  },
  {
    id: 'design_validation_plan',
    code: 'XEL-DVP',
    label: 'Design Validation Plan',
    description: 'Acceptance criteria, risk register, environmental states, and verification path.',
  },
];

export const DESIGN_MATURITY_SCALE: Array<{
  level: DesignMaturityLevel;
  label: string;
  requiredOutcome: string;
  softwareLegacyLabel: string;
}> = [
  {
    level: 'D0',
    label: 'Idea',
    requiredOutcome: 'Initial design concept',
    softwareLegacyLabel: 'D0 — Idea',
  },
  {
    level: 'D1',
    label: 'Concept',
    requiredOutcome: 'Sketches and design direction',
    softwareLegacyLabel: 'D1 — Wireframe',
  },
  {
    level: 'D2',
    label: 'Visual Prototype',
    requiredOutcome: 'Visual representation or 3D model',
    softwareLegacyLabel: 'D2 — Visual Prototype',
  },
  {
    level: 'D3',
    label: 'Functional Prototype',
    requiredOutcome: 'Demonstration of core functionality',
    softwareLegacyLabel: 'D3 — Interactive Prototype',
  },
  {
    level: 'D4',
    label: 'Approved Design',
    requiredOutcome: 'Approved design baseline',
    softwareLegacyLabel: 'D4 — Approved Design',
  },
  {
    level: 'D5',
    label: 'System Integration',
    requiredOutcome: 'Components and systems integrated',
    softwareLegacyLabel: 'D5 — Slate Integrated',
  },
  {
    level: 'D6',
    label: 'Real-World Testing',
    requiredOutcome: 'Prototype tested under intended conditions',
    softwareLegacyLabel: 'D6 — Real Data',
  },
  {
    level: 'D7',
    label: 'Verified Design',
    requiredOutcome: 'Requirements supported by verification evidence',
    softwareLegacyLabel: 'D7 — Verified',
  },
  {
    level: 'D8',
    label: 'Production Ready',
    requiredOutcome: 'Approved production documentation',
    softwareLegacyLabel: 'D8 — Production',
  },
];

export const FOUNDATION_LIFECYCLE_STAGES: FoundationLifecycleStage[] = [
  'IDEA',
  'DESIGN IDENTITY',
  'RESEARCH & REFERENCES',
  'SELECT DESIGN WORKFLOW',
  'CONCEPT DEVELOPMENT',
  'DESIGN STRUCTURE',
  'VISUAL PROTOTYPE',
  'DESIGN REVIEW',
  'LOCK APPROVED ELEMENTS',
  'FUNCTIONAL PROTOTYPE',
  'FOUNDATION APPROVAL',
  'GENERATE SPECIFICATION',
  'DEVELOPMENT & TESTING',
  'VERIFICATION',
  'PRODUCTION',
];

export interface WorkflowPreset {
  id: string;
  category: string;
  name: string;
  description: string;
  stages: string[];
  defaultInputs: string;
  defaultActions: string;
  defaultOutputs: string;
  defaultCompletionCriteria: string;
}

export const FOUNDATION_WORKFLOW_LIBRARY: WorkflowPreset[] = [
  // General Design (2.5)
  {
    id: 'design_thinking',
    category: 'General Design',
    name: 'Design Thinking',
    description: 'Empathize → Define → Ideate → Prototype → Test centered on user needs.',
    stages: ['Empathize', 'Define', 'Ideate', 'Prototype', 'Test'],
    defaultInputs: 'User research, field observations, problem context',
    defaultActions: 'Synthesize insights, generate concepts, test quick prototypes',
    defaultOutputs: 'Validated problem framing and user-tested concept',
    defaultCompletionCriteria: 'User goal validated against primary acceptance checks',
  },
  {
    id: 'double_diamond',
    category: 'General Design',
    name: 'Double Diamond',
    description: 'Discover → Define → Develop → Deliver through divergent and convergent phases.',
    stages: ['Discover', 'Define', 'Develop', 'Deliver'],
    defaultInputs: 'Market precedents, user interviews, baseline constraints',
    defaultActions: 'Explore broad opportunity space, converge on definition, iterate solutions',
    defaultOutputs: 'Converged design brief and delivery-ready architecture',
    defaultCompletionCriteria: 'All four diamond gates reviewed and signed off',
  },
  {
    id: 'iterative_design',
    category: 'General Design',
    name: 'Iterative Design',
    description: 'Design → Build → Evaluate → Refine across rapid incremental loops.',
    stages: ['Design', 'Build', 'Evaluate', 'Refine'],
    defaultInputs: 'Current baseline, critique notes, evaluation metrics',
    defaultActions: 'Modify targeted geometry/behavior, build test artifact, measure delta',
    defaultOutputs: 'Refined iteration with documented improvements',
    defaultCompletionCriteria: 'Iteration resolves open review items without breaking locks',
  },
  // Product Design (2.5)
  {
    id: 'concept_development',
    category: 'Product Design',
    name: 'Concept Development',
    description: 'Research → Sketch → Evaluate → Select for physical and hybrid products.',
    stages: ['Research', 'Sketch', 'Evaluate', 'Select'],
    defaultInputs: 'Design brief, competitive benchmarks, user constraints',
    defaultActions: 'Generate orthogonal concept sketches, score against weighted criteria',
    defaultOutputs: 'Selected concept direction with trade-off rationale',
    defaultCompletionCriteria: 'Primary concept selected and recorded in Design Lock',
  },
  {
    id: 'prototype_first',
    category: 'Product Design',
    name: 'Prototype-First',
    description: 'Concept → Prototype → Test → Refine (proves core mechanism/idea early).',
    stages: ['Concept', 'Prototype', 'Test', 'Refine'],
    defaultInputs: 'Core hypothesis, rough materials or sandbox build',
    defaultActions: 'Build fast physical/interactive proof-of-concept before full detailing',
    defaultOutputs: 'Working prototype with test observations',
    defaultCompletionCriteria: 'Core mechanism or UX loop proven feasible',
  },
  // Engineering (2.5)
  {
    id: 'systems_engineering',
    category: 'Engineering',
    name: 'Systems Engineering',
    description: 'Requirements → Architecture → Integration → Verification with full traceability.',
    stages: ['Requirements', 'Architecture', 'Integration', 'Verification'],
    defaultInputs: 'Operational concept, boundary conditions, interface specs',
    defaultActions: 'Decompose subsystems, define interfaces, verify end-to-end performance',
    defaultOutputs: 'Subsystem architecture and verification matrix',
    defaultCompletionCriteria: 'Interfaces compatible and verification methods assigned',
  },
  {
    id: 'v_model',
    category: 'Engineering',
    name: 'V-Model',
    description: 'Definition → Development → Integration → Validation with paired test levels.',
    stages: ['Definition', 'Development', 'Integration', 'Validation'],
    defaultInputs: 'System requirements and regulatory standards',
    defaultActions: 'Pair each design decomposition tier with an explicit verification test',
    defaultOutputs: 'Traceable design baseline and qualification test plan',
    defaultCompletionCriteria: 'Every functional block has paired acceptance criteria',
  },
  {
    id: 'stage_gate',
    category: 'Engineering',
    name: 'Stage-Gate',
    description: 'Development stages with formal milestone approval gates before advancing.',
    stages: ['Scoping', 'Business & Tech Case', 'Development', 'Testing & Validation', 'Launch Gate'],
    defaultInputs: 'Phase deliverables, cost/schedule constraints, risk log',
    defaultActions: 'Complete stage checklist and conduct formal gate review',
    defaultOutputs: 'Gate sign-off record and maturity advancement',
    defaultCompletionCriteria: 'Gate deliverables approved by lead designer/stakeholder',
  },
  // Manufacturing (2.5)
  {
    id: 'dfm',
    category: 'Manufacturing',
    name: 'Design for Manufacturing',
    description: 'Design → Process Selection → Fabrication Review for repeatable production.',
    stages: ['Design', 'Process Selection', 'Fabrication Review'],
    defaultInputs: 'Part geometry, tolerances, material grades, volume targets',
    defaultActions: 'Audit draft angles, wall thickness, tooling access, and process limits',
    defaultOutputs: 'DFM checklist, tolerance adjustments, supplier review notes',
    defaultCompletionCriteria: 'Zero unresolved fabrication blockers for target process',
  },
  {
    id: 'dfa',
    category: 'Manufacturing',
    name: 'Design for Assembly',
    description: 'Component Review → Assembly Optimization minimizing part count and error.',
    stages: ['Component Review', 'Assembly Optimization', 'Line Verification'],
    defaultInputs: 'BOM, fastener schedule, exploded assembly view',
    defaultActions: 'Consolidate parts, add poka-yoke alignment features, standardize fasteners',
    defaultOutputs: 'Optimized assembly sequence and fixture requirements',
    defaultCompletionCriteria: 'Assembly time and error modes meet production target',
  },
  // Architecture (2.5)
  {
    id: 'architectural_design',
    category: 'Architecture',
    name: 'Architectural Design',
    description: 'Programming → Schematic → Development → Documentation.',
    stages: ['Programming', 'Schematic', 'Development', 'Documentation'],
    defaultInputs: 'Site/spatial constraints, occupancy program, code references',
    defaultActions: 'Develop spatial zoning, circulation, structural grid, and envelope details',
    defaultOutputs: 'Schematic diagrams, section schedules, and detail drawings',
    defaultCompletionCriteria: 'Spatial program and code envelope verified',
  },
  // Software (2.5 + preserved original HTML methodologies)
  {
    id: 'agile',
    category: 'Software',
    name: 'Agile',
    description: 'Backlog → Development → Review → Iteration in short feedback cycles.',
    stages: ['Backlog', 'Development', 'Review', 'Iteration'],
    defaultInputs: 'Prioritized user stories and design lock scope',
    defaultActions: 'Implement vertical increments, review against design contract',
    defaultOutputs: 'Working increment and updated backlog',
    defaultCompletionCriteria: 'Acceptance checks pass in review',
  },
  {
    id: 'waterfall',
    category: 'Software',
    name: 'Waterfall',
    description: 'Requirements → Design → Implementation → Testing completed in sequence.',
    stages: ['Requirements', 'Design', 'Implementation', 'Testing', 'Deployment'],
    defaultInputs: 'Locked requirements and signed-off design document',
    defaultActions: 'Execute sequential build and full verification gate',
    defaultOutputs: 'Verified release artifact',
    defaultCompletionCriteria: 'All sequential phase gates verified',
  },
  {
    id: 'vertical_slice',
    category: 'Software',
    name: 'Vertical Slice',
    description: 'Build and validate one complete functional section end-to-end.',
    stages: ['Scope Slice', 'UI + Logic + Data', 'Integrate', 'Validate'],
    defaultInputs: 'Target user journey and data contract',
    defaultActions: 'Connect UI, state, persistence, and export for one full workflow',
    defaultOutputs: 'Production-grade vertical slice proving full pipeline',
    defaultCompletionCriteria: 'End-to-end flow passes runtime and visual checks',
  },
  {
    id: 'scrum',
    category: 'Software',
    name: 'Scrum',
    description: 'Fixed sprints with backlog, sprint planning, review, and incremental delivery.',
    stages: ['Sprint Planning', 'Sprint Build', 'Sprint Review', 'Retrospective'],
    defaultInputs: 'Sprint backlog and definition of done',
    defaultActions: 'Deliver sprint goal within fixed timebox',
    defaultOutputs: 'Shippable increment',
    defaultCompletionCriteria: 'Sprint goal met and reviewed',
  },
  {
    id: 'kanban',
    category: 'Software',
    name: 'Kanban',
    description: 'Continuous pull board with WIP limits and cycle-time flow metrics.',
    stages: ['Backlog', 'In Progress (WIP)', 'Review', 'Done'],
    defaultInputs: 'Prioritized queue',
    defaultActions: 'Pull next highest-value task within WIP limit',
    defaultOutputs: 'Continuous steady delivery',
    defaultCompletionCriteria: 'Queue item passes review column criteria',
  },
  {
    id: 'xp',
    category: 'Software',
    name: 'Extreme Programming (XP)',
    description: 'Pairing, TDD, continuous integration, small releases, and short feedback loops.',
    stages: ['Test First', 'Implement', 'Refactor', 'Integrate'],
    defaultInputs: 'Testable acceptance criteria',
    defaultActions: 'Write failing test, implement minimal fix, refactor cleanly',
    defaultOutputs: 'Tested, clean code module',
    defaultCompletionCriteria: 'All unit and integration assertions pass',
  },
  {
    id: 'iterative_spiral',
    category: 'Software',
    name: 'Iterative / Spiral',
    description: 'Build → test → identify problems → refine → repeat, tackling highest risk first.',
    stages: ['Risk Analysis', 'Build', 'Evaluate', 'Refine'],
    defaultInputs: 'Known technical unknowns and risk list',
    defaultActions: 'Attack riskiest integration or layout constraint early',
    defaultOutputs: 'Mitigated risk log and hardened prototype',
    defaultCompletionCriteria: 'Top risks retired with evidence',
  },
  // Preserved Original HTML Git Branching & CI/CD
  {
    id: 'feature_branching',
    category: 'Git Branching',
    name: 'Feature Branching',
    description: 'main stays deployable; create feature/* from main → work → PR → review → merge → delete.',
    stages: ['Branch from main', 'Implement', 'Pull Request', 'Review & Merge'],
    defaultInputs: 'Clean main branch and scoped change lock',
    defaultActions: 'Isolate changes on feature/* branch until reviewed',
    defaultOutputs: 'Merged feature with clean history',
    defaultCompletionCriteria: 'PR approved and checks green',
  },
  {
    id: 'git_flow',
    category: 'Git Branching',
    name: 'Git Flow',
    description: 'main for releases, develop for integration, with feature/*, release/*, and hotfix/* rules.',
    stages: ['feature/*', 'develop', 'release/*', 'main'],
    defaultInputs: 'Release milestone scope',
    defaultActions: 'Integrate features into develop and cut release branches',
    defaultOutputs: 'Tagged release build',
    defaultCompletionCriteria: 'Release branch verified and merged to main',
  },
  {
    id: 'github_flow',
    category: 'Git Branching',
    name: 'GitHub Flow',
    description: 'One long-lived main branch; short branch → PR early → review → merge → deploy.',
    stages: ['Short Branch', 'Early PR', 'Review', 'Merge & Deploy'],
    defaultInputs: 'Scoped issue or design lock patch',
    defaultActions: 'Open early draft PR for continuous visibility',
    defaultOutputs: 'Deployed main commit',
    defaultCompletionCriteria: 'Review approved and build passes',
  },
  {
    id: 'trunk_based',
    category: 'Git Branching',
    name: 'Trunk-Based Development',
    description: 'One trunk/main with direct or very short-lived branches; feature flags hide unfinished work.',
    stages: ['Small Commit / Flag', 'CI Check', 'Merge to Trunk'],
    defaultInputs: 'Feature flag strategy and automated checks',
    defaultActions: 'Integrate small safe increments continuously',
    defaultOutputs: 'Always-releasable trunk',
    defaultCompletionCriteria: 'CI passes with zero regressions',
  },
  {
    id: 'continuous_integration',
    category: 'CI / CD',
    name: 'Continuous Integration',
    description: 'Commit → automated build → automated tests → pass/fail feedback, with frequent merges.',
    stages: ['Commit', 'Build', 'Test', 'Feedback'],
    defaultInputs: 'Code changes and test suite',
    defaultActions: 'Run automated typecheck, lint, and build on every commit',
    defaultOutputs: 'Verified build status',
    defaultCompletionCriteria: 'Zero build or lint errors',
  },
  {
    id: 'continuous_delivery',
    category: 'CI / CD',
    name: 'Continuous Delivery',
    description: 'CI passes → deploy to staging → manual approval gate → production.',
    stages: ['CI Pass', 'Staging Deploy', 'Approval Gate', 'Production'],
    defaultInputs: 'Green CI build',
    defaultActions: 'Verify on staging environment prior to release approval',
    defaultOutputs: 'Production-ready release candidate',
    defaultCompletionCriteria: 'Staging check signed off',
  },
  {
    id: 'continuous_deployment',
    category: 'CI / CD',
    name: 'Continuous Deployment',
    description: 'CI passes → automatically deploy straight to production without a manual release gate.',
    stages: ['CI Pass', 'Canary / Health Check', 'Production Rollout'],
    defaultInputs: 'Comprehensive automated test coverage',
    defaultActions: 'Auto-promote verified builds with rollback telemetry',
    defaultOutputs: 'Live production update',
    defaultCompletionCriteria: 'Automated smoke checks pass post-deploy',
  },
  // Research (2.5)
  {
    id: 'experimental_design',
    category: 'Research',
    name: 'Experimental Design',
    description: 'Hypothesis → Experiment → Analysis → Conclusion for R&D exploration.',
    stages: ['Hypothesis', 'Experiment', 'Analysis', 'Conclusion'],
    defaultInputs: 'Research question, controlled variables, instrumentation',
    defaultActions: 'Run controlled trials, log raw measurements, analyze variance',
    defaultOutputs: 'Empirical findings and go/no-go conclusion',
    defaultCompletionCriteria: 'Hypothesis confirmed or falsified with recorded data',
  },
  // Custom (2.5)
  {
    id: 'custom_workflow',
    category: 'Custom',
    name: 'User-Defined Workflow',
    description: 'Custom stages, inputs, actions, outputs, and completion criteria.',
    stages: ['Stage 1', 'Stage 2', 'Stage 3'],
    defaultInputs: '',
    defaultActions: '',
    defaultOutputs: '',
    defaultCompletionCriteria: '',
  },
];

export const DESIGN_LOCK_STATUS_META: Record<
  DesignLockStatus,
  { label: string; meaning: string; badgeClass: string }
> = {
  LOCKED: {
    label: 'LOCKED',
    meaning: 'Approved element; changes require formal authorization',
    badgeClass: 'bg-slate-900 text-white border-slate-900',
  },
  APPROVED: {
    label: 'APPROVED',
    meaning: 'Element has passed the current design review',
    badgeClass: 'bg-emerald-50 text-emerald-900 border-emerald-300',
  },
  CHANGE: {
    label: 'CHANGE',
    meaning: 'Element included in the current modification scope',
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-300',
  },
  EXPERIMENTAL: {
    label: 'EXPERIMENTAL',
    meaning: 'Element actively being investigated or prototyped',
    badgeClass: 'bg-indigo-50 text-indigo-900 border-indigo-300',
  },
  REVIEW: {
    label: 'REVIEW',
    meaning: 'Element requires formal evaluation before locking',
    badgeClass: 'bg-sky-50 text-sky-900 border-sky-300',
  },
  UNDEFINED: {
    label: 'UNDEFINED',
    meaning: 'Design decision has not yet been made',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-300',
  },
  REJECTED: {
    label: 'REJECTED',
    meaning: 'Element is no longer part of the approved design',
    badgeClass: 'bg-rose-50 text-rose-900 border-rose-300',
  },
};

export const REFERENCE_ASSET_TYPES: ReferenceAssetType[] = [
  'Sketch',
  'Render',
  'CAD file',
  'Technical drawing',
  'Research',
  'Material sample',
  'Existing product',
  'Website',
  'Document',
  'Prototype',
];

export const REFERENCE_ASSET_ROLES: ReferenceAssetRole[] = [
  'Authoritative',
  'Inspiration',
  'Supporting',
  'Experimental',
  'Obsolete',
];

export interface DisciplineFieldDefinition {
  key: string;
  label: string;
  placeholder: string;
  multiline?: boolean;
}

export interface DisciplineFoundationAdaptation {
  section03Title: string;
  section03Hint: string;
  section03Labels: {
    mainViewOrForm: string;
    mainViewPlaceholder: string;
    panelsOrSubsystems: string;
    panelsPlaceholder: string;
    tabsOrModules: string;
    tabsPlaceholder: string;
    layoutRelationships: string;
    layoutPlaceholder: string;
    widthOrLength: string;
    height: string;
    minSizeOrDepth: string;
  };
  section04Title: string;
  section04Labels: {
    mainControlsOrMechanisms: string;
    controlsPlaceholder: string;
    displayedDataOrOutputs: string;
    dataPlaceholder: string;
    primaryActionsOrOperations: string;
    actionsPlaceholder: string;
  };
  section06Labels: {
    interactionRules: string;
    interactionPlaceholder: string;
    keyboardOrControlInputs: string;
    keyboardPlaceholder: string;
  };
  section07Title: string;
  section07Labels: [string, string, string, string];
  section08Title: string;
  section08Labels: [string, string, string, string];
  section09Title: string;
  showSoftwareHostMode: boolean;
  section09Labels: {
    systemIntegrations: string;
    dataOrMaterialSources: string;
    integrationBoundaries: string;
  };
  specializedFields: DisciplineFieldDefinition[];
}

const PHYSICAL_COMMON_ADAPTATION: DisciplineFoundationAdaptation = {
  section03Title: '03 · Design Structure & Architecture',
  section03Hint: 'Define geometry, subsystems, spatial envelope, and relationships',
  section03Labels: {
    mainViewOrForm: 'Primary Form & Envelope Architecture',
    mainViewPlaceholder: 'Describe overall silhouette, primary structural shell, and core volumes...',
    panelsOrSubsystems: 'Subsystems / Assemblies',
    panelsPlaceholder: 'Outer shell assembly\nInternal load frame\nClosure & hardware...',
    tabsOrModules: 'Zones / Functional Modules',
    tabsPlaceholder: 'Primary compartment\nQuick-access pocket\nHarness interface...',
    layoutRelationships: 'Spatial & Mechanical Relationships',
    layoutPlaceholder: 'Frame sheet → suspended 25 mm above base\nShoulder straps → anchored to reinforced top yoke...',
    widthOrLength: 'Primary Width / Length',
    height: 'Height / Profile',
    minSizeOrDepth: 'Depth / Clearance',
  },
  section04Title: '04 · Functionality & Mechanisms',
  section04Labels: {
    mainControlsOrMechanisms: 'Controls, Mechanisms & Actuators',
    controlsPlaceholder: 'Buckles, cam adjusters, zippers, latches, tactile controls...',
    displayedDataOrOutputs: 'Functional Outputs & Load Paths',
    dataPlaceholder: '24L usable cargo volume, 15 kg dynamic strap load transfer...',
    primaryActionsOrOperations: 'Primary Operations & Use Sequences',
    actionsPlaceholder: 'Open main clamshell\nAdjust sternum strap\nDeploy rain cover...',
  },
  section06Labels: {
    interactionRules: 'Human, Tactile & Mechanical Interactions',
    interactionPlaceholder: 'Single-handed buckle release → opens under 15 kg tension\nPull tab → opens weather-sealed main zip smoothly',
    keyboardOrControlInputs: 'Adjustment & Feedback Cues',
    keyboardPlaceholder: 'Audible click on magnetic latch engagement\nTactile webbing end-stop...',
  },
  section07Title: '07 · Dimensions, Configurations & Sizes',
  section07Labels: [
    'Compact / Small Configuration',
    'Standard / Medium Configuration',
    'Expanded / Large Configuration',
    'Maximum Capacity / Extreme Envelope',
  ],
  section08Title: '08 · Operational & Environmental Conditions',
  section08Labels: [
    'Initial Setup / Transit Handling',
    'Nominal Operating Conditions',
    'Unloaded / Storage State',
    'Extreme Weather / Overload / Failure Mode',
  ],
  section09Title: '09 · Assembly & System Integration',
  showSoftwareHostMode: false,
  section09Labels: {
    systemIntegrations: 'Component, Accessory & Ecosystem Compatibility',
    dataOrMaterialSources: 'Material Supply, BOM & Fabrication Sources',
    integrationBoundaries: 'Interface Tolerances & Assembly Boundaries',
  },
  specializedFields: [
    { key: 'formLanguage', label: 'Form & Silhouette Language', placeholder: 'Faceted technical carry profile, low-snag radii...' },
    { key: 'ergonomics', label: 'Ergonomics & Human Factors', placeholder: 'Contoured dual-density EVA shoulder harness...' },
    { key: 'mechanisms', label: 'Key Mechanisms & Hardware', placeholder: 'YKK #8 AquaGuard zippers, anodized G-hook...' },
    { key: 'cmfFinishes', label: 'CMF & Surface Finishes', placeholder: '420D Matte Charcoal Nylon Ripstop, bead-blasted aluminum...' },
  ],
};

export const DISCIPLINE_FOUNDATION_ADAPTATIONS: Record<
  SpecDisciplineId,
  DisciplineFoundationAdaptation
> = {
  industrial_design: PHYSICAL_COMMON_ADAPTATION,
  product_design: {
    ...PHYSICAL_COMMON_ADAPTATION,
    specializedFields: [
      { key: 'formAndErgonomics', label: 'Form & Ergonomic Fit', placeholder: 'Hand grip profile, reach envelope, visual hierarchy...' },
      { key: 'materialsAndCmf', label: 'CMF & Enclosure Materials', placeholder: 'Recycled PC-ABS matte texture, anodized trim...' },
      { key: 'serviceability', label: 'Serviceability & Lifecycle', placeholder: 'Tool-accessible fasteners, replaceable wear pads...' },
      { key: 'regulatoryPath', label: 'Safety & Compliance Targets', placeholder: 'RoHS, REACH, ASTM drop targets...' },
    ],
  },
  footwear: {
    ...PHYSICAL_COMMON_ADAPTATION,
    section03Title: '03 · Footwear Architecture & Last',
    section03Labels: {
      ...PHYSICAL_COMMON_ADAPTATION.section03Labels,
      mainViewOrForm: 'Last Geometry & Silhouette Profile',
      panelsOrSubsystems: 'Upper, Midsole & Outsole Subsystems',
      tabsOrModules: 'Collar, Tongue, Heel Counter & Toe Box',
      widthOrLength: 'Sample Size Length (mm)',
      height: 'Heel / Forefoot Stack Height',
      minSizeOrDepth: 'Drop / Last Width',
    },
    section07Title: '07 · Size Grading & Fit Configurations',
    section07Labels: [
      'Narrow / Small Grade (e.g. US 6–7)',
      'Sample Base Size (e.g. US 9 / EU 42.5)',
      'Large Grade (e.g. US 11–13)',
      'Wide / High-Volume Fit Option',
    ],
    specializedFields: [
      { key: 'outsole', label: 'Outsole Compound & Lug Geometry', placeholder: 'High-abrasion rubber, 4.5 mm directional lugs, SATRA slip target...' },
      { key: 'midsole', label: 'Midsole Cushioning & Durometer', placeholder: 'Dual-density EVA / PEBA, 48C heel / 52C forefoot...' },
      { key: 'upper', label: 'Upper Materials & Reinforcement', placeholder: 'Engineered mono-mesh, TPU no-sew mudguard, ripstop tongue...' },
      { key: 'fitAndLast', label: 'Fit, Last Reference & Sizing', placeholder: 'Anatomical forefoot splay, locked heel pocket, US 6–14...' },
      { key: 'construction', label: 'Bonding & Lasting Construction', placeholder: 'Strobel lasted, water-based PU cement, >= 3.5 N/mm peel...' },
    ],
  },
  apparel: {
    ...PHYSICAL_COMMON_ADAPTATION,
    section03Title: '03 · Garment Pattern & Construction',
    section03Labels: {
      ...PHYSICAL_COMMON_ADAPTATION.section03Labels,
      mainViewOrForm: 'Garment Silhouette & Fit Block',
      panelsOrSubsystems: 'Shell, Lining, Insulation & Gussets',
      tabsOrModules: 'Pocket Layout, Hood & Venting Zones',
      widthOrLength: 'Chest / Hip POM',
      height: 'Center Back Length',
      minSizeOrDepth: 'Sleeve / Inseam',
    },
    section07Title: '07 · Size Grading & Layering States',
    section07Labels: ['XS / S Grade', 'M Base Sample Grade', 'L / XL Grade', '2XL / Over-Layering Fit'],
    specializedFields: [
      { key: 'fabrics', label: 'Fabrics & GSM Weight', placeholder: '145 GSM 3-layer recycled nylon membrane, 20K/20K...' },
      { key: 'patterns', label: 'Pattern Architecture & Articulation', placeholder: 'Raglan sleeve, articulated elbow darts, underarm gusset...' },
      { key: 'stitching', label: 'Stitching, Seam Sealing & SPI', placeholder: '12 SPI flatlock / single-needle lockstitch + 13 mm seam tape...' },
      { key: 'sizing', label: 'Size Range & POM Grading Rules', placeholder: 'XS–XXL, +2.5 cm chest half-measure per grade...' },
    ],
  },
  furniture: {
    ...PHYSICAL_COMMON_ADAPTATION,
    section03Title: '03 · Joinery & Structural Architecture',
    specializedFields: [
      { key: 'joinery', label: 'Joinery & Hardware System', placeholder: 'Mortise-and-tenon primary frame with concealed steel knock-down brackets...' },
      { key: 'structure', label: 'Structural Load & Stability', placeholder: '136 kg rated static seat load, anti-tip geometry per BIFMA X5.1...' },
      { key: 'dimensions', label: 'Key Ergonomic Dimensions', placeholder: 'Seat height 450 mm, seat depth 430 mm, backrest rake 104°...' },
      { key: 'materials', label: 'Timber, Metal & Upholstery Materials', placeholder: 'FSC White Oak clear matte lacquer, powder-coated steel, 100k double-rub wool...' },
    ],
  },
  architecture: {
    ...PHYSICAL_COMMON_ADAPTATION,
    section03Title: '03 · Spatial Organization & Building Envelope',
    section03Labels: {
      ...PHYSICAL_COMMON_ADAPTATION.section03Labels,
      mainViewOrForm: 'Spatial Massing & Program Diagram',
      panelsOrSubsystems: 'Structural Grid, Facade & Core',
      tabsOrModules: 'Primary Zones & Circulation',
      widthOrLength: 'Floor Plate Span / Bay',
      height: 'Floor-to-Floor / Clear Height',
      minSizeOrDepth: 'Minimum Corridor / Egress Width',
    },
    specializedFields: [
      { key: 'spatialOrganization', label: 'Spatial Organization & Zoning', placeholder: 'Public lobby core, daylighted studio bays, acoustic service spine...' },
      { key: 'circulation', label: 'Circulation & Egress Strategy', placeholder: 'ADA compliant 1:12 ramps, dual egress cores < 45 m travel...' },
      { key: 'buildingSystems', label: 'Structural, MEP & Envelope Systems', placeholder: 'Mass timber glulam grid, triple-glazed curtain wall, DOAS HVAC...' },
    ],
  },
  mechanical_engineering: {
    ...PHYSICAL_COMMON_ADAPTATION,
    section03Title: '03 · Mechanical Architecture & Assemblies',
    specializedFields: [
      { key: 'loads', label: 'Operating & Ultimate Loads', placeholder: '4,500 N axial working load, 2.5x safety factor against yield...' },
      { key: 'movement', label: 'Kinematics & Degrees of Freedom', placeholder: '120° rotational travel on sealed dual-row angular contact bearings...' },
      { key: 'tolerances', label: 'GD&T & Critical Fit Tolerances', placeholder: 'ASME Y14.5 datum A-B-C, bore H7 / shaft g6 clearance fit...' },
      { key: 'assemblies', label: 'Sub-Assemblies & Fastener Strategy', placeholder: '7075-T6 CNC housing, A4-80 stainless socket head cap screws...' },
    ],
  },
  electronics: {
    ...PHYSICAL_COMMON_ADAPTATION,
    section03Title: '03 · Electronic & PCB Architecture',
    specializedFields: [
      { key: 'power', label: 'Power Architecture & Consumption', placeholder: 'USB-C PD 5–20V input, 3.3V buck regulator, < 18 mW sleep draw...' },
      { key: 'sensors', label: 'Sensors, Actuators & Transducers', placeholder: '6-axis IMU, NTC thermistor array, hall-effect lid latch sensor...' },
      { key: 'circuits', label: 'PCB Stackup, MCU & Protection', placeholder: '4-layer FR4 TG170, STM32U5 MCU, TVS ESD protection per IEC 61000-4-2...' },
      { key: 'connectivity', label: 'Interfaces & Wireless Connectivity', placeholder: 'BLE 5.3, SPI flash, UART debug header, shielded coaxial antenna...' },
    ],
  },
  software_design: {
    section03Title: '03 · Layout Foundation',
    section03Hint: 'Describe relationships, not only pixels',
    section03Labels: {
      mainViewOrForm: 'Main View',
      mainViewPlaceholder: 'What is the primary workspace or hero area?',
      panelsOrSubsystems: 'Panels / Regions',
      panelsPlaceholder: 'Left rail\nCenter workspace\nRight inspector...',
      tabsOrModules: 'Tabs',
      tabsPlaceholder: 'Overview\nWorkflow\nSettings...',
      layoutRelationships: 'Layout Relationships',
      layoutPlaceholder: 'Toolbar → top\nNavigation → left\nInspector → right\nGraph → beside telemetry',
      widthOrLength: 'Default Width',
      height: 'Default Height',
      minSizeOrDepth: 'Minimum Size',
    },
    section04Title: '04 · Controls, Data + Actions',
    section04Labels: {
      mainControlsOrMechanisms: 'Main Controls',
      controlsPlaceholder: 'Buttons, filters, search, sliders, menus...',
      displayedDataOrOutputs: 'Displayed Data',
      dataPlaceholder: 'Files, tasks, AI output, metrics, state...',
      primaryActionsOrOperations: 'Primary Actions',
      actionsPlaceholder: 'Create\nOpen\nRun\nSave\nPublish...',
    },
    section06Labels: {
      interactionRules: 'Interaction Rules (Input → Result)',
      interactionPlaceholder: 'Click window → bring to front\nDrag title bar → move window\nDouble-click node → open inspector\nEscape → close temporary overlay',
      keyboardOrControlInputs: 'Keyboard / Context Actions',
      keyboardPlaceholder: 'Ctrl+K → search\nRight-click → contextual menu...',
    },
    section07Title: '07 · Responsive / Size States',
    section07Labels: ['Small', 'Medium', 'Large', 'Full Screen'],
    section08Title: '08 · Data / Runtime States',
    section08Labels: ['Loading', 'Ready', 'Empty', 'Error / Offline'],
    section09Title: '09 · Hosting + Integration',
    showSoftwareHostMode: true,
    section09Labels: {
      systemIntegrations: 'System / Host Integrations',
      dataOrMaterialSources: 'Real Data / Capability Sources',
      integrationBoundaries: 'Integration Rules / Boundaries',
    },
    specializedFields: [
      { key: 'uiLayout', label: 'UI Layout & Design System Tokens', placeholder: '12-column responsive workspace, 8px spacing scale, high-contrast neutral tokens...' },
      { key: 'interactions', label: 'Core Interaction Patterns', placeholder: 'Inline editing, command palette, non-blocking optimistic saves...' },
      { key: 'runtimeStates', label: 'Runtime & Offline State Strategy', placeholder: 'Local cache hydration + real-time Firestore sync + conflict banner...' },
      { key: 'apis', label: 'APIs, Schemas & Contracts', placeholder: 'REST /api/* proxies, Firestore collections, JSON schema validation...' },
    ],
  },
  experimental_design: {
    ...PHYSICAL_COMMON_ADAPTATION,
    section03Title: '03 · Experimental Apparatus & Architecture',
    specializedFields: [
      { key: 'hypotheses', label: 'Primary Hypotheses', placeholder: 'H1: Variable lattice density reduces peak impact force by >= 25%...' },
      { key: 'variables', label: 'Independent & Dependent Variables', placeholder: 'IV: Cell wall thickness (0.8–1.6 mm); DV: Peak deceleration (G)...' },
      { key: 'experiments', label: 'Test Protocol & Sample Setup', placeholder: '5 samples per matrix cell on calibrated drop-tower fixture...' },
      { key: 'observations', label: 'Key Observations & Anomalies', placeholder: 'Record failure onset, hysteresis drift, and boundary effects...' },
    ],
  },
  custom: PHYSICAL_COMMON_ADAPTATION,
};

export const FOUNDATION_SECTION_DEFS: Array<{
  key: FoundationSectionKey;
  shortTitle: string;
  defaultTitle: string;
  defaultHint: string;
}> = [
  {
    key: '01',
    shortTitle: 'Identity',
    defaultTitle: '01 · Identity',
    defaultHint: 'What are you designing?',
  },
  {
    key: '02',
    shortTitle: 'References',
    defaultTitle: '02 · Base + Reference',
    defaultHint: 'Define the source of truth',
  },
  {
    key: '03',
    shortTitle: 'Architecture',
    defaultTitle: '03 · Design Structure',
    defaultHint: 'Describe geometry & relationships',
  },
  {
    key: '04',
    shortTitle: 'Functions',
    defaultTitle: '04 · Functionality',
    defaultHint: 'What exists inside the design?',
  },
  {
    key: '05',
    shortTitle: 'Design Lock',
    defaultTitle: '05 · Design Lock Contract',
    defaultHint: 'Protect approved design elements',
  },
  {
    key: '06',
    shortTitle: 'Interaction',
    defaultTitle: '06 · Interaction Contract',
    defaultHint: 'Input → Result',
  },
  {
    key: '07',
    shortTitle: 'Configurations',
    defaultTitle: '07 · Configurations & Sizes',
    defaultHint: 'How the design scales or adapts',
  },
  {
    key: '08',
    shortTitle: 'Conditions',
    defaultTitle: '08 · Operational States',
    defaultHint: 'Design all operating conditions',
  },
  {
    key: '09',
    shortTitle: 'Integration',
    defaultTitle: '09 · Assembly & Integration',
    defaultHint: 'Interfaces & system boundaries',
  },
  {
    key: '10',
    shortTitle: 'Validation',
    defaultTitle: '10 · Validation',
    defaultHint: 'What proves the design is complete?',
  },
];

export function createWorkflowFromPreset(preset: WorkflowPreset): FoundationWorkflowConfig {
  return {
    id: generateId('wf'),
    workflowId: preset.id,
    category: preset.category,
    name: preset.name,
    description: preset.description,
    stages: [...preset.stages],
    inputs: preset.defaultInputs,
    actions: preset.defaultActions,
    outputs: preset.defaultOutputs,
    dependencies: '',
    completionCriteria: preset.defaultCompletionCriteria,
    status: 'Not Started',
    notes: '',
    isCustom: preset.id === 'custom_workflow',
  };
}

export function getDocumentTypeMeta(typeId?: FoundationDocumentTypeId) {
  return (
    FOUNDATION_DOCUMENT_TYPES.find((t) => t.id === typeId) ||
    FOUNDATION_DOCUMENT_TYPES[0]
  );
}

export function getMaturityMeta(level?: DesignMaturityLevel) {
  return (
    DESIGN_MATURITY_SCALE.find((m) => m.level === level) || DESIGN_MATURITY_SCALE[0]
  );
}

export function createEmptyFoundationSections(
  designName = '',
  ownerProject = 'XELIME'
): FoundationSectionsData {
  return {
    identity: {
      designName,
      ownerProject,
      purpose: '',
      userGoal: '',
      targetUsers: '',
      problemStatement: '',
    },
    references: {
      authoritativeBase: '',
      referenceSummary: '',
      designDirection: '',
      assets: [],
    },
    structure: {
      mainViewOrForm: '',
      panelsOrSubsystems: '',
      tabsOrModules: '',
      layoutRelationships: '',
      widthOrLength: '',
      height: '',
      minSizeOrDepth: '',
    },
    functionality: {
      mainControlsOrMechanisms: '',
      displayedDataOrOutputs: '',
      primaryActionsOrOperations: '',
    },
    designLock: {
      lockedSummary: '',
      changeScopeSummary: '',
      lockItems: [],
    },
    interaction: {
      interactionRules: '',
      keyboardOrControlInputs: '',
    },
    configurations: {
      smallOrCompact: '',
      mediumOrStandard: '',
      largeOrExtended: '',
      fullOrExtreme: '',
    },
    conditions: {
      loadingOrStartup: '',
      readyOrNominal: '',
      emptyOrIdle: '',
      errorOrFailure: '',
    },
    integration: {
      hostMode: 'embedded',
      systemIntegrations: '',
      dataOrMaterialSources: '',
      integrationBoundaries: '',
    },
    validation: {
      acceptanceChecks: '',
      knownRisks: '',
      nextDesignStep: '',
      decisionNotes: '',
    },
  };
}

export function createFoundationRecord(
  projectId: string,
  title = 'Design Foundation Document',
  options?: {
    documentType?: FoundationDocumentTypeId;
    project?: DesignProject;
    profile?: DesignerProfile;
    docNumber?: number;
  }
): FoundationRecord {
  const now = new Date().toISOString();
  const docType = getDocumentTypeMeta(options?.documentType);
  const numStr = String(options?.docNumber ?? 1).padStart(4, '0');
  const project = options?.project;
  const designName = project?.projectName || title;
  const ownerProject = project
    ? `${project.organization} / ${project.projectId}`
    : options?.profile?.organization || 'XELIME';

  return {
    id: generateId('fnd'),
    projectId,
    title: project ? `${project.projectName} — ${docType.label}` : title,
    documentType: docType.id,
    documentCode: docType.code,
    documentId: `${docType.code}-${numStr}`,
    revision: 'A',
    designVersion: project?.designVersion || 'V01',
    disciplineProfile:
      project?.disciplineProfile ||
      options?.profile?.defaultDiscipline ||
      'industrial_design',
    maturityLevel: 'D1',
    maturityHistory: [],
    componentMaturity: [],
    lifecycleStage: 'DESIGN IDENTITY',
    sections: createEmptyFoundationSections(designName, ownerProject),
    sectionWorkflows: {},
    disciplineFields: {},
    formatting: { ...DEFAULT_SPEC_FORMATTING },
    designIntent: '',
    developmentDirection: '',
    userContext: '',
    aestheticAndFunctionalPrinciples: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function normalizeFoundationRecord(raw: FoundationRecord): FoundationRecord {
  const baseSections = createEmptyFoundationSections(
    raw.sections?.identity?.designName || raw.title || 'Untitled Design',
    raw.sections?.identity?.ownerProject || 'XELIME'
  );

  // Hydrate legacy Phase 1 fields if sections weren't populated yet
  if (!raw.sections) {
    baseSections.identity.purpose = raw.designIntent || '';
    baseSections.identity.userGoal = raw.userContext || '';
    baseSections.references.designDirection = raw.developmentDirection || '';
    baseSections.designLock.lockedSummary = (raw.aestheticAndFunctionalPrinciples || []).join('\n');
  }

  const mergedSections: FoundationSectionsData = raw.sections
    ? {
        identity: { ...baseSections.identity, ...raw.sections.identity },
        references: {
          ...baseSections.references,
          ...raw.sections.references,
          assets: Array.isArray(raw.sections.references?.assets)
            ? raw.sections.references.assets
            : [],
        },
        structure: { ...baseSections.structure, ...raw.sections.structure },
        functionality: { ...baseSections.functionality, ...raw.sections.functionality },
        designLock: {
          ...baseSections.designLock,
          ...raw.sections.designLock,
          lockItems: Array.isArray(raw.sections.designLock?.lockItems)
            ? raw.sections.designLock.lockItems
            : [],
        },
        interaction: { ...baseSections.interaction, ...raw.sections.interaction },
        configurations: { ...baseSections.configurations, ...raw.sections.configurations },
        conditions: { ...baseSections.conditions, ...raw.sections.conditions },
        integration: { ...baseSections.integration, ...raw.sections.integration },
        validation: { ...baseSections.validation, ...raw.sections.validation },
      }
    : baseSections;

  const docType = getDocumentTypeMeta(raw.documentType);

  return {
    ...raw,
    documentType: docType.id,
    documentCode: raw.documentCode || docType.code,
    documentId: raw.documentId || `${docType.code}-0001`,
    revision: raw.revision || 'A',
    designVersion: raw.designVersion || 'V01',
    disciplineProfile: raw.disciplineProfile || 'industrial_design',
    maturityLevel: raw.maturityLevel || 'D1',
    maturityHistory: Array.isArray(raw.maturityHistory) ? raw.maturityHistory : [],
    componentMaturity: Array.isArray(raw.componentMaturity) ? raw.componentMaturity : [],
    lifecycleStage: raw.lifecycleStage || 'DESIGN IDENTITY',
    sections: mergedSections,
    sectionWorkflows: raw.sectionWorkflows || {},
    disciplineFields: raw.disciplineFields || {},
    formatting: raw.formatting || { ...DEFAULT_SPEC_FORMATTING },
    createdAt: raw.createdAt || raw.updatedAt || new Date().toISOString(),
  };
}

export function createUltratechFoundationSample(
  project?: DesignProject,
  profile?: DesignerProfile
): FoundationRecord {
  const now = new Date().toISOString();
  const base = createFoundationRecord(
    project?.id || '',
    'Ultratech Backpack — Design Foundation',
    {
      documentType: 'design_foundation',
      project,
      profile,
      docNumber: 1,
    }
  );

  const designThinking = FOUNDATION_WORKFLOW_LIBRARY.find((w) => w.id === 'design_thinking')!;
  const iterativeDesign = FOUNDATION_WORKFLOW_LIBRARY.find((w) => w.id === 'iterative_design')!;
  const dfm = FOUNDATION_WORKFLOW_LIBRARY.find((w) => w.id === 'dfm')!;

  const locks: FoundationLockItem[] = [
    {
      id: generateId('lck'),
      element: 'Overall silhouette',
      status: 'LOCKED',
      category: 'Form & Envelope',
      rationale: '24L airline personal-item proportions approved at D2 visual prototype review.',
      authorizedBy: profile?.designerName || 'Lead Industrial Designer',
      updatedAt: now,
    },
    {
      id: generateId('lck'),
      element: 'Exterior color',
      status: 'LOCKED',
      category: 'CMF',
      rationale: 'Matte Technical Charcoal colorway locked for primary SKU.',
      authorizedBy: profile?.designerName || 'Lead Industrial Designer',
      updatedAt: now,
    },
    {
      id: generateId('lck'),
      element: 'Shoulder strap geometry',
      status: 'CHANGE',
      category: 'Ergonomics',
      rationale: 'Current S-curve taper under revision to relieve collarbone pressure at 15 kg.',
      updatedAt: now,
    },
    {
      id: generateId('lck'),
      element: 'Internal compartments',
      status: 'EXPERIMENTAL',
      category: 'Architecture',
      rationale: 'Testing modular origami divider panel vs. fixed ripstop sleeves.',
      updatedAt: now,
    },
    {
      id: generateId('lck'),
      element: 'Waterproof material',
      status: 'REVIEW',
      category: 'Materials',
      rationale: 'Comparing 420D carbonate-PU ripstop vs. 500D carbonate-TPU laminate.',
      updatedAt: now,
    },
    {
      id: generateId('lck'),
      element: 'Magnetic attachment',
      status: 'UNDEFINED',
      category: 'Hardware',
      rationale: 'Fidlock vs. anodized G-hook sternum anchor not yet finalized.',
      updatedAt: now,
    },
  ];

  return {
    ...base,
    title: 'Ultratech Backpack — Design Foundation',
    designVersion: 'V01',
    disciplineProfile: 'industrial_design',
    maturityLevel: 'D2',
    lifecycleStage: 'LOCK APPROVED ELEMENTS',
    maturityHistory: [
      {
        id: generateId('mat'),
        fromLevel: 'D0',
        toLevel: 'D1',
        approvedBy: profile?.designerName || 'Lead Industrial Designer',
        evidence: 'Orthogonal concept sketches and 24L volume study completed.',
        timestamp: now,
      },
      {
        id: generateId('mat'),
        fromLevel: 'D1',
        toLevel: 'D2',
        approvedBy: profile?.designerName || 'Lead Industrial Designer',
        evidence: '3D CAD envelope & foam-core visual mockup approved against airline sizing jig.',
        timestamp: now,
      },
    ],
    componentMaturity: [
      { id: generateId('cm'), componentName: 'Outer Shell & Silhouette', maturityLevel: 'D4', notes: 'Silhouette locked' },
      { id: generateId('cm'), componentName: 'Shoulder Harness Yoke', maturityLevel: 'D2', notes: 'Undergoing ergonomic curve update' },
      { id: generateId('cm'), componentName: 'Suspended Laptop Sleeve', maturityLevel: 'D3', notes: '25 mm drop clearance verified on bench' },
    ],
    sections: {
      identity: {
        designName: 'Ultratech Backpack V01',
        ownerProject: project ? `${project.organization} / ${project.projectId}` : 'XELIME / XEL-PRJ-0001',
        purpose:
          'Define a weather-resistant 24L technical daypack balancing modular daily load carriage, impact protection for electronics, and clean industrial geometry.',
        userGoal:
          'Transport a 16-inch workstation and daily kit comfortably across urban transit and light-field conditions without water ingress or strap fatigue.',
        targetUsers: 'Field engineers, industrial designers, and daily technical commuters.',
        problemStatement:
          'Existing commuter packs compromise either weather sealing or load ergonomics above 10 kg.',
      },
      references: {
        authoritativeBase: 'XEL-CAD-0001-V01 (470 × 305 × 175 mm Master Envelope)',
        referenceSummary:
          'Alpine technical haul packs (bar-tack anchor geometry) + airline personal-item sizing fixture.',
        designDirection:
          'Minimal faceted silhouette, matte charcoal ripstop shell, zero dangling webbing, high-contrast interior lining for low-light visibility.',
        assets: [
          {
            id: generateId('ast'),
            assetType: 'CAD file',
            title: 'Master Envelope & Harness Surface Model',
            referenceCodeOrUrl: 'XEL-CAD-0001-V01.step',
            revisionOrVersion: 'V01.2',
            role: 'Authoritative',
            description: 'Outer shell loft, 24L internal volume cavity, and 25 mm false-bottom laptop offset.',
            findingsOrRelevance: 'Governs overall silhouette and seam allowance datums.',
          },
          {
            id: generateId('ast'),
            assetType: 'Material sample',
            title: '420D High-Tenacity Recycled Nylon Ripstop (PFAS-free DWR)',
            referenceCodeOrUrl: 'MAT-NYL-420R-CH',
            revisionOrVersion: 'Swatch B',
            role: 'Supporting',
            description: 'Carbonate-coated PU backing, hydrostatic head >= 1500 mm, tear strength >= 45 N.',
            findingsOrRelevance: 'Candidate shell fabric pending abrasion/hydrolysis sign-off.',
          },
          {
            id: generateId('ast'),
            assetType: 'Research',
            title: 'Shoulder Strap Load & Collarbone Pressure Mapping',
            referenceCodeOrUrl: 'RES-ERG-2026-04',
            revisionOrVersion: 'Rev 1',
            role: 'Supporting',
            description: 'Pressure sensor map across 65 mm vs 72 mm contoured EVA strap profiles at 15 kg.',
            findingsOrRelevance: 'Triggered CHANGE request on strap geometry.',
          },
        ],
      },
      structure: {
        mainViewOrForm: 'Clamshell main cavity with suspended 16" laptop vault and top quick-access tech pocket.',
        panelsOrSubsystems:
          '420D Ripstop Outer Shell\nSuspended Laptop Sleeve (25 mm clearance)\nDual-Density EVA Harness Yoke\nRemovable PE Frame Sheet',
        tabsOrModules:
          'Main 18L Cargo Bay\nRear 4L Tech Vault\nTop 2L Quick-Access Pocket',
        layoutRelationships:
          'Laptop sleeve → suspended 25 mm above base panel\nShoulder harness → bar-tacked into reinforced upper yoke\nFrame sheet → sandwiched behind breathable back panel',
        widthOrLength: '305 mm',
        height: '470 mm',
        minSizeOrDepth: '175 mm',
      },
      functionality: {
        mainControlsOrMechanisms:
          'YKK #8 AquaGuard main zippers\nQuick-release cam strap adjusters\nModular sternum rail\nLuggage pass-through sleeve',
        displayedDataOrOutputs:
          '24 L nominal internal cargo capacity\n15 kg sustained dynamic strap load\n1,120 g target empty assembly mass',
        primaryActionsOrOperations:
          'Full 180° clamshell packing\nSide-access laptop retrieval\nSingle-hand harness tensioning',
      },
      designLock: {
        lockedSummary: locks
          .filter((l) => l.status === 'LOCKED' || l.status === 'APPROVED')
          .map((l) => `${l.element}: ${l.rationale}`)
          .join('\n'),
        changeScopeSummary: locks
          .filter((l) => l.status === 'CHANGE' || l.status === 'EXPERIMENTAL')
          .map((l) => `[${l.status}] ${l.element}: ${l.rationale}`)
          .join('\n'),
        lockItems: locks,
      },
      interaction: {
        interactionRules:
          'Pull top grab handle → lifts balanced 15 kg load without shell distortion\nUnzip clamshell → lays flat at 180° for modular packing\nSlide laptop into rear sleeve → halts 25 mm above bottom edge',
        keyboardOrControlInputs:
          'High-contrast Hypalon zipper pulls for gloved operation\nWebbing keepers lock slack ends cleanly',
      },
      configurations: {
        smallOrCompact: 'Compressed daily carry (~18L, side compression cinch engaged)',
        mediumOrStandard: 'Nominal 24L commuter profile (470 × 305 × 175 mm)',
        largeOrExtended: 'Full load with external tripod/bottle stretch pocket deployed',
        fullOrExtreme: 'Checked transit / full 15 kg dynamic payload configuration',
      },
      conditions: {
        loadingOrStartup: 'Open clamshell packing and strap sizing adjustment',
        readyOrNominal: 'Urban & field carry across -10°C to +45°C with balanced dual-strap fit',
        emptyOrIdle: 'Semi-rigid PE frame sheet prevents collapse; stands upright on reinforced base',
        errorOrFailure: 'Heavy downpour (> 1500 mm hydrostatic pressure) or seam overload > 15 kg drop cycle',
      },
      integration: {
        hostMode: 'embedded',
        systemIntegrations:
          'Airline under-seat personal-item sizing gauge\nModular internal tech pouch rails\nRolling luggage trolley handle pass-through',
        dataOrMaterialSources:
          'ASTM D5034 fabric tensile COA\nAATCC 22 spray test\nYKK AquaGuard hardware spec sheet',
        integrationBoundaries:
          'Total empty mass must remain <= 1,165 g\nAll anchor stitching must reinforce into frame yoke seam',
      },
      validation: {
        acceptanceChecks:
          '5,000 strap drop cycles at 15 kg payload without stitch failure\nAATCC 22 water repellency >= 90 rating\nEnvelope fits 470 × 305 × 175 mm (± 5 mm) fixture\nEmpty mass <= 1,165 g',
        knownRisks:
          'Magnetic sternum buckle performance in freezing mud/grit environments\nAbrasion wear on matte PU coating along bottom corners',
        nextDesignStep:
          'Finalize shoulder strap S-curve geometry and complete waterproof fabric comparison before advancing to D3 Functional Prototype.',
        decisionNotes:
          'Selected YKK #8 AquaGuard over #5 for higher cyclic durability under full-pack tension.',
      },
    },
    sectionWorkflows: {
      '01': createWorkflowFromPreset(designThinking),
      '03': createWorkflowFromPreset(iterativeDesign),
      '09': createWorkflowFromPreset(dfm),
    },
    disciplineFields: {
      formLanguage: 'Faceted technical silhouette, zero loose webbing',
      ergonomics: 'Dual-density EVA S-curve harness under refinement',
      mechanisms: 'YKK #8 AquaGuard zips, cam adjusters, sternum rail',
      cmfFinishes: '420D Matte Technical Charcoal Nylon + high-vis slate grey ripstop interior',
    },
    designIntent:
      'Weather-resistant 24L technical daypack for daily modular equipment carriage.',
    developmentDirection:
      'Maintain locked silhouette and matte charcoal CMF while iterating strap ergonomics and material sealing.',
    userContext: 'Field engineers and technical commuters carrying up to 15 kg.',
    aestheticAndFunctionalPrinciples: [
      'Lock approved outer silhouette before detailing internal dividers',
      'Zero dangling straps',
      '25 mm suspended laptop protection',
    ],
    updatedAt: now,
  };
}

export function buildFoundationMarkdown(raw: FoundationRecord): string {
  const fnd = normalizeFoundationRecord(raw);
  const sec = fnd.sections!;
  const docType = getDocumentTypeMeta(fnd.documentType);
  const maturity = getMaturityMeta(fnd.maturityLevel);
  const adapt = DISCIPLINE_FOUNDATION_ADAPTATIONS[fnd.disciplineProfile || 'industrial_design'];

  const lines = (text: string) =>
    text
      .split(/\n+/)
      .map((s) => s.trim())
      .filter(Boolean);
  const bulletText = (text: string) => {
    const arr = lines(text);
    return arr.length ? arr.map((x) => `- ${x}`).join('\n') : '- Not defined';
  };
  const wfBlock = (key: FoundationSectionKey) => {
    const w = fnd.sectionWorkflows?.[key];
    if (!w) return '';
    return `\n**Workflow Type:** ${w.name} (${w.status})  \n${w.description}${
      w.stages.length ? `  \nStages: ${w.stages.join(' → ')}` : ''
    }\n`;
  };

  const lockRows = sec.designLock.lockItems.length
    ? sec.designLock.lockItems
        .map((l) => `| ${l.element} | **${l.status}** | ${l.rationale || '—'} |`)
        .join('\n')
    : '| No structured lock items | UNDEFINED | — |';

  const assetRows = sec.references.assets.length
    ? sec.references.assets
        .map(
          (a) =>
            `| ${a.assetType} | ${a.title} | ${a.role} | ${a.revisionOrVersion || '—'} | ${a.referenceCodeOrUrl || '—'} |`
        )
        .join('\n')
    : '';

  const specializedMd = adapt.specializedFields
    .map((f) => `- **${f.label}:** ${fnd.disciplineFields?.[f.key] || 'Not defined'}`)
    .join('\n');

  return `# ${sec.identity.designName || fnd.title || 'Untitled Design Foundation'}

**Document:** ${docType.label} (${fnd.documentId || docType.code})  
**Revision:** ${fnd.revision || 'A'} · **Version:** ${fnd.designVersion || 'V01'}  
**Owner / Project:** ${sec.identity.ownerProject || 'XELIME'}  
**Discipline Profile:** ${fnd.disciplineProfile}  
**Design Maturity:** ${maturity.level} — ${maturity.label} (${maturity.requiredOutcome})  
**Lifecycle Stage:** ${fnd.lifecycleStage || 'DESIGN IDENTITY'}

## 1. Design Identity
${wfBlock('01')}
### Purpose
${sec.identity.purpose || 'Not defined.'}

### User Goal
${sec.identity.userGoal || 'Not defined.'}

### Target Users & Problem Statement
${sec.identity.targetUsers || 'Not defined.'}  
${sec.identity.problemStatement || ''}

## 2. Authoritative Base + Reference
${wfBlock('02')}
### Authoritative Base
${sec.references.authoritativeBase || 'Not defined.'}

### Reference Summary
${sec.references.referenceSummary || 'Not defined.'}

### Design Direction
${sec.references.designDirection || 'Not defined.'}

${
  assetRows
    ? `### Reference Asset Library\n| Type | Title | Role | Rev | Reference |\n|---|---|---|---|---|\n${assetRows}\n`
    : ''
}
## 3. ${adapt.section03Title.replace(/^03 · /, '')}
${wfBlock('03')}
### ${adapt.section03Labels.mainViewOrForm}
${sec.structure.mainViewOrForm || 'Not defined.'}

### ${adapt.section03Labels.panelsOrSubsystems}
${bulletText(sec.structure.panelsOrSubsystems)}

### ${adapt.section03Labels.tabsOrModules}
${bulletText(sec.structure.tabsOrModules)}

### ${adapt.section03Labels.layoutRelationships}
${bulletText(sec.structure.layoutRelationships)}

**${adapt.section03Labels.widthOrLength}:** ${sec.structure.widthOrLength || 'Not defined'}  
**${adapt.section03Labels.height}:** ${sec.structure.height || 'Not defined'}  
**${adapt.section03Labels.minSizeOrDepth}:** ${sec.structure.minSizeOrDepth || 'Not defined'}

### Discipline-Specific Details (${fnd.disciplineProfile})
${specializedMd}

## 4. ${adapt.section04Title.replace(/^04 · /, '')}
${wfBlock('04')}
### ${adapt.section04Labels.mainControlsOrMechanisms}
${bulletText(sec.functionality.mainControlsOrMechanisms)}

### ${adapt.section04Labels.displayedDataOrOutputs}
${bulletText(sec.functionality.displayedDataOrOutputs)}

### ${adapt.section04Labels.primaryActionsOrOperations}
${bulletText(sec.functionality.primaryActionsOrOperations)}

## 5. Design Lock Contract
${wfBlock('05')}
| Design Element | Status | Rationale |
|---|---|---|
${lockRows}

### LOCKED — Do Not Change
${bulletText(sec.designLock.lockedSummary)}

### CHANGE — Current Scope Only
${bulletText(sec.designLock.changeScopeSummary)}

## 6. Interaction Contract
${wfBlock('06')}
### ${adapt.section06Labels.interactionRules}
${bulletText(sec.interaction.interactionRules)}

### ${adapt.section06Labels.keyboardOrControlInputs}
${bulletText(sec.interaction.keyboardOrControlInputs)}

## 7. ${adapt.section07Title.replace(/^07 · /, '')}
${wfBlock('07')}
### ${adapt.section07Labels[0]}
${sec.configurations.smallOrCompact || 'Not defined.'}

### ${adapt.section07Labels[1]}
${sec.configurations.mediumOrStandard || 'Not defined.'}

### ${adapt.section07Labels[2]}
${sec.configurations.largeOrExtended || 'Not defined.'}

### ${adapt.section07Labels[3]}
${sec.configurations.fullOrExtreme || 'Not defined.'}

## 8. ${adapt.section08Title.replace(/^08 · /, '')}
${wfBlock('08')}
### ${adapt.section08Labels[0]}
${sec.conditions.loadingOrStartup || 'Not defined.'}

### ${adapt.section08Labels[1]}
${sec.conditions.readyOrNominal || 'Not defined.'}

### ${adapt.section08Labels[2]}
${sec.conditions.emptyOrIdle || 'Not defined.'}

### ${adapt.section08Labels[3]}
${sec.conditions.errorOrFailure || 'Not defined.'}

## 9. ${adapt.section09Title.replace(/^09 · /, '')}
${wfBlock('09')}
${adapt.showSoftwareHostMode ? `**Preferred Host Mode:** ${sec.integration.hostMode}\n` : ''}
### ${adapt.section09Labels.systemIntegrations}
${bulletText(sec.integration.systemIntegrations)}

### ${adapt.section09Labels.dataOrMaterialSources}
${bulletText(sec.integration.dataOrMaterialSources)}

### ${adapt.section09Labels.integrationBoundaries}
${bulletText(sec.integration.integrationBoundaries)}

## 10. Validation Contract
${wfBlock('10')}
### Acceptance / Validation Checks
${bulletText(sec.validation.acceptanceChecks)}

### Known Risks / Open Questions
${bulletText(sec.validation.knownRisks)}

### Next Allowed Design Step
${sec.validation.nextDesignStep || 'Not defined.'}

## 11. Design Development Lifecycle
\`\`\`text
${FOUNDATION_LIFECYCLE_STAGES.join('\n↓\n')}
\`\`\`

## 12. Design Maturity Scale
\`\`\`text
${DESIGN_MATURITY_SCALE.map((m) => `${m.level} — ${m.label.toUpperCase()} (${m.requiredOutcome})`).join('\n')}
\`\`\`
`;
}

export interface FoundationToSpecTransferSelection {
  includeIdentityAndPurpose: boolean;
  includeReferences: boolean;
  includeStructureAndFunctions: boolean;
  includeDesignLocks: boolean;
  includeInteractionsAndConfigs: boolean;
  includeIntegration: boolean;
  includeValidationAndRisks: boolean;
  includeAssetsToPart4: boolean;
}

export const DEFAULT_TRANSFER_SELECTION: FoundationToSpecTransferSelection = {
  includeIdentityAndPurpose: true,
  includeReferences: true,
  includeStructureAndFunctions: true,
  includeDesignLocks: true,
  includeInteractionsAndConfigs: true,
  includeIntegration: true,
  includeValidationAndRisks: true,
  includeAssetsToPart4: true,
};

function makeDraftReq(
  reqId: string,
  title: string,
  statement: string,
  verificationMethod: 'Inspection' | 'Analysis' | 'Demonstration' | 'Test' = 'Inspection'
): SpecBlock {
  return {
    id: generateId('blk'),
    type: 'requirement',
    reqId,
    title,
    statement,
    priority: 'Mandatory',
    verificationMethod,
    proposed: true,
    proposedReason:
      'Generated draft from Design Foundation — review and confirm before formal specification release.',
  };
}

function splitNonEmptyLines(text: string): string[] {
  return text
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * 2.11 — Foundation-to-Specification connection
 * Transfers selected Foundation sections into the Phase 1 MIL-STD specification structure.
 * Generated requirements start as drafts (`proposed: true`) requiring designer approval.
 */
export function buildSpecificationFromFoundation(params: {
  foundation: FoundationRecord;
  project?: DesignProject;
  profile?: DesignerProfile;
  selection?: Partial<FoundationToSpecTransferSelection>;
  docNumber?: number;
}): SpecificationDocument {
  const fnd = normalizeFoundationRecord(params.foundation);
  const sec = fnd.sections!;
  const sel: FoundationToSpecTransferSelection = {
    ...DEFAULT_TRANSFER_SELECTION,
    ...params.selection,
  };

  const docNum = `XEL-DTL-${String(params.docNumber ?? 1).padStart(4, '0')}`;
  const spec = createSpecificationDocument({
    name: `${sec.identity.designName || fnd.title} — Specification`,
    disciplineProfile: fnd.disciplineProfile || 'industrial_design',
    template: 'mil_standard',
    profile: params.profile,
    project: params.project,
    documentId: docNum,
    starterContent: true,
    useMilStdMainStructure: true,
  });

  // Identity -> Part I Title Page & Project Identity
  if (sel.includeIdentityAndPurpose) {
    spec.identity.projectName = sec.identity.designName || spec.identity.projectName;
    spec.identity.designVersion = fnd.designVersion || spec.identity.designVersion;
    spec.part1.subtitle = `${(fnd.disciplineProfile || 'DESIGN').replace(/_/g, ' ').toUpperCase()} DETAIL SPECIFICATION (FROM FOUNDATION ${fnd.documentId || 'XEL-DFD'})`;
    spec.part1.abstract = [
      sec.identity.purpose,
      sec.identity.problemStatement,
      sec.identity.userGoal ? `User Goal: ${sec.identity.userGoal}` : '',
    ]
      .filter(Boolean)
      .join(' ');
    spec.part1.coverNotes = `Derived from Design Foundation ${fnd.documentId || fnd.id} (Maturity ${fnd.maturityLevel || 'D1'}, Lifecycle: ${fnd.lifecycleStage || 'GENERATE SPECIFICATION'}).`;
  }

  // Design Version -> Part II Revision Control
  spec.part2.revisionLog = [
    {
      id: generateId('rev'),
      revision: spec.identity.documentRevision,
      date: new Date().toISOString().slice(0, 10),
      author: params.profile?.designerName || params.project?.designer || 'Designer',
      summaryOfChanges: `Generated draft specification from Foundation ${fnd.documentId || fnd.title} (Version ${fnd.designVersion || 'V01'}, Maturity ${fnd.maturityLevel || 'D1'}).`,
      affectedSections: 'Parts I–IV',
    },
  ];

  // Part III Section Mapping
  const reqBlocksFromFoundation: SpecBlock[] = [];
  let reqCounter = 1;
  const nextReqId = () => `REQ-FND-${String(reqCounter++).padStart(2, '0')}`;

  if (sel.includeStructureAndFunctions) {
    if (sec.structure.mainViewOrForm.trim()) {
      reqBlocksFromFoundation.push(
        makeDraftReq(
          nextReqId(),
          'Primary Architecture & Form',
          `The design shall implement the following core architecture: ${sec.structure.mainViewOrForm.trim()}`,
          'Inspection'
        )
      );
    }
    splitNonEmptyLines(sec.structure.layoutRelationships).forEach((rel) => {
      reqBlocksFromFoundation.push(
        makeDraftReq(nextReqId(), 'Architectural Relationship', `The system shall maintain: ${rel}`, 'Inspection')
      );
    });
    if (
      sec.structure.widthOrLength.trim() ||
      sec.structure.height.trim() ||
      sec.structure.minSizeOrDepth.trim()
    ) {
      reqBlocksFromFoundation.push({
        id: generateId('blk'),
        type: 'dimension',
        parameter: 'Foundation Primary Envelope (W/L × H × D/Min)',
        nominal: `${sec.structure.widthOrLength || '—'} × ${sec.structure.height || '—'} × ${sec.structure.minSizeOrDepth || '—'}`,
        tolerance: 'TBD',
        unit: spec.identity.measurementSystem === 'Imperial' ? 'in' : 'mm',
        measurementSystem: spec.identity.measurementSystem,
        notes: 'Imported from Foundation Section 03',
        proposed: true,
        proposedReason: 'Confirm tolerances before formal release.',
      });
    }
    splitNonEmptyLines(sec.functionality.primaryActionsOrOperations).forEach((act) => {
      reqBlocksFromFoundation.push(
        makeDraftReq(nextReqId(), 'Primary Operational Function', `The design shall support: ${act}`, 'Demonstration')
      );
    });
    splitNonEmptyLines(sec.functionality.displayedDataOrOutputs).forEach((out) => {
      reqBlocksFromFoundation.push(
        makeDraftReq(nextReqId(), 'Performance / Output Target', `The design shall deliver: ${out}`, 'Test')
      );
    });
  }

  if (sel.includeDesignLocks && sec.designLock.lockItems.length > 0) {
    const lockedOrApproved = sec.designLock.lockItems.filter(
      (l) => l.status === 'LOCKED' || l.status === 'APPROVED'
    );
    lockedOrApproved.forEach((l) => {
      reqBlocksFromFoundation.push(
        makeDraftReq(
          nextReqId(),
          `Locked Design Baseline — ${l.element}`,
          `[${l.status}] ${l.element} shall be preserved per Foundation Design Lock Contract. Rationale: ${l.rationale || 'Approved baseline'}.`,
          'Inspection'
        )
      );
    });
  }

  if (sel.includeInteractionsAndConfigs) {
    splitNonEmptyLines(sec.interaction.interactionRules).forEach((rule) => {
      reqBlocksFromFoundation.push(
        makeDraftReq(nextReqId(), 'Interaction Contract Requirement', `The system shall satisfy interaction rule: ${rule}`, 'Demonstration')
      );
    });
    const configSummary = [
      sec.configurations.smallOrCompact && `Compact/Small: ${sec.configurations.smallOrCompact}`,
      sec.configurations.mediumOrStandard && `Standard/Medium: ${sec.configurations.mediumOrStandard}`,
      sec.configurations.largeOrExtended && `Extended/Large: ${sec.configurations.largeOrExtended}`,
      sec.configurations.fullOrExtreme && `Extreme/Full: ${sec.configurations.fullOrExtreme}`,
    ]
      .filter(Boolean)
      .join('\n');
    if (configSummary) {
      reqBlocksFromFoundation.push(
        makeDraftReq(nextReqId(), 'Configurations & Operating States', configSummary, 'Test')
      );
    }
  }

  if (sel.includeIntegration) {
    splitNonEmptyLines(sec.integration.integrationBoundaries).forEach((b) => {
      reqBlocksFromFoundation.push(
        makeDraftReq(nextReqId(), 'Integration & Interface Boundary', `The design shall adhere to interface boundary: ${b}`, 'Inspection')
      );
    });
  }

  spec.part3.sections = spec.part3.sections.map((bodySec) => {
    if (bodySec.key === 'scope' && sel.includeIdentityAndPurpose) {
      return {
        ...bodySec,
        subsections: [
          {
            id: generateId('sub'),
            title: 'Scope & Purpose (From Foundation)',
            blocks: [
              {
                id: generateId('blk'),
                type: 'paragraph',
                text: sec.identity.purpose || `Scope for ${sec.identity.designName || fnd.title}.`,
              },
              ...(sec.identity.userGoal
                ? [
                    {
                      id: generateId('blk'),
                      type: 'paragraph' as const,
                      text: `Target User Goal: ${sec.identity.userGoal}${
                        sec.identity.targetUsers ? ` (Intended Users: ${sec.identity.targetUsers})` : ''
                      }`,
                    },
                  ]
                : []),
            ],
            children: [],
          },
          ...bodySec.subsections.slice(1),
        ],
      };
    }

    if (bodySec.key === 'applicable_documents' && sel.includeReferences) {
      const refRows = sec.references.assets.map((a) => [
        a.assetType,
        a.referenceCodeOrUrl || a.title,
        `${a.title} [${a.role}${a.revisionOrVersion ? `, ${a.revisionOrVersion}` : ''}]`,
      ]);
      return {
        ...bodySec,
        subsections: [
          {
            id: generateId('sub'),
            title: 'Authoritative Base & Foundation References',
            blocks: [
              ...(sec.references.authoritativeBase
                ? [
                    {
                      id: generateId('blk'),
                      type: 'paragraph' as const,
                      text: `Authoritative Base: ${sec.references.authoritativeBase}`,
                    },
                  ]
                : []),
              ...(refRows.length > 0
                ? [
                    {
                      id: generateId('blk'),
                      type: 'table' as const,
                      caption: 'Foundation Reference Library',
                      headers: ['Asset Type', 'Reference / ID', 'Title & Status'],
                      rows: refRows,
                    },
                  ]
                : []),
            ],
            children: [],
          },
          ...bodySec.subsections,
        ],
      };
    }

    if (bodySec.key === 'requirements' && reqBlocksFromFoundation.length > 0) {
      return {
        ...bodySec,
        subsections: [
          {
            id: generateId('sub'),
            title: 'Foundation-Derived Draft Requirements (Confirm Before Release)',
            blocks: reqBlocksFromFoundation,
            children: [],
          },
          ...bodySec.subsections,
        ],
      };
    }

    if (bodySec.key === 'verification' && sel.includeValidationAndRisks) {
      const checks = splitNonEmptyLines(sec.validation.acceptanceChecks);
      if (checks.length > 0) {
        return {
          ...bodySec,
          subsections: [
            {
              id: generateId('sub'),
              title: 'Foundation Validation Acceptance Criteria',
              blocks: [
                {
                  id: generateId('blk'),
                  type: 'checklist',
                  title: 'Foundation Validation Checklist',
                  items: checks.map((c) => ({
                    id: generateId('chk'),
                    text: c,
                    checked: false,
                  })),
                },
              ],
              children: [],
            },
            ...bodySec.subsections,
          ],
        };
      }
    }

    if (bodySec.key === 'notes' && sel.includeValidationAndRisks) {
      const riskText = splitNonEmptyLines(sec.validation.knownRisks).join('\n• ');
      const noteBlocks: SpecBlock[] = [];
      if (riskText) {
        noteBlocks.push({
          id: generateId('blk'),
          type: 'note',
          noteKind: 'Caution',
          text: `Known Risks & Open Questions from Foundation:\n• ${riskText}`,
        });
      }
      if (sec.validation.decisionNotes.trim() || sec.references.designDirection.trim()) {
        noteBlocks.push({
          id: generateId('blk'),
          type: 'note',
          noteKind: 'Design Rationale',
          text: [sec.references.designDirection, sec.validation.decisionNotes]
            .filter(Boolean)
            .join('\n\n'),
        });
      }
      if (noteBlocks.length > 0) {
        return {
          ...bodySec,
          subsections: [
            {
              id: generateId('sub'),
              title: 'Foundation Design Rationale, Risks & Open Questions',
              blocks: noteBlocks,
              children: [],
            },
            ...bodySec.subsections,
          ],
        };
      }
    }

    return bodySec;
  });

  // Drawings & Assets -> Part IV Engineering Sheets
  if (sel.includeAssetsToPart4) {
    const visualAssets = sec.references.assets.filter(
      (a) =>
        a.assetType === 'Sketch' ||
        a.assetType === 'Render' ||
        a.assetType === 'CAD file' ||
        a.assetType === 'Technical drawing'
    );
    const assetBlocks: SpecBlock[] = visualAssets.map((a) =>
      a.assetType === 'Technical drawing' || a.assetType === 'CAD file'
        ? {
            id: generateId('blk'),
            type: 'drawing',
            drawingNumber: a.referenceCodeOrUrl || 'DWG-FND',
            title: a.title,
            scale: '1:1',
            projection: 'Third Angle',
            sheetRef: a.revisionOrVersion || 'Rev A',
            imageUrl: a.imageUrl,
            notes: `${a.assetType} (${a.role}): ${a.description || a.findingsOrRelevance}`,
          }
        : {
            id: generateId('blk'),
            type: 'image',
            caption: `${a.title} [${a.assetType} · ${a.role}]`,
            url: a.imageUrl || a.referenceCodeOrUrl || '',
            alt: a.title,
            aspectNote: a.description,
          }
    );
    if (assetBlocks.length > 0) {
      spec.part4.blocks = [...assetBlocks, ...spec.part4.blocks];
    }
  }

  return spec;
}
