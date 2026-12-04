import {
  DesignDecisionRecord,
  DesignProject,
  FoundationRecord,
  ProjectAssetItem,
  ProjectComponentItem,
  ProjectMaterialItem,
  SpecificationDocument,
} from '../types/spec';

export interface AiContextPackage {
  projectContext: {
    projectId: string;
    projectName: string;
    discipline: string;
    version: string;
    revision: string;
    maturity: string;
    status: string;
  };
  foundationSummary?: {
    title: string;
    documentId: string;
    purpose: string;
    lockedElementsCount: number;
  };
  specificationSummary?: {
    name: string;
    documentId: string;
    requirementCount: number;
  };
  relevantDecisions: Array<{ title: string; selectedOption: string; reasoning: string }>;
  relevantReferences: Array<{ title: string; type: string; role: string }>;
  estimatedTokenCount: number;
}

export function buildAiContextPackage(params: {
  project: DesignProject;
  foundation?: FoundationRecord;
  specification?: SpecificationDocument;
  decisions: DesignDecisionRecord[];
  assets: ProjectAssetItem[];
  options?: {
    includeFoundation?: boolean;
    includeSpecification?: boolean;
    includeDesignLocks?: boolean;
    includeReferences?: boolean;
    includeDecisions?: boolean;
  };
}): AiContextPackage {
  const opts = {
    includeFoundation: true,
    includeSpecification: true,
    includeDesignLocks: true,
    includeReferences: true,
    includeDecisions: true,
    ...params.options,
  };

  const fnd = opts.includeFoundation ? params.foundation : undefined;
  const spec = opts.includeSpecification ? params.specification : undefined;

  const lockedCount = fnd?.sections?.designLock?.lockItems?.length || 0;
  const reqCount = spec?.part3?.sections.reduce(
    (acc, s) => acc + s.subsections.reduce((a, sub) => a + sub.blocks.filter((b) => b.type === 'requirement').length, 0),
    0
  ) || 0;

  const decisions = opts.includeDecisions
    ? params.decisions
        .filter((d) => d.projectId === params.project.id || !d.projectId)
        .map((d) => ({
          title: d.title,
          selectedOption: d.selectedOption,
          reasoning: d.reasoning,
        }))
    : [];

  const references = opts.includeReferences
    ? params.assets
        .filter((a) => a.projectId === params.project.id || !a.projectId)
        .map((a) => ({
          title: a.filename,
          type: a.category,
          role: a.revision,
        }))
    : [];

  const rawString = JSON.stringify({
    project: params.project,
    foundation: fnd,
    specification: spec,
    decisions,
    references,
  });

  return {
    projectContext: {
      projectId: params.project.projectId,
      projectName: params.project.projectName,
      discipline: params.project.disciplineProfile,
      version: params.project.designVersion,
      revision: params.project.designRevision || 'Rev A',
      maturity: params.project.maturity || 'D3',
      status: params.project.status,
    },
    foundationSummary: fnd
      ? {
          title: fnd.title,
          documentId: fnd.documentId || 'XEL-FDN',
          purpose: fnd.sections?.identity.purpose || '',
          lockedElementsCount: lockedCount,
        }
      : undefined,
    specificationSummary: spec
      ? {
          name: spec.name,
          documentId: spec.identity.documentId,
          requirementCount: reqCount,
        }
      : undefined,
    relevantDecisions: decisions,
    relevantReferences: references,
    estimatedTokenCount: Math.round(rawString.length / 4),
  };
}
