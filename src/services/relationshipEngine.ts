import {
  DesignDecisionRecord,
  DesignProject,
  FoundationRecord,
  ProjectAssetItem,
  ProjectComponentItem,
  ProjectMaterialItem,
  ProjectRelationshipItem,
  ProjectRelationshipType,
  SpecificationDocument,
} from '../types/spec';
import { generateId } from '../data/defaultSpecData';

export interface ChangeImpactReport {
  entityId: string;
  entityName: string;
  entityType: string;
  affectedEntities: Array<{
    id: string;
    type: string;
    name: string;
    relationship: ProjectRelationshipType;
    requiredAction: string;
  }>;
}

export function analyzeChangeImpact(params: {
  changedEntityId: string;
  changedEntityType: 'material' | 'component' | 'foundation' | 'specification' | 'decision';
  changedEntityName: string;
  components: ProjectComponentItem[];
  materials: ProjectMaterialItem[];
  specifications: SpecificationDocument[];
  foundations: FoundationRecord[];
  decisions: DesignDecisionRecord[];
  relationships: ProjectRelationshipItem[];
}): ChangeImpactReport {
  const affected: ChangeImpactReport['affectedEntities'] = [];
  const { changedEntityId, changedEntityType, changedEntityName } = params;

  if (changedEntityType === 'material') {
    // Find components using this material
    params.components
      .filter((c) => c.materialId === changedEntityId)
      .forEach((comp) => {
        affected.push({
          id: comp.id,
          type: 'component',
          name: comp.name,
          relationship: 'depends_on',
          requiredAction: `Review component ${comp.name} structural and thermal specifications for new material properties.`,
        });
      });
    // Find related specifications
    params.specifications.forEach((spec) => {
      affected.push({
        id: spec.id,
        type: 'specification',
        name: spec.name,
        relationship: 'affected_by',
        requiredAction: `Verify material specification and requirement clauses referencing ${changedEntityName}.`,
      });
    });
  } else if (changedEntityType === 'component') {
    params.foundations.forEach((fnd) => {
      affected.push({
        id: fnd.id,
        type: 'foundation',
        name: fnd.title,
        relationship: 'restricted_by',
        requiredAction: `Audit Section 03 Design Structure and Section 05 Design Lock Contract.`,
      });
    });
  } else if (changedEntityType === 'foundation') {
    params.specifications
      .filter((s) => s.linkedProjectId === params.foundations.find((f) => f.id === changedEntityId)?.projectId)
      .forEach((spec) => {
        affected.push({
          id: spec.id,
          type: 'specification',
          name: spec.name,
          relationship: 'derived_from',
          requiredAction: `Compare specification requirements with updated Foundation ${changedEntityName}.`,
        });
      });
  }

  // Also check explicit relationships
  params.relationships
    .filter((r) => r.sourceId === changedEntityId || r.targetId === changedEntityId)
    .forEach((rel) => {
      const isSource = rel.sourceId === changedEntityId;
      const otherId = isSource ? rel.targetId : rel.sourceId;
      const otherType = isSource ? rel.targetType : rel.sourceType;
      affected.push({
        id: otherId,
        type: otherType,
        name: `${otherType} (${otherId.slice(0, 6)})`,
        relationship: rel.relationshipType,
        requiredAction: `Review connection (${rel.relationshipType}) due to modification of ${changedEntityName}.`,
      });
    });

  return {
    entityId: changedEntityId,
    entityName: changedEntityName,
    entityType: changedEntityType,
    affectedEntities: affected,
  };
}
