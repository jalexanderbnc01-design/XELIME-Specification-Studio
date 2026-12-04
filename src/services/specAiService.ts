import {
  DesignBriefDocument,
  DesignDecisionRecord,
  DesignProject,
  FoundationAiAction,
  FoundationRecord,
  FoundationSectionKey,
  FoundationSectionsData,
  KnowledgeBlock,
  KnowledgeBlockType,
  KnowledgePage,
  KnowledgeSourceItem,
  KnowledgeStudioToolId,
  ProjectComponentItem,
  ProjectMaterialItem,
  SpecAiEditAction,
  SpecBlock,
  SpecBodySectionKey,
  SpecificationDocument,
  SpecificationQualityReport,
  VerificationFinding,
} from '../types/spec';
import { getAiProviderConfig, resetAiLiveStream } from './aiProviderConfig';
import { extractJsonObjectSafe, ollamaChatCompletion } from './ollamaClient';
import { generateId } from '../data/defaultSpecData';
import {
  FoundryRAGEngine,
  buildKnowledgePagePromptSummary,
  createDefaultKnowledgeBlock,
} from './foundryKnowledgeService';

export interface SpecAiEditResult {
  rationale: string;
  warnings: string[];
  proposedBlocks: SpecBlock[];
}

export interface FoundationAiPatch {
  sectionKey: keyof FoundationSectionsData;
  field: string;
  value: string;
  reason: string;
  requiresLockOverride: boolean;
}

export interface FoundationAiResult {
  action: FoundationAiAction;
  summary: string;
  rationale: string;
  warnings: string[];
  lockConflicts: string[];
  findings: string[];
  suggestedPatches: FoundationAiPatch[];
  suggestedWorkflowIds: string[];
  suggestedDraftRequirements: string[];
  nextStep: string;
}

function normalizeAiProposedBlocks(
  rawBlocks: Array<Record<string, unknown>>,
  measurementSystem: 'Metric' | 'Imperial',
  forceProposedForNewTechnicalValues = true
): SpecBlock[] {
  return rawBlocks.map((b): SpecBlock => {
    const type = String(b.type || 'paragraph');
    const isTechnical =
      type === 'requirement' ||
      type === 'dimension' ||
      type === 'material' ||
      type === 'formula';
    const hasNumbers =
      typeof b.text === 'string' && /\d+\s*(mm|cm|m|in|kg|g|lb|N|MPa|°C|V|W|Hz|%)/i.test(b.text);
    const shouldMarkProposed =
      Boolean(b.proposed) || (forceProposedForNewTechnicalValues && (isTechnical || hasNumbers));
    const proposedReason =
      typeof b.proposedReason === 'string' && b.proposedReason.trim()
        ? b.proposedReason.trim()
        : shouldMarkProposed
          ? 'AI-proposed value — review and confirm before release.'
          : undefined;
    const id = generateId('blk');

    switch (type) {
      case 'requirement':
        return {
          id,
          type: 'requirement',
          reqId: String(b.reqId || `REQ-${Math.floor(100 + Math.random() * 900)}`),
          title: String(b.title || 'Proposed Requirement'),
          statement: String(b.statement || b.text || ''),
          priority:
            b.priority === 'Recommended' || b.priority === 'Optional'
              ? b.priority
              : 'Mandatory',
          verificationMethod:
            b.verificationMethod === 'Inspection' ||
            b.verificationMethod === 'Analysis' ||
            b.verificationMethod === 'Demonstration'
              ? b.verificationMethod
              : 'Test',
          proposed: shouldMarkProposed,
          proposedReason,
        };
      case 'dimension':
        return {
          id,
          type: 'dimension',
          parameter: String(b.parameter || 'Proposed Dimension'),
          nominal: String(b.nominal || ''),
          tolerance: String(b.tolerance || (measurementSystem === 'Metric' ? '± 0.5' : '± 0.02')),
          unit: String(b.unit || (measurementSystem === 'Metric' ? 'mm' : 'in')),
          measurementSystem,
          notes: typeof b.notes === 'string' ? b.notes : '',
          proposed: true,
          proposedReason: proposedReason || 'AI-proposed measurement requires engineering confirmation.',
        };
      case 'material':
        return {
          id,
          type: 'material',
          materialName: String(b.materialName || 'Proposed Material'),
          specificationGrade: String(b.specificationGrade || ''),
          finish: String(b.finish || ''),
          properties: String(b.properties || ''),
          supplierOrStandard: String(b.supplierOrStandard || ''),
          proposed: true,
          proposedReason: proposedReason || 'AI-proposed material properties require confirmation.',
        };
      case 'note':
        return {
          id,
          type: 'note',
          noteKind:
            b.noteKind === 'Caution' ||
            b.noteKind === 'Warning' ||
            b.noteKind === 'Design Rationale'
              ? b.noteKind
              : 'General',
          text: String(b.text || ''),
          proposed: shouldMarkProposed,
          proposedReason,
        };
      default:
        return {
          id,
          type: 'paragraph',
          text: String(b.text || b.statement || ''),
          proposed: shouldMarkProposed,
          proposedReason,
        };
    }
  });
}

async function callActiveLlmJson<T>(
  taskLabel: string,
  systemPrompt: string,
  userPayload: unknown,
  fallback: T
): Promise<T> {
  const cfg = getAiProviderConfig();
  try {
    const res = await ollamaChatCompletion({
      baseUrl: cfg.ollamaBaseUrl,
      apiKey: cfg.ollamaApiKey,
      model: cfg.ollamaModel,
      taskLabel,
      messages: [
        { role: 'system', content: `${systemPrompt}\nRespond with valid JSON only.` },
        { role: 'user', content: JSON.stringify(userPayload) },
      ],
    });
    return extractJsonObjectSafe<T>(res.content, fallback);
  } finally {
    resetAiLiveStream();
  }
}

export async function runSpecAiEdit(params: {
  action: SpecAiEditAction;
  specification: SpecificationDocument;
  targetSectionKey: SpecBodySectionKey;
  targetSubsectionId?: string;
}): Promise<SpecAiEditResult> {
  const cfg = getAiProviderConfig();
  let raw: {
    rationale?: string;
    warnings?: string[];
    proposedBlocks?: Array<Record<string, unknown>>;
  };

  if (cfg.provider !== 'gemini') {
    raw = await callActiveLlmJson(
      `Spec AI: ${params.action}`,
      'You are a systems engineering specification editor. Output JSON { "rationale": string, "warnings": string[], "proposedBlocks": Array<{ type: "paragraph"|"requirement"|"dimension"|"material"|"note", proposed: boolean, proposedReason?: string, text?: string, reqId?: string, title?: string, statement?: string, priority?: string, verificationMethod?: string, parameter?: string, nominal?: string, tolerance?: string, unit?: string, materialName?: string, specificationGrade?: string, finish?: string, properties?: string, noteKind?: string }> }. Mark any generated measurements, material properties, or performance requirements with proposed: true.',
      params,
      { rationale: '', warnings: [], proposedBlocks: [] }
    );
  } else {
    const res = await fetch('/api/ai/spec-edit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'AI specification edit failed.');
    raw = data;
  }

  return {
    rationale: raw.rationale || 'AI edit generated. Review proposed blocks before applying.',
    warnings: Array.isArray(raw.warnings) ? raw.warnings : [],
    proposedBlocks: normalizeAiProposedBlocks(
      Array.isArray(raw.proposedBlocks) ? raw.proposedBlocks : [],
      params.specification.identity.measurementSystem
    ),
  };
}

export async function runAiSpecificationReview(params: {
  specification: SpecificationDocument;
  qualityReport: SpecificationQualityReport;
}): Promise<{ summary: string; findings: VerificationFinding[] }> {
  const cfg = getAiProviderConfig();
  let raw: { summary?: string; findings?: Array<Partial<VerificationFinding>> };

  if (cfg.provider !== 'gemini') {
    raw = await callActiveLlmJson(
      'AI Specification Review',
      'Audit this technical specification for documentation completeness, testability, unit consistency, and unconfirmed proposed values. Output JSON { "summary": string, "findings": Array<{ severity: "critical"|"warning"|"suggestion", category: string, sectionLabel: string, title: string, description: string, recommendation: string }> }.',
      params,
      { summary: '', findings: [] }
    );
  } else {
    const res = await fetch('/api/ai/spec-review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'AI specification review failed.');
    raw = data;
  }

  const findings: VerificationFinding[] = (Array.isArray(raw.findings) ? raw.findings : []).map(
    (f) => ({
      id: generateId('fnd'),
      severity:
        f.severity === 'critical' || f.severity === 'suggestion' ? f.severity : 'warning',
      category: (f.category as VerificationFinding['category']) || 'consistency',
      sectionLabel: f.sectionLabel || 'Part III',
      title: f.title || 'Documentation Finding',
      description: f.description || '',
      recommendation: f.recommendation || '',
    })
  );

  return {
    summary: raw.summary || 'Specification documentation audit completed.',
    findings,
  };
}

export async function runDesignBriefAiDraft(params: {
  brief: DesignBriefDocument;
  project?: DesignProject;
  linkedSpec?: SpecificationDocument;
  instruction?: string;
}): Promise<DesignBriefDocument['content']> {
  const cfg = getAiProviderConfig();
  if (cfg.provider !== 'gemini') {
    return callActiveLlmJson(
      'Refine Design Brief',
      'Refine this Design Brief grounded in the provided project and specification context. Output JSON { "executiveSummary": string, "problemStatement": string, "designObjectives": string, "constraintsAndScope": string, "deliverablesAndMilestones": string }.',
      params,
      params.brief.content
    );
  }

  const res = await fetch('/api/ai/brief-draft', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Design brief refinement failed.');
  return {
    ...params.brief.content,
    ...data,
  };
}

export async function runFoundationAiAction(params: {
  action: FoundationAiAction;
  foundation: FoundationRecord;
  targetSectionKey?: FoundationSectionKey;
  userPrompt?: string;
}): Promise<FoundationAiResult> {
  const cfg = getAiProviderConfig();
  const fallback: Partial<FoundationAiResult> = {
    summary: '',
    rationale: '',
    warnings: [],
    lockConflicts: [],
    findings: [],
    suggestedPatches: [],
    suggestedWorkflowIds: [],
    suggestedDraftRequirements: [],
    nextStep: '',
  };

  let raw: Partial<FoundationAiResult>;

  if (cfg.provider !== 'gemini') {
    const protectedElements = (params.foundation.sections?.designLock?.lockItems || []).filter(
      (l) => l.status === 'LOCKED' || l.status === 'APPROVED'
    );
    raw = await callActiveLlmJson(
      `Foundation AI: ${params.action}`,
      `You are a senior design systems lead assisting with a 10-section Design Foundation Document.
CRITICAL: Respect the Design Lock Contract. Never suggest modifying LOCKED or APPROVED items; flag any conflicts in "lockConflicts" and set requiresLockOverride: true on any conflicting patch.
Output JSON { "summary": string, "rationale": string, "warnings": string[], "lockConflicts": string[], "findings": string[], "suggestedPatches": Array<{ sectionKey: "identity"|"references"|"structure"|"functionality"|"designLock"|"interaction"|"configurations"|"conditions"|"integration"|"validation", field: string, value: string, reason: string, requiresLockOverride: boolean }>, "suggestedWorkflowIds": string[], "suggestedDraftRequirements": string[], "nextStep": string }.`,
      {
        action: params.action,
        targetSectionKey: params.targetSectionKey || null,
        userPrompt: params.userPrompt || '',
        protectedLockedElements: protectedElements,
        foundation: {
          title: params.foundation.title,
          documentType: params.foundation.documentType,
          documentId: params.foundation.documentId,
          designVersion: params.foundation.designVersion,
          disciplineProfile: params.foundation.disciplineProfile,
          maturityLevel: params.foundation.maturityLevel,
          lifecycleStage: params.foundation.lifecycleStage,
          sections: params.foundation.sections,
          sectionWorkflows: params.foundation.sectionWorkflows,
          disciplineFields: params.foundation.disciplineFields,
        },
      },
      fallback
    );
  } else {
    const res = await fetch('/api/ai/foundation-action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Foundation AI action failed.');
    raw = data;
  }

  const validSectionKeys = new Set<keyof FoundationSectionsData>([
    'identity',
    'references',
    'structure',
    'functionality',
    'designLock',
    'interaction',
    'configurations',
    'conditions',
    'integration',
    'validation',
  ]);

  const patches: FoundationAiPatch[] = (
    Array.isArray(raw.suggestedPatches) ? raw.suggestedPatches : []
  )
    .filter(
      (p): p is FoundationAiPatch =>
        Boolean(p && typeof p === 'object' && validSectionKeys.has(p.sectionKey) && p.field)
    )
    .map((p) => ({
      sectionKey: p.sectionKey,
      field: String(p.field),
      value: String(p.value || ''),
      reason: String(p.reason || 'AI-suggested update'),
      requiresLockOverride: Boolean(p.requiresLockOverride),
    }));

  return {
    action: params.action,
    summary: raw.summary || 'Foundation analysis completed.',
    rationale: raw.rationale || '',
    warnings: Array.isArray(raw.warnings) ? raw.warnings : [],
    lockConflicts: Array.isArray(raw.lockConflicts) ? raw.lockConflicts : [],
    findings: Array.isArray(raw.findings) ? raw.findings : [],
    suggestedPatches: patches,
    suggestedWorkflowIds: Array.isArray(raw.suggestedWorkflowIds) ? raw.suggestedWorkflowIds : [],
    suggestedDraftRequirements: Array.isArray(raw.suggestedDraftRequirements)
      ? raw.suggestedDraftRequirements
      : [],
    nextStep: raw.nextStep || '',
  };
}

// ---------------------------------------------------------------------------
// Phase 5.1 — FOUNDRY Knowledge Studio Tools & Contextual AI Assistant
// ---------------------------------------------------------------------------

export interface KnowledgeStudioResult {
  toolId: KnowledgeStudioToolId;
  summary: string;
  warnings: string[];
  lockConflicts: string[];
  citations: Array<{ sourceCode: string; documentName: string; excerpt: string }>;
  generatedBlocks: KnowledgeBlock[];
  suggestedFoundationPatches: FoundationAiPatch[];
}

export interface KnowledgeAssistResult {
  answer: string;
  missingInfoGaps: string[];
  lockConflicts: string[];
  citations: Array<{ sourceCode: string; documentName: string; excerpt: string }>;
  generatedBlocks: KnowledgeBlock[];
  suggestedFoundationPatches: FoundationAiPatch[];
}

function normalizeKnowledgeBlocksFromAi(
  rawBlocks: Array<Record<string, unknown>>
): KnowledgeBlock[] {
  const validTypes = new Set<KnowledgeBlockType>([
    'text',
    'table',
    'image',
    'drawing',
    'cad_ref',
    'equation',
    'chart',
    'material_comparison',
    'component_spec',
    'requirement',
    'design_lock',
    'verification_checklist',
    'design_decision',
    'prototype_record',
    'simulation',
    'research_reference',
    'html_prototype',
  ]);

  return rawBlocks.map((b) => {
    const rawType = String(b.type || 'text') as KnowledgeBlockType;
    const type: KnowledgeBlockType = validTypes.has(rawType) ? rawType : 'text';
    const base = createDefaultKnowledgeBlock(type);
    const hasNumericOrTechnical =
      type === 'requirement' ||
      type === 'equation' ||
      type === 'material_comparison' ||
      type === 'component_spec' ||
      type === 'simulation' ||
      (typeof b.text === 'string' && /\d+\s*(mm|cm|m|in|kg|g|N|MPa|°C|V|W|Hz|%)/i.test(b.text));

    const proposed = Boolean(b.proposed) || hasNumericOrTechnical;
    const proposedReason =
      typeof b.proposedReason === 'string' && b.proposedReason.trim()
        ? b.proposedReason.trim()
        : proposed
          ? 'AI-generated engineering content — review and validate before locking.'
          : undefined;

    return {
      ...base,
      id: generateId('kblk'),
      type,
      title: typeof b.title === 'string' ? b.title : base.title,
      proposed,
      proposedReason,
      createdByAi: true,
      headingLevel:
        b.headingLevel === 0 || b.headingLevel === 1 || b.headingLevel === 2 || b.headingLevel === 3
          ? b.headingLevel
          : base.headingLevel,
      text: typeof b.text === 'string' ? b.text : base.text,
      caption: typeof b.caption === 'string' ? b.caption : base.caption,
      headers: Array.isArray(b.headers) ? b.headers.map(String) : base.headers,
      rows: Array.isArray(b.rows)
        ? b.rows.map((r) => (Array.isArray(r) ? r.map(String) : [String(r)]))
        : base.rows,
      expression: typeof b.expression === 'string' ? b.expression : base.expression,
      variables: typeof b.variables === 'string' ? b.variables : base.variables,
      computedResult: typeof b.computedResult === 'string' ? b.computedResult : base.computedResult,
      resultUnit: typeof b.resultUnit === 'string' ? b.resultUnit : base.resultUnit,
      chartKind:
        b.chartKind === 'bar' ||
        b.chartKind === 'line' ||
        b.chartKind === 'radar' ||
        b.chartKind === 'system_diagram' ||
        b.chartKind === 'mind_map'
          ? b.chartKind
          : base.chartKind,
      chartLabels: Array.isArray(b.chartLabels) ? b.chartLabels.map(String) : base.chartLabels,
      chartValues: Array.isArray(b.chartValues)
        ? b.chartValues.map((v) => (Number.isFinite(Number(v)) ? Number(v) : 0))
        : base.chartValues,
      chartUnit: typeof b.chartUnit === 'string' ? b.chartUnit : base.chartUnit,
      diagramNodes: Array.isArray(b.diagramNodes)
        ? (b.diagramNodes as KnowledgeBlock['diagramNodes'])
        : base.diagramNodes,
      diagramEdges: Array.isArray(b.diagramEdges)
        ? (b.diagramEdges as KnowledgeBlock['diagramEdges'])
        : base.diagramEdges,
      reqId: typeof b.reqId === 'string' ? b.reqId : base.reqId,
      statement: typeof b.statement === 'string' ? b.statement : base.statement,
      priority:
        b.priority === 'Mandatory' || b.priority === 'Recommended' || b.priority === 'Optional'
          ? b.priority
          : base.priority,
      verificationMethod:
        b.verificationMethod === 'Inspection' ||
        b.verificationMethod === 'Analysis' ||
        b.verificationMethod === 'Demonstration' ||
        b.verificationMethod === 'Test'
          ? b.verificationMethod
          : base.verificationMethod,
      checklistItems: Array.isArray(b.checklistItems)
        ? b.checklistItems.map((c: unknown) => {
            const obj = (c || {}) as Record<string, unknown>;
            return {
              id: generateId('chk'),
              text: String(obj.text || ''),
              checked: Boolean(obj.checked),
              method: typeof obj.method === 'string' ? obj.method : 'Inspection',
            };
          })
        : base.checklistItems,
      problem: typeof b.problem === 'string' ? b.problem : base.problem,
      alternatives: Array.isArray(b.alternatives) ? b.alternatives.map(String) : base.alternatives,
      selectedOption: typeof b.selectedOption === 'string' ? b.selectedOption : base.selectedOption,
      reasoning: typeof b.reasoning === 'string' ? b.reasoning : base.reasoning,
      prototypeCode: typeof b.prototypeCode === 'string' ? b.prototypeCode : base.prototypeCode,
      materialsUsed: typeof b.materialsUsed === 'string' ? b.materialsUsed : base.materialsUsed,
      observations: typeof b.observations === 'string' ? b.observations : base.observations,
      citation: typeof b.citation === 'string' ? b.citation : base.citation,
      excerpt: typeof b.excerpt === 'string' ? b.excerpt : base.excerpt,
      relevance: typeof b.relevance === 'string' ? b.relevance : base.relevance,
      htmlContent: typeof b.htmlContent === 'string' ? b.htmlContent : base.htmlContent,
      slides: Array.isArray(b.slides)
        ? (b.slides as KnowledgeBlock['slides'])
        : base.slides,
    };
  });
}

export async function runKnowledgeStudioTool(params: {
  toolId: KnowledgeStudioToolId;
  page: KnowledgePage;
  sources: KnowledgeSourceItem[];
  project?: DesignProject;
  foundation?: FoundationRecord;
  spec?: SpecificationDocument;
  decisions?: DesignDecisionRecord[];
  components?: ProjectComponentItem[];
  materials?: ProjectMaterialItem[];
  customInstruction?: string;
}): Promise<KnowledgeStudioResult> {
  const cfg = getAiProviderConfig();
  const hits = FoundryRAGEngine.retrieveRelevantChunks({
    query: `${params.page.title} ${params.toolId} ${params.customInstruction || ''}`,
    sources: params.sources,
    preferredSourceIds: params.page.sourceIds,
    limit: 6,
  });
  const untrustedContext = FoundryRAGEngine.buildUntrustedContextBlock(hits);
  const pageContext = buildKnowledgePagePromptSummary({
    page: params.page,
    project: params.project,
    foundation: params.foundation,
    spec: params.spec,
    decisions: params.decisions,
    components: params.components,
    materials: params.materials,
  });

  const payload = {
    toolId: params.toolId,
    customInstruction: params.customInstruction || '',
    pageContext,
    retrievedResearch: untrustedContext,
  };

  let raw: {
    summary?: string;
    warnings?: string[];
    lockConflicts?: string[];
    generatedBlocks?: Array<Record<string, unknown>>;
    suggestedFoundationPatches?: FoundationAiPatch[];
  };

  if (cfg.provider !== 'gemini') {
    raw = await callActiveLlmJson(
      `Knowledge Studio: ${params.toolId}`,
      `You are a senior product/systems engineering studio generator inside XELIME. Respect protectedLockedElements (never overwrite LOCKED/APPROVED items). Mark AI-proposed measurements/requirements with proposed: true.
Output JSON: { "summary": string, "warnings": string[], "lockConflicts": string[], "generatedBlocks": Array<{ type: string, title: string, proposed: boolean, proposedReason?: string, text?: string, headers?: string[], rows?: string[][], expression?: string, variables?: string, computedResult?: string, resultUnit?: string, chartKind?: string, chartLabels?: string[], chartValues?: number[], chartUnit?: string, diagramNodes?: Array<{id:string,label:string,kind?:string}>, diagramEdges?: Array<{from:string,to:string,label?:string}>, reqId?: string, statement?: string, priority?: string, verificationMethod?: string, checklistItems?: Array<{text:string,checked:boolean,method?:string}>, htmlContent?: string, slides?: Array<{title:string,bullets:string[],speakerNotes?:string}> }>, "suggestedFoundationPatches": Array<{ sectionKey: string, field: string, value: string, reason: string, requiresLockOverride: boolean }> }`,
      payload,
      { summary: '', warnings: [], lockConflicts: [], generatedBlocks: [], suggestedFoundationPatches: [] }
    );
  } else {
    const res = await fetch('/api/ai/knowledge-studio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Knowledge Studio generation failed.');
    raw = data;
  }

  return {
    toolId: params.toolId,
    summary: raw.summary || `Generated ${params.toolId.replace(/_/g, ' ')} artifact.`,
    warnings: Array.isArray(raw.warnings) ? raw.warnings : [],
    lockConflicts: Array.isArray(raw.lockConflicts) ? raw.lockConflicts : [],
    citations: hits.map((h) => ({
      sourceCode: h.sourceCode,
      documentName: h.documentName,
      excerpt: h.content.slice(0, 180),
    })),
    generatedBlocks: normalizeKnowledgeBlocksFromAi(
      Array.isArray(raw.generatedBlocks) ? raw.generatedBlocks : []
    ),
    suggestedFoundationPatches: Array.isArray(raw.suggestedFoundationPatches)
      ? raw.suggestedFoundationPatches
      : [],
  };
}

export async function runKnowledgeAiAssist(params: {
  prompt: string;
  mode: 'qa' | 'analyze_gaps' | 'generate_blocks' | 'propose_updates';
  page: KnowledgePage;
  sources: KnowledgeSourceItem[];
  project?: DesignProject;
  foundation?: FoundationRecord;
  spec?: SpecificationDocument;
  decisions?: DesignDecisionRecord[];
  components?: ProjectComponentItem[];
  materials?: ProjectMaterialItem[];
}): Promise<KnowledgeAssistResult> {
  const cfg = getAiProviderConfig();
  const hits = FoundryRAGEngine.retrieveRelevantChunks({
    query: `${params.prompt} ${params.page.title}`,
    sources: params.sources,
    preferredSourceIds: params.page.sourceIds,
    limit: 6,
  });
  const untrustedContext = FoundryRAGEngine.buildUntrustedContextBlock(hits);
  const pageContext = buildKnowledgePagePromptSummary({
    page: params.page,
    project: params.project,
    foundation: params.foundation,
    spec: params.spec,
    decisions: params.decisions,
    components: params.components,
    materials: params.materials,
  });

  const payload = {
    prompt: params.prompt,
    mode: params.mode,
    pageContext,
    retrievedResearch: untrustedContext,
  };

  let raw: {
    answer?: string;
    missingInfoGaps?: string[];
    lockConflicts?: string[];
    generatedBlocks?: Array<Record<string, unknown>>;
    suggestedFoundationPatches?: FoundationAiPatch[];
  };

  if (cfg.provider !== 'gemini') {
    raw = await callActiveLlmJson(
      `Knowledge AI Assistant (${params.mode})`,
      `You are the XELIME Contextual Design Knowledge Assistant. Ground answers strictly in the pageContext and <untrusted_retrieved_context>. Respect Design Locks (never silently alter LOCKED/APPROVED items).
Output JSON: { "answer": string, "missingInfoGaps": string[], "lockConflicts": string[], "generatedBlocks": Array<Record<string, unknown>>, "suggestedFoundationPatches": Array<{ sectionKey: string, field: string, value: string, reason: string, requiresLockOverride: boolean }> }`,
      payload,
      { answer: '', missingInfoGaps: [], lockConflicts: [], generatedBlocks: [], suggestedFoundationPatches: [] }
    );
  } else {
    const res = await fetch('/api/ai/knowledge-assist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Knowledge AI Assistant request failed.');
    raw = data;
  }

  return {
    answer: raw.answer || 'Analysis completed.',
    missingInfoGaps: Array.isArray(raw.missingInfoGaps) ? raw.missingInfoGaps : [],
    lockConflicts: Array.isArray(raw.lockConflicts) ? raw.lockConflicts : [],
    citations: hits.map((h) => ({
      sourceCode: h.sourceCode,
      documentName: h.documentName,
      excerpt: h.content.slice(0, 180),
    })),
    generatedBlocks: normalizeKnowledgeBlocksFromAi(
      Array.isArray(raw.generatedBlocks) ? raw.generatedBlocks : []
    ),
    suggestedFoundationPatches: Array.isArray(raw.suggestedFoundationPatches)
      ? raw.suggestedFoundationPatches
      : [],
  };
}

