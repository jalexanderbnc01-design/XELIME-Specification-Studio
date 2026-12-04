import React, { useState } from 'react';
import {
  BookMarked,
  Check,
  Database,
  Layers,
  Link2,
  Loader2,
  Plus,
  ShieldAlert,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  DesignDecisionRecord,
  DesignProject,
  FoundationRecord,
  FoundationSectionsData,
  KnowledgeBlock,
  KnowledgeBlockType,
  KnowledgeLinkedRecords,
  KnowledgePage,
  KnowledgeSourceItem,
  KnowledgeStudioToolId,
  ProjectAssetItem,
  ProjectComponentItem,
  ProjectMaterialItem,
  PrototypeRecord,
  SpecificationDocument,
  VerificationReviewRecord,
} from '../../types/spec';
import {
  KNOWLEDGE_BLOCK_LIBRARY,
  KNOWLEDGE_STUDIO_TOOLS,
  createDefaultKnowledgeBlock,
} from '../../services/foundryKnowledgeService';
import {
  FoundationAiPatch,
  KnowledgeStudioResult,
  runKnowledgeStudioTool,
} from '../../services/specAiService';

export type RightInspectorTab = 'studio' | 'sources' | 'components' | 'links';

interface KnowledgeRightPanelProps {
  activeTab: RightInspectorTab;
  onChangeTab: (tab: RightInspectorTab) => void;
  page: KnowledgePage;
  activeColumnId: string;
  onSelectColumnId: (id: string) => void;
  project?: DesignProject;
  sources: KnowledgeSourceItem[];
  foundations: FoundationRecord[];
  specifications: SpecificationDocument[];
  components: ProjectComponentItem[];
  materials: ProjectMaterialItem[];
  decisions: DesignDecisionRecord[];
  assets: ProjectAssetItem[];
  prototypes: PrototypeRecord[];
  reviews: VerificationReviewRecord[];
  onInsertBlock: (columnId: string, block: KnowledgeBlock) => void;
  onToggleSourceLink: (sourceId: string) => void;
  onToggleRecordLink: (category: keyof KnowledgeLinkedRecords, recordId: string, label: string) => void;
  onApplyFoundationPatch: (foundationId: string, patch: FoundationAiPatch) => void;
  onCreateSpecFromStudio: () => void;
}

export const KnowledgeRightPanel: React.FC<KnowledgeRightPanelProps> = ({
  activeTab,
  onChangeTab,
  page,
  activeColumnId,
  onSelectColumnId,
  project,
  sources,
  foundations,
  specifications,
  components,
  materials,
  decisions,
  assets,
  prototypes,
  reviews,
  onInsertBlock,
  onToggleSourceLink,
  onToggleRecordLink,
  onApplyFoundationPatch,
  onCreateSpecFromStudio,
}) => {
  const [selectedToolId, setSelectedToolId] = useState<KnowledgeStudioToolId>('technical_reports');
  const [studioInstruction, setStudioInstruction] = useState('');
  const [isRunningStudio, setIsRunningStudio] = useState(false);
  const [studioError, setStudioError] = useState<string | null>(null);
  const [studioResult, setStudioResult] = useState<KnowledgeStudioResult | null>(null);
  const [appliedPatches, setAppliedPatches] = useState<Record<number, boolean>>({});
  const [componentSearch, setComponentSearch] = useState('');

  const targetColId = activeColumnId || page.columns[0]?.id || '';
  const linkedFoundation =
    foundations.find((f) => page.linkedRecords.foundationIds.includes(f.id)) ||
    foundations.find((f) => f.projectId === page.projectId);
  const linkedSpec =
    specifications.find((s) => page.linkedRecords.specificationIds.includes(s.id)) ||
    specifications.find((s) => s.linkedProjectId === page.projectId);

  const projectSources = sources.filter(
    (s) => !page.projectId || s.projectId === page.projectId
  );

  const handleRunStudioTool = async (toolId: KnowledgeStudioToolId) => {
    setSelectedToolId(toolId);
    setIsRunningStudio(true);
    setStudioError(null);
    setAppliedPatches({});
    try {
      const result = await runKnowledgeStudioTool({
        toolId,
        page,
        sources: projectSources,
        project,
        foundation: linkedFoundation,
        spec: linkedSpec,
        decisions: decisions.filter((d) => !page.projectId || d.projectId === page.projectId),
        components: components.filter((c) => !page.projectId || c.projectId === page.projectId),
        materials: materials.filter((m) => !page.projectId || m.projectId === page.projectId),
        customInstruction: studioInstruction,
      });
      setStudioResult(result);
    } catch (err) {
      setStudioError(err instanceof Error ? err.message : 'Studio generation failed.');
    } finally {
      setIsRunningStudio(false);
    }
  };

  const renderTargetColumnSelector = () => (
    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 text-xs">
      <span className="text-slate-500 whitespace-nowrap">Insert into column</span>
      <select
        value={targetColId}
        onChange={(e) => onSelectColumnId(e.target.value)}
        className="max-w-[160px] border border-slate-200 rounded px-2 py-1 bg-slate-50 text-slate-800 truncate"
      >
        {page.columns.map((c) => (
          <option key={c.id} value={c.id}>
            {c.title}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <aside className="w-80 shrink-0 border-l border-slate-200 bg-white flex flex-col h-full overflow-hidden">
      {/* Inspector Tabs */}
      <div className="grid grid-cols-4 border-b border-slate-200 bg-slate-50 text-[11px] font-medium">
        {[
          { id: 'studio' as RightInspectorTab, label: 'Studio', icon: Sparkles },
          { id: 'sources' as RightInspectorTab, label: 'Sources', icon: BookMarked },
          { id: 'components' as RightInspectorTab, label: 'Blocks', icon: Layers },
          { id: 'links' as RightInspectorTab, label: 'DB Links', icon: Link2 },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              className={`flex items-center justify-center gap-1 py-2.5 border-b-2 transition-colors whitespace-nowrap ${
                active
                  ? 'border-slate-900 text-slate-900 bg-white font-semibold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {activeTab === 'studio' && (
          <>
            {renderTargetColumnSelector()}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Design Studio Tools (12)
              </label>
              <textarea
                value={studioInstruction}
                onChange={(e) => setStudioInstruction(e.target.value)}
                rows={2}
                placeholder="Optional focus or design constraint for the tool..."
                className="w-full text-xs border border-slate-200 rounded p-2 bg-slate-50 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {KNOWLEDGE_STUDIO_TOOLS.map((tool) => {
                const isSelected = selectedToolId === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    disabled={isRunningStudio}
                    onClick={() => {
                      if (tool.id === 'specification_generator') {
                        setSelectedToolId(tool.id);
                      }
                      void handleRunStudioTool(tool.id);
                    }}
                    title={tool.description}
                    className={`text-left p-2 rounded border text-xs transition-colors ${
                      isSelected
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <div className="font-medium truncate">{tool.label}</div>
                    <div
                      className={`text-[10px] truncate ${
                        isSelected ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {tool.category}
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onCreateSpecFromStudio}
              className="w-full py-1.5 px-2.5 rounded border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-800 flex items-center justify-center gap-1.5"
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>Convert Page to Formal Specification</span>
            </button>

            {isRunningStudio && (
              <div className="flex items-center gap-2 p-2.5 rounded border border-slate-200 bg-slate-50 text-xs text-slate-700">
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>Generating {selectedToolId.replace(/_/g, ' ')} artifact...</span>
              </div>
            )}

            {studioError && (
              <div className="p-2.5 rounded border border-red-200 bg-red-50 text-xs text-red-700">
                {studioError}
              </div>
            )}

            {studioResult && !isRunningStudio && (
              <div className="space-y-2.5 pt-2 border-t border-slate-200">
                <div className="text-xs font-semibold text-slate-900">Studio Output</div>
                <p className="text-xs text-slate-700 leading-relaxed">{studioResult.summary}</p>

                {studioResult.lockConflicts.length > 0 && (
                  <div className="p-2 rounded border border-amber-300 bg-amber-50 text-xs text-amber-900 space-y-1">
                    <div className="font-semibold flex items-center gap-1">
                      <ShieldAlert className="w-3.5 h-3.5" /> Design Lock Conflicts
                    </div>
                    {studioResult.lockConflicts.map((c, idx) => (
                      <div key={idx}>• {c}</div>
                    ))}
                  </div>
                )}

                {studioResult.generatedBlocks.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-600">
                        Generated Blocks ({studioResult.generatedBlocks.length})
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          studioResult.generatedBlocks.forEach((b) => onInsertBlock(targetColId, b))
                        }
                        className="text-[11px] font-medium text-blue-600 hover:underline"
                      >
                        Insert All
                      </button>
                    </div>
                    {studioResult.generatedBlocks.map((blk) => (
                      <div
                        key={blk.id}
                        className="p-2 rounded border border-slate-200 bg-slate-50 text-xs flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-800 truncate">
                            {blk.title || blk.type}
                          </div>
                          <div className="text-[10px] text-slate-500 uppercase font-mono-tabular">
                            {blk.type} {blk.proposed ? '· AI Proposed' : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onInsertBlock(targetColId, blk)}
                          className="shrink-0 px-2 py-1 rounded bg-slate-900 text-white text-[10px] font-medium hover:bg-slate-800"
                        >
                          Insert
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {studioResult.suggestedFoundationPatches.length > 0 && linkedFoundation && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-slate-600">
                      Proposed Foundation Updates
                    </div>
                    {studioResult.suggestedFoundationPatches.map((patch, idx) => (
                      <div
                        key={idx}
                        className="p-2 rounded border border-slate-200 bg-white text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono-tabular text-[10px] font-semibold text-slate-700">
                            {patch.sectionKey}.{patch.field}
                          </span>
                          {patch.requiresLockOverride && (
                            <span className="text-[10px] text-amber-700 font-medium">
                              Lock Override Required
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-600">{patch.reason}</p>
                        <button
                          type="button"
                          disabled={Boolean(appliedPatches[idx]) || patch.requiresLockOverride}
                          onClick={() => {
                            onApplyFoundationPatch(linkedFoundation.id, patch);
                            setAppliedPatches((prev) => ({ ...prev, [idx]: true }));
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-900 text-white text-[10px] font-medium disabled:opacity-40"
                        >
                          {appliedPatches[idx] ? (
                            <>
                              <Check className="w-3 h-3" /> Applied
                            </>
                          ) : (
                            'Approve & Apply'
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {studioResult.citations.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-[11px] font-semibold text-slate-600">
                      Grounded Citations
                    </div>
                    {studioResult.citations.map((c, idx) => (
                      <div key={idx} className="text-[11px] text-slate-600 bg-slate-50 p-1.5 rounded border border-slate-200">
                        <span className="font-mono-tabular font-semibold">{c.sourceCode}</span> ·{' '}
                        {c.documentName}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {activeTab === 'sources' && (
          <>
            {renderTargetColumnSelector()}
            <div className="text-xs text-slate-600">
              Link supporting research files and notes to ground AI studio tools and insert citations.
            </div>
            {projectSources.length === 0 ? (
              <div className="p-4 rounded border border-dashed border-slate-300 text-center text-xs text-slate-500">
                No Knowledge Base sources uploaded for this project yet. Switch to Research mode in
                the bottom toolbar to upload PDF, DOCX, CSV, MD, or web clips.
              </div>
            ) : (
              <div className="space-y-2">
                {projectSources.map((src) => {
                  const isLinked = page.sourceIds.includes(src.id);
                  return (
                    <div
                      key={src.id}
                      className="p-2.5 rounded border border-slate-200 bg-white space-y-1.5 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 truncate">{src.name}</div>
                          <div className="text-[10px] font-mono-tabular text-slate-500">
                            {src.sourceCode} · {src.format.toUpperCase()} · {src.chunks.length} chunks
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onToggleSourceLink(src.id)}
                          className={`shrink-0 px-2 py-0.5 rounded text-[10px] font-medium border ${
                            isLinked
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          {isLinked ? 'Attached' : 'Attach'}
                        </button>
                      </div>
                      <p className="text-[11px] text-slate-600 line-clamp-2">{src.summary}</p>
                      <button
                        type="button"
                        onClick={() =>
                          onInsertBlock(
                            targetColId,
                            createDefaultKnowledgeBlock('research_reference', {
                              title: src.name,
                              citation: `${src.sourceCode} — ${src.name}`,
                              excerpt: src.summary,
                              relevance: `Referenced from folder "${src.folderName}"`,
                              sourceRefId: src.id,
                              sourceUrl: src.url || '',
                            })
                          )
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:underline"
                      >
                        <Plus className="w-3 h-3" /> Insert Citation Block
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {activeTab === 'components' && (
          <>
            {renderTargetColumnSelector()}
            <input
              value={componentSearch}
              onChange={(e) => setComponentSearch(e.target.value)}
              placeholder="Search block library or DB records..."
              className="w-full text-xs border border-slate-200 rounded px-2.5 py-1.5 bg-slate-50 focus:outline-none focus:border-blue-500"
            />
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Design Block Library (17)
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {KNOWLEDGE_BLOCK_LIBRARY.filter(
                  (item) =>
                    !componentSearch.trim() ||
                    item.label.toLowerCase().includes(componentSearch.toLowerCase()) ||
                    item.shortDescription.toLowerCase().includes(componentSearch.toLowerCase())
                ).map((item) => (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() =>
                      onInsertBlock(
                        targetColId,
                        createDefaultKnowledgeBlock(item.type as KnowledgeBlockType)
                      )
                    }
                    className="flex items-center justify-between gap-2 p-2 rounded border border-slate-200 bg-white hover:bg-slate-50 text-left"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-900 truncate">
                        {item.label}
                      </div>
                      <div className="text-[10px] text-slate-500 truncate">
                        {item.category} · {item.shortDescription}
                      </div>
                    </div>
                    <Plus className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Insert from Unified DB */}
            {components.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-slate-200">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Insert Existing Project Components
                </div>
                {components.slice(0, 6).map((cmp) => (
                  <button
                    key={cmp.id}
                    type="button"
                    onClick={() =>
                      onInsertBlock(
                        targetColId,
                        createDefaultKnowledgeBlock('component_spec', {
                          title: cmp.name,
                          componentCode: cmp.componentId,
                          subsystem: cmp.subsystem,
                          componentStatus: cmp.status,
                          text: cmp.notes,
                          linkedComponentId: cmp.id,
                        })
                      )
                    }
                    className="w-full flex items-center justify-between gap-2 p-2 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-left text-xs"
                  >
                    <span className="truncate font-medium text-slate-800">{cmp.name}</span>
                    <span className="font-mono-tabular text-[10px] text-slate-500">
                      {cmp.componentId}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'links' && (
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 text-xs text-slate-600">
              <Database className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>Connect this Knowledge page to Phase 3 Unified Project Database records.</span>
            </div>

            {(
              [
                {
                  key: 'foundationIds' as keyof KnowledgeLinkedRecords,
                  label: 'Design Foundations',
                  items: foundations.map((f) => ({ id: f.id, label: f.title, code: f.documentId || 'FDN' })),
                },
                {
                  key: 'specificationIds' as keyof KnowledgeLinkedRecords,
                  label: 'Specifications',
                  items: specifications.map((s) => ({ id: s.id, label: s.name, code: s.identity.documentId })),
                },
                {
                  key: 'componentIds' as keyof KnowledgeLinkedRecords,
                  label: 'Components',
                  items: components.map((c) => ({ id: c.id, label: c.name, code: c.componentId })),
                },
                {
                  key: 'materialIds' as keyof KnowledgeLinkedRecords,
                  label: 'Materials',
                  items: materials.map((m) => ({ id: m.id, label: m.name, code: m.materialId })),
                },
                {
                  key: 'decisionIds' as keyof KnowledgeLinkedRecords,
                  label: 'Design Decisions',
                  items: decisions.map((d) => ({ id: d.id, label: d.title, code: d.decisionId })),
                },
                {
                  key: 'assetIds' as keyof KnowledgeLinkedRecords,
                  label: 'Reference Assets',
                  items: assets.map((a) => ({ id: a.id, label: a.filename, code: a.assetId })),
                },
                {
                  key: 'prototypeIds' as keyof KnowledgeLinkedRecords,
                  label: 'Prototypes',
                  items: prototypes.map((p) => ({ id: p.id, label: p.name, code: p.prototypeCode })),
                },
                {
                  key: 'reviewIds' as keyof KnowledgeLinkedRecords,
                  label: 'Verification Records',
                  items: reviews.map((r) => ({ id: r.id, label: r.specName, code: `${r.completenessScore}%` })),
                },
              ] as const
            ).map((group) => (
              <div key={group.key} className="space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {group.label} ({page.linkedRecords[group.key].length})
                </div>
                {group.items.length === 0 ? (
                  <div className="text-[11px] text-slate-400 italic">None created yet</div>
                ) : (
                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const linked = page.linkedRecords[group.key].includes(item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onToggleRecordLink(group.key, item.id, item.label)}
                          className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded border text-xs text-left transition-colors ${
                            linked
                              ? 'border-slate-900 bg-slate-900 text-white'
                              : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'
                          }`}
                        >
                          <span className="truncate">{item.label}</span>
                          <span
                            className={`font-mono-tabular text-[10px] shrink-0 ${
                              linked ? 'text-slate-300' : 'text-slate-400'
                            }`}
                          >
                            {item.code}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
};
