import {
  QualityCategoryResult,
  SpecBlock,
  SpecBodySection,
  SpecSubsection,
  SpecificationDocument,
  SpecificationQualityReport,
} from '../types/spec';

export const COMPLETENESS_DISCLAIMER =
  'This score evaluates documentation completeness and structural consistency only. It does not evaluate engineering safety, regulatory compliance, or actual product performance.';

export function collectBlocksFromSubsection(sub: SpecSubsection): SpecBlock[] {
  const nested = sub.children.flatMap((c) => collectBlocksFromSubsection(c));
  return [...sub.blocks, ...nested];
}

export function collectAllBodyBlocks(doc: SpecificationDocument): SpecBlock[] {
  return doc.part3.sections
    .filter((s) => s.enabled)
    .flatMap((s) => s.subsections.flatMap((sub) => collectBlocksFromSubsection(sub)));
}

export function countProposedBlocks(doc: SpecificationDocument): number {
  const bodyBlocks = collectAllBodyBlocks(doc);
  const part4Blocks = doc.part4.blocks || [];
  const proposedEntries = (doc.part4.specSheetEntries || []).filter((e) => e.proposed).length;
  return (
    bodyBlocks.filter((b) => b.proposed).length +
    part4Blocks.filter((b) => b.proposed).length +
    proposedEntries
  );
}

export function hasMeaningfulBlockContent(block: SpecBlock): boolean {
  switch (block.type) {
    case 'heading':
    case 'paragraph':
    case 'note':
      return block.text.trim().length > 0;
    case 'requirement':
      return block.statement.trim().length > 0 || block.title.trim().length > 0;
    case 'table':
      return block.rows.some((r) => r.some((c) => c.trim().length > 0));
    case 'image':
      return block.url.trim().length > 0 || block.caption.trim().length > 0;
    case 'drawing':
      return block.drawingNumber.trim().length > 0 || block.title.trim().length > 0;
    case 'dimension':
      return block.parameter.trim().length > 0 && block.nominal.trim().length > 0;
    case 'material':
      return block.materialName.trim().length > 0;
    case 'formula':
      return block.expression.trim().length > 0;
    case 'checklist':
      return block.items.length > 0;
    case 'page_break':
      return true;
  }
}

function getSectionContentText(section?: SpecBodySection): string {
  if (!section || !section.enabled) return '';
  return section.subsections
    .flatMap((sub) => collectBlocksFromSubsection(sub))
    .map((b) => {
      switch (b.type) {
        case 'heading':
        case 'paragraph':
        case 'note':
          return b.text;
        case 'requirement':
          return `${b.reqId} ${b.title} ${b.statement}`;
        case 'table':
          return `${b.caption} ${b.headers.join(' ')} ${b.rows.flat().join(' ')}`;
        case 'dimension':
          return `${b.parameter} ${b.nominal} ${b.tolerance} ${b.unit}`;
        case 'material':
          return `${b.materialName} ${b.specificationGrade} ${b.properties}`;
        case 'formula':
          return `${b.label} ${b.expression}`;
        case 'drawing':
          return `${b.drawingNumber} ${b.title} ${b.notes}`;
        case 'image':
          return `${b.caption} ${b.alt}`;
        case 'checklist':
          return `${b.title} ${b.items.map((i) => i.text).join(' ')}`;
        case 'page_break':
          return '';
      }
    })
    .join(' ')
    .trim();
}

export function evaluateSpecificationQuality(
  doc: SpecificationDocument
): SpecificationQualityReport {
  const categories: QualityCategoryResult[] = [];
  const proposedCount = countProposedBlocks(doc);

  // 1. Document Identification (10%)
  {
    const maxScore = 10;
    let score = maxScore;
    const checksPassed: string[] = [];
    const deductions: QualityCategoryResult['deductions'] = [];

    const requiredMeta: Array<[string, string]> = [
      ['Organization', doc.identity.organization],
      ['Designer', doc.identity.designer],
      ['Project Name', doc.identity.projectName],
      ['Project ID', doc.identity.projectId],
      ['Document ID', doc.identity.documentId],
      ['Revision', doc.identity.documentRevision],
    ];
    const missing = requiredMeta.filter(([, val]) => !val?.trim()).map(([label]) => label);
    if (missing.length === 0) {
      checksPassed.push('All primary project & document identification metadata fields are populated.');
    } else {
      const pts = Math.min(6, missing.length * 1.5);
      score -= pts;
      deductions.push({
        reason: `Missing identification metadata: ${missing.join(', ')}.`,
        pointsDeducted: Math.round(pts * 10) / 10,
        recommendation: 'Complete Part I and Project Identity fields for traceability.',
      });
    }

    if (doc.part2.revisionLog.length > 0 && doc.part1.abstract.trim().length > 20) {
      checksPassed.push('Part I abstract and Part II revision log baseline are present.');
    } else {
      score -= 2;
      deductions.push({
        reason: 'Cover abstract or Part II revision history entry is missing or brief.',
        pointsDeducted: 2,
        recommendation: 'Add a concise executive abstract in Part I and initial revision row in Part II.',
      });
    }

    categories.push({
      key: 'document_identification',
      label: 'Document Identification',
      weightPercent: 10,
      score: Math.max(0, Math.round(score)),
      maxScore,
      component: 'Parts I & II Metadata / Revision Control',
      checksPassed,
      deductions,
    });
  }

  // 2. Scope Definition (15%)
  {
    const maxScore = 15;
    let score = maxScore;
    const checksPassed: string[] = [];
    const deductions: QualityCategoryResult['deductions'] = [];
    const scopeSec = doc.part3.sections.find((s) => s.key === 'scope');
    const scopeText = getSectionContentText(scopeSec);

    if (scopeText.length >= 120) {
      checksPassed.push('Section 1.0 Scope defines clear product boundaries and applicability.');
    } else if (scopeText.length > 0) {
      score -= 6;
      deductions.push({
        reason: 'Section 1.0 Scope is brief (under 120 characters).',
        pointsDeducted: 6,
        recommendation: 'Expand purpose, operational environment, and system boundaries.',
      });
    } else {
      score -= 15;
      deductions.push({
        reason: 'Section 1.0 Scope has no documented content.',
        pointsDeducted: 15,
        recommendation: 'Use "Develop Scope" or author Section 1.1 subsections.',
      });
    }

    categories.push({
      key: 'scope_definition',
      label: 'Scope Definition',
      weightPercent: 15,
      score: Math.max(0, Math.round(score)),
      maxScore,
      component: 'Section 1.0 Scope',
      checksPassed,
      deductions,
    });
  }

  // 3. Applicable Documents (10%)
  {
    const maxScore = 10;
    let score = maxScore;
    const checksPassed: string[] = [];
    const deductions: QualityCategoryResult['deductions'] = [];
    const docsSec = doc.part3.sections.find((s) => s.key === 'applicable_documents');
    const docsText = getSectionContentText(docsSec);

    if (docsText.length >= 30) {
      checksPassed.push('Section 2.0 Applicable Documents lists referenced standards or drawings.');
    } else {
      score -= 10;
      deductions.push({
        reason: 'No referenced standards or drawings documented in Section 2.0.',
        pointsDeducted: 10,
        recommendation: 'List applicable ISO, ASTM, IEC, or internal drawing references.',
      });
    }

    categories.push({
      key: 'applicable_documents',
      label: 'Applicable Documents',
      weightPercent: 10,
      score: Math.max(0, Math.round(score)),
      maxScore,
      component: 'Section 2.0 Applicable Documents',
      checksPassed,
      deductions,
    });
  }

  // 4. Technical Requirements (25%)
  {
    const maxScore = 25;
    let score = maxScore;
    const checksPassed: string[] = [];
    const deductions: QualityCategoryResult['deductions'] = [];
    const reqSec = doc.part3.sections.find((s) => s.key === 'requirements');
    const reqBlocks = reqSec
      ? reqSec.subsections.flatMap((s) => collectBlocksFromSubsection(s)).filter(hasMeaningfulBlockContent)
      : [];

    if (reqBlocks.length >= 3) {
      checksPassed.push(`Section 3.0 contains ${reqBlocks.length} structured requirement/technical blocks.`);
    } else if (reqBlocks.length > 0) {
      score -= 10;
      deductions.push({
        reason: `Only ${reqBlocks.length} technical block(s) defined in Section 3.0 Requirements.`,
        pointsDeducted: 10,
        recommendation: 'Add Requirement, Dimension, Material, or Table blocks covering key interfaces.',
      });
    } else {
      score -= 25;
      deductions.push({
        reason: 'Section 3.0 Requirements is empty.',
        pointsDeducted: 25,
        recommendation: 'Document measurable functional, dimensional, and material requirements.',
      });
    }

    const reqProposed = reqBlocks.filter((b) => b.proposed).length;
    if (reqProposed > 0) {
      score -= Math.min(5, reqProposed * 2);
      deductions.push({
        reason: `${reqProposed} requirement/technical block(s) still marked as AI-proposed.`,
        pointsDeducted: Math.min(5, reqProposed * 2),
        recommendation: 'Review and explicitly Confirm or edit all proposed values.',
      });
    } else if (reqBlocks.length > 0) {
      checksPassed.push('All technical requirement values are user-confirmed.');
    }

    categories.push({
      key: 'technical_requirements',
      label: 'Technical Requirements',
      weightPercent: 25,
      score: Math.max(0, Math.round(score)),
      maxScore,
      component: 'Section 3.0 Requirements',
      checksPassed,
      deductions,
    });
  }

  // 5. Verification Definition (20%)
  {
    const maxScore = 20;
    let score = maxScore;
    const checksPassed: string[] = [];
    const deductions: QualityCategoryResult['deductions'] = [];
    const verSec = doc.part3.sections.find((s) => s.key === 'verification');
    const verBlocks = verSec
      ? verSec.subsections.flatMap((s) => collectBlocksFromSubsection(s)).filter(hasMeaningfulBlockContent)
      : [];

    if (verBlocks.length >= 1 && getSectionContentText(verSec).length >= 50) {
      checksPassed.push('Section 4.0 Verification defines inspection, test, or qualification protocols.');
    } else if (verBlocks.length > 0) {
      score -= 8;
      deductions.push({
        reason: 'Verification criteria are minimal and lack detailed test methods or acceptance gates.',
        pointsDeducted: 8,
        recommendation: 'Add a verification matrix table or checklist mapping methods to requirements.',
      });
    } else {
      score -= 20;
      deductions.push({
        reason: 'Section 4.0 Verification has no documented test or inspection protocols.',
        pointsDeducted: 20,
        recommendation: 'Define verification methods (Inspection, Analysis, Demonstration, Test).',
      });
    }

    categories.push({
      key: 'verification_definition',
      label: 'Verification Definition',
      weightPercent: 20,
      score: Math.max(0, Math.round(score)),
      maxScore,
      component: 'Section 4.0 Verification',
      checksPassed,
      deductions,
    });
  }

  // 6. Packaging Requirements (5%)
  {
    const maxScore = 5;
    let score = maxScore;
    const checksPassed: string[] = [];
    const deductions: QualityCategoryResult['deductions'] = [];
    const pkgSec = doc.part3.sections.find((s) => s.key === 'packaging');
    if (getSectionContentText(pkgSec).length >= 25) {
      checksPassed.push('Section 5.0 Packaging specifies handling, preservation, and labeling.');
    } else {
      score -= 5;
      deductions.push({
        reason: 'Section 5.0 Packaging is missing or incomplete.',
        pointsDeducted: 5,
        recommendation: 'Specify protective packaging, unit labeling, or mark not applicable.',
      });
    }
    categories.push({
      key: 'packaging_requirements',
      label: 'Packaging Requirements',
      weightPercent: 5,
      score: Math.max(0, Math.round(score)),
      maxScore,
      component: 'Section 5.0 Packaging',
      checksPassed,
      deductions,
    });
  }

  // 7. Technical Notes (5%)
  {
    const maxScore = 5;
    let score = maxScore;
    const checksPassed: string[] = [];
    const deductions: QualityCategoryResult['deductions'] = [];
    const notesSec = doc.part3.sections.find((s) => s.key === 'notes');
    if (getSectionContentText(notesSec).length >= 20) {
      checksPassed.push('Section 6.0 Notes provides design context, definitions, or ordering guidance.');
    } else {
      score -= 5;
      deductions.push({
        reason: 'Section 6.0 Notes is empty or minimal.',
        pointsDeducted: 5,
        recommendation: 'Document design rationale, assumptions, or definitions in Section 6.0.',
      });
    }
    categories.push({
      key: 'technical_notes',
      label: 'Technical Notes',
      weightPercent: 5,
      score: Math.max(0, Math.round(score)),
      maxScore,
      component: 'Section 6.0 Notes',
      checksPassed,
      deductions,
    });
  }

  // 8. Formatting and Consistency (10%)
  {
    const maxScore = 10;
    let score = maxScore;
    const checksPassed: string[] = [];
    const deductions: QualityCategoryResult['deductions'] = [];

    const hasPart4Content =
      doc.part4.specSheetEntries.some((e) => e.specification.trim().length > 0) ||
      doc.part4.blocks.some(hasMeaningfulBlockContent);

    if (hasPart4Content) {
      checksPassed.push('Part IV Specification Sheet & Drawing Block contains consolidated data.');
    } else {
      score -= 5;
      deductions.push({
        reason: 'Part IV Specification Sheet values are unpopulated.',
        pointsDeducted: 5,
        recommendation: 'Complete Part IV Specification Sheet rows and engineering drawing title block.',
      });
    }

    if (proposedCount > 0) {
      score -= 3;
      deductions.push({
        reason: `${proposedCount} total AI-proposed block(s) across the document awaiting human confirmation.`,
        pointsDeducted: 3,
        recommendation: 'Confirm or revise all [PROPOSED] items prior to formal release.',
      });
    } else {
      checksPassed.push('Consistent measurement system and zero unconfirmed AI-proposed values.');
    }

    categories.push({
      key: 'formatting_consistency',
      label: 'Formatting & Consistency',
      weightPercent: 10,
      score: Math.max(0, Math.round(score)),
      maxScore,
      component: 'Part IV Spec Sheet & Document Consistency',
      checksPassed,
      deductions,
    });
  }

  const totalScore = categories.reduce((sum, c) => sum + c.score, 0);
  const maxScore = categories.reduce((sum, c) => sum + c.maxScore, 0);

  return {
    specId: doc.id,
    specName: doc.name,
    disciplineProfile: doc.disciplineProfile,
    totalScore,
    maxScore,
    proposedBlockCount: proposedCount,
    disclaimer: COMPLETENESS_DISCLAIMER,
    categories,
    evaluatedAt: new Date().toISOString(),
  };
}
