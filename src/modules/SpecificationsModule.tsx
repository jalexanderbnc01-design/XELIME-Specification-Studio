import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Copy,
  FileText,
  History,
  Image as ImageIcon,
  Layers,
  Plus,
  Sparkles,
  Table2,
  Trash2,
} from 'lucide-react';
import { useStudio } from '../store/StudioContext';
import {
  BriefTemplateId,
  DocumentFontFamily,
  MeasurementSystem,
  SpecAiEditAction,
  SpecBlock,
  SpecBlockType,
  SpecBodySectionKey,
  SpecDisciplineId,
  SpecDocumentStatus,
  SpecPartId,
  SpecSubsection,
  SpecTemplateId,
} from '../types/spec';
import { SPEC_DISCIPLINE_LIST, SPEC_DISCIPLINE_PROFILES } from '../data/specProfiles';
import { generateId } from '../data/defaultSpecData';
import { PaginatedPaperPreview } from '../components/PaginatedPaperPreview';
import {
  buildDesignBriefPreviewBlocks,
  buildSpecificationPreviewBlocks,
} from '../components/SpecPreviewBuilder';
import {
  BLOCK_TYPE_LABELS,
  SpecBlockEditor,
  createDefaultBlock,
} from '../components/SpecBlockEditor';
import { QualityReportPanel } from '../components/QualityReportPanel';
import { AiDiffModal } from '../components/AiDiffModal';
import { evaluateSpecificationQuality } from '../services/specStandardsEngine';
import {
  exportDesignBriefToDocx,
  exportDesignBriefToPdf,
  exportSpecificationToDocx,
  exportSpecificationToPdf,
} from '../services/specExport';
import {
  SpecAiEditResult,
  runAiSpecificationReview,
  runDesignBriefAiDraft,
  runSpecAiEdit,
} from '../services/specAiService';

const AI_ACTION_BUTTONS: Array<{ id: SpecAiEditAction; label: string }> = [
  { id: 'improve_writing', label: 'Improve Technical Writing' },
  { id: 'develop_scope', label: 'Develop Scope' },
  { id: 'develop_notes', label: 'Develop Technical Notes' },
  { id: 'standardize_spec', label: 'Standardize Specification' },
  { id: 'simplify_requirements', label: 'Simplify Requirements' },
  { id: 'expand_detail', label: 'Expand Technical Detail' },
  { id: 'fix_grammar', label: 'Fix Grammar' },
  { id: 'remove_redundant', label: 'Remove Redundant Requirements' },
];

export function SpecificationsModule() {
  const {
    projects,
    specifications,
    activeSpecification,
    setActiveSpecId,
    createSpecification,
    updateSpecification,
    duplicateSpecification,
    deleteSpecification,
    incrementSpecificationRevision,
    designBriefs,
    activeDesignBrief,
    setActiveBriefId,
    createDesignBrief,
    updateDesignBrief,
    duplicateDesignBrief,
    deleteDesignBrief,
    exportSpecToDrive,
    exportBriefToDrive,
    saveReview,
    setActiveModule,
  } = useStudio();

  const [builderMode, setBuilderMode] = useState<'specs' | 'briefs'>('specs');
  const [activePart, setActivePart] = useState<SpecPartId>('part3');
  const [activeSectionKey, setActiveSectionKey] = useState<SpecBodySectionKey>('requirements');
  const [centerTab, setCenterTab] = useState<'editor' | 'formatting' | 'quality'>('editor');
  const [treeBodyExpanded, setTreeBodyExpanded] = useState(true);
  const [addBlockChoice, setAddBlockChoice] = useState<SpecBlockType>('requirement');
  const [exportingDocx, setExportingDocx] = useState(false);
  const [exportingDrive, setExportingDrive] = useState(false);
  const [revModalOpen, setRevModalOpen] = useState(false);
  const [revNote, setRevNote] = useState('');

  // AI State
  const [aiBusyLabel, setAiBusyLabel] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [pendingAiDiff, setPendingAiDiff] = useState<{
    actionLabel: string;
    targetSectionKey: SpecBodySectionKey;
    targetSubsectionId?: string;
    result: SpecAiEditResult;
    applyMode: 'append' | 'replace_subsection';
  } | null>(null);

  const specPreviewBlocks = useMemo(
    () => (activeSpecification ? buildSpecificationPreviewBlocks(activeSpecification) : []),
    [activeSpecification]
  );

  const briefPreviewBlocks = useMemo(
    () => (activeDesignBrief ? buildDesignBriefPreviewBlocks(activeDesignBrief) : []),
    [activeDesignBrief]
  );

  const qualityReport = useMemo(
    () => (activeSpecification ? evaluateSpecificationQuality(activeSpecification) : null),
    [activeSpecification]
  );

  const activeBodySection = useMemo(() => {
    if (!activeSpecification) return undefined;
    return (
      activeSpecification.part3.sections.find((s) => s.key === activeSectionKey) ||
      activeSpecification.part3.sections[0]
    );
  }, [activeSpecification, activeSectionKey]);

  const updateActiveSpec = (
    updater: (prev: NonNullable<typeof activeSpecification>) => NonNullable<typeof activeSpecification>
  ) => {
    if (!activeSpecification) return;
    updateSpecification(activeSpecification.id, updater);
  };

  const updateSubsectionTree = (
    subsections: SpecSubsection[],
    targetId: string,
    fn: (sub: SpecSubsection) => SpecSubsection
  ): SpecSubsection[] => {
    return subsections.map((sub) => {
      if (sub.id === targetId) return fn(sub);
      if (sub.children.length > 0) {
        return { ...sub, children: updateSubsectionTree(sub.children, targetId, fn) };
      }
      return sub;
    });
  };

  const removeSubsectionFromTree = (
    subsections: SpecSubsection[],
    targetId: string
  ): SpecSubsection[] => {
    return subsections
      .filter((s) => s.id !== targetId)
      .map((s) => ({ ...s, children: removeSubsectionFromTree(s.children, targetId) }));
  };

  const handleAddBlockToSub = (subId: string, blockType: SpecBlockType) => {
    if (!activeSpecification || !activeBodySection) return;
    const newBlock = createDefaultBlock(
      blockType,
      activeSpecification.identity.measurementSystem
    );
    updateActiveSpec((prev) => ({
      ...prev,
      part3: {
        ...prev.part3,
        sections: prev.part3.sections.map((sec) =>
          sec.id === activeBodySection.id
            ? {
                ...sec,
                subsections: updateSubsectionTree(sec.subsections, subId, (sub) => ({
                  ...sub,
                  blocks: [...sub.blocks, newBlock],
                })),
              }
            : sec
        ),
      },
    }));
  };

  const handleTriggerAiAction = async (action: SpecAiEditAction, label: string) => {
    if (!activeSpecification) return;
    setAiError(null);
    setAiBusyLabel(label);
    const targetKey: SpecBodySectionKey =
      action === 'develop_scope'
        ? 'scope'
        : action === 'develop_notes'
          ? 'notes'
          : activeSectionKey;
    const targetSec = activeSpecification.part3.sections.find((s) => s.key === targetKey);
    const firstSubId = targetSec?.subsections[0]?.id;

    try {
      const result = await runSpecAiEdit({
        action,
        specification: activeSpecification,
        targetSectionKey: targetKey,
        targetSubsectionId: firstSubId,
      });
      setPendingAiDiff({
        actionLabel: label,
        targetSectionKey: targetKey,
        targetSubsectionId: firstSubId,
        result,
        applyMode: 'append',
      });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI action failed.');
    } finally {
      setAiBusyLabel(null);
    }
  };

  const handleApplyAiDiff = () => {
    if (!pendingAiDiff || !activeSpecification) return;
    const { targetSectionKey, targetSubsectionId, result, applyMode } = pendingAiDiff;
    updateActiveSpec((prev) => ({
      ...prev,
      part3: {
        ...prev.part3,
        sections: prev.part3.sections.map((sec) => {
          if (sec.key !== targetSectionKey) return sec;
          if (sec.subsections.length === 0) {
            return {
              ...sec,
              subsections: [
                {
                  id: generateId('sub'),
                  title: 'AI Drafted Content',
                  blocks: result.proposedBlocks,
                  children: [],
                },
              ],
            };
          }
          const subId = targetSubsectionId || sec.subsections[0].id;
          return {
            ...sec,
            subsections: updateSubsectionTree(sec.subsections, subId, (sub) => ({
              ...sub,
              blocks:
                applyMode === 'replace_subsection'
                  ? result.proposedBlocks
                  : [...sub.blocks, ...result.proposedBlocks],
            })),
          };
        }),
      },
    }));
    setActivePart('part3');
    setActiveSectionKey(targetSectionKey);
    setPendingAiDiff(null);
  };

  const handleRunAiSpecReview = async () => {
    if (!activeSpecification || !qualityReport) return;
    setAiError(null);
    setAiBusyLabel('AI Specification Review');
    try {
      const reviewRes = await runAiSpecificationReview({
        specification: activeSpecification,
        qualityReport,
      });
      const now = new Date().toISOString();
      saveReview({
        id: generateId('rev'),
        specId: activeSpecification.id,
        specName: activeSpecification.name,
        projectId: activeSpecification.linkedProjectId,
        completenessScore: qualityReport.totalScore,
        summary: reviewRes.summary,
        disclaimer: qualityReport.disclaimer,
        findings: reviewRes.findings,
        aiSummary: reviewRes.summary,
        createdAt: now,
        updatedAt: now,
      });
      setActiveModule('verification');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI Specification Review failed.');
    } finally {
      setAiBusyLabel(null);
    }
  };

  const handleRunBriefAi = async () => {
    if (!activeDesignBrief) return;
    setAiError(null);
    setAiBusyLabel('Refining Design Brief');
    const proj = projects.find((p) => p.id === activeDesignBrief.linkedProjectId);
    const spec = specifications.find((s) => s.id === activeDesignBrief.linkedSpecId);
    try {
      const nextContent = await runDesignBriefAiDraft({
        brief: activeDesignBrief,
        project: proj,
        linkedSpec: spec,
      });
      updateDesignBrief(activeDesignBrief.id, (prev) => ({
        ...prev,
        content: nextContent,
      }));
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Design brief AI refinement failed.');
    } finally {
      setAiBusyLabel(null);
    }
  };

  const renderSubsectionEditor = (
    sub: SpecSubsection,
    numPrefix: string,
    depth = 0
  ): React.ReactNode => {
    if (!activeBodySection) return null;
    return (
      <div
        key={sub.id}
        className={`rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3 ${
          depth > 0 ? 'ml-4 border-l-2 border-l-slate-400 bg-white' : ''
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <span className="px-2 py-0.5 rounded bg-slate-900 text-white text-xs font-mono-tabular font-semibold shrink-0">
              {numPrefix}
            </span>
            <input
              type="text"
              value={sub.title}
              onChange={(e) => {
                const title = e.target.value;
                updateActiveSpec((prev) => ({
                  ...prev,
                  part3: {
                    ...prev.part3,
                    sections: prev.part3.sections.map((sec) =>
                      sec.id === activeBodySection.id
                        ? {
                            ...sec,
                            subsections: updateSubsectionTree(sec.subsections, sub.id, (s) => ({
                              ...s,
                              title,
                            })),
                          }
                        : sec
                    ),
                  },
                }));
              }}
              placeholder="Subsection title..."
              className="flex-1 bg-white px-2.5 py-1 rounded border border-slate-300 text-xs font-semibold text-slate-900"
            />
          </div>

          <div className="flex items-center gap-1.5">
            {depth < 2 && (
              <button
                type="button"
                onClick={() => {
                  const nested: SpecSubsection = {
                    id: generateId('sub'),
                    title: 'Nested Subsection',
                    blocks: [createDefaultBlock('paragraph', activeSpecification?.identity.measurementSystem)],
                    children: [],
                  };
                  updateActiveSpec((prev) => ({
                    ...prev,
                    part3: {
                      ...prev.part3,
                      sections: prev.part3.sections.map((sec) =>
                        sec.id === activeBodySection.id
                          ? {
                              ...sec,
                              subsections: updateSubsectionTree(sec.subsections, sub.id, (s) => ({
                                ...s,
                                children: [...s.children, nested],
                              })),
                            }
                          : sec
                      ),
                    },
                  }));
                }}
                className="px-2 py-1 rounded border border-slate-300 bg-white text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                + Nested
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                updateActiveSpec((prev) => ({
                  ...prev,
                  part3: {
                    ...prev.part3,
                    sections: prev.part3.sections.map((sec) =>
                      sec.id === activeBodySection.id
                        ? {
                            ...sec,
                            subsections: removeSubsectionFromTree(sec.subsections, sub.id),
                          }
                        : sec
                    ),
                  },
                }));
              }}
              title="Delete subsection"
              className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Blocks List */}
        <div className="space-y-2.5">
          {sub.blocks.map((blk, bIdx) => (
            <SpecBlockEditor
              key={blk.id}
              block={blk}
              index={bIdx}
              total={sub.blocks.length}
              onChange={(nextBlk) => {
                updateActiveSpec((prev) => ({
                  ...prev,
                  part3: {
                    ...prev.part3,
                    sections: prev.part3.sections.map((sec) =>
                      sec.id === activeBodySection.id
                        ? {
                            ...sec,
                            subsections: updateSubsectionTree(sec.subsections, sub.id, (s) => ({
                              ...s,
                              blocks: s.blocks.map((b, i) => (i === bIdx ? nextBlk : b)),
                            })),
                          }
                        : sec
                    ),
                  },
                }));
              }}
              onDuplicate={() => {
                const clone = {
                  ...(JSON.parse(JSON.stringify(blk)) as SpecBlock),
                  id: generateId('blk'),
                };
                updateActiveSpec((prev) => ({
                  ...prev,
                  part3: {
                    ...prev.part3,
                    sections: prev.part3.sections.map((sec) =>
                      sec.id === activeBodySection.id
                        ? {
                            ...sec,
                            subsections: updateSubsectionTree(sec.subsections, sub.id, (s) => {
                              const next = [...s.blocks];
                              next.splice(bIdx + 1, 0, clone);
                              return { ...s, blocks: next };
                            }),
                          }
                        : sec
                    ),
                  },
                }));
              }}
              onDelete={() => {
                updateActiveSpec((prev) => ({
                  ...prev,
                  part3: {
                    ...prev.part3,
                    sections: prev.part3.sections.map((sec) =>
                      sec.id === activeBodySection.id
                        ? {
                            ...sec,
                            subsections: updateSubsectionTree(sec.subsections, sub.id, (s) => ({
                              ...s,
                              blocks: s.blocks.filter((_, i) => i !== bIdx),
                            })),
                          }
                        : sec
                    ),
                  },
                }));
              }}
              onMove={(dir) => {
                const targetIdx = bIdx + dir;
                if (targetIdx < 0 || targetIdx >= sub.blocks.length) return;
                updateActiveSpec((prev) => ({
                  ...prev,
                  part3: {
                    ...prev.part3,
                    sections: prev.part3.sections.map((sec) =>
                      sec.id === activeBodySection.id
                        ? {
                            ...sec,
                            subsections: updateSubsectionTree(sec.subsections, sub.id, (s) => {
                              const next = [...s.blocks];
                              const [moved] = next.splice(bIdx, 1);
                              next.splice(targetIdx, 0, moved);
                              return { ...s, blocks: next };
                            }),
                          }
                        : sec
                    ),
                  },
                }));
              }}
            />
          ))}
        </div>

        {/* Subsection Quick Add Bar */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-200/80">
          <button
            type="button"
            onClick={() => handleAddBlockToSub(sub.id, 'table')}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white border border-slate-300 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Table2 className="w-3 h-3" />
            + Add Table
          </button>
          <button
            type="button"
            onClick={() => handleAddBlockToSub(sub.id, 'image')}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white border border-slate-300 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <ImageIcon className="w-3 h-3" />
            + Add Image
          </button>
          <div className="flex items-center gap-1 ml-auto">
            <select
              value={addBlockChoice}
              onChange={(e) => setAddBlockChoice(e.target.value as SpecBlockType)}
              className="px-2 py-1 rounded border border-slate-300 bg-white text-[11px]"
            >
              {BLOCK_TYPE_LABELS.map((b) => (
                <option key={b.type} value={b.type}>
                  {b.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => handleAddBlockToSub(sub.id, addBlockChoice)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-900 text-white text-[11px] font-semibold hover:bg-slate-800 cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              Add Block
            </button>
          </div>
        </div>

        {sub.children.map((child, cIdx) =>
          renderSubsectionEditor(child, `${numPrefix}.${cIdx + 1}`, depth + 1)
        )}
      </div>
    );
  };

  return (
    <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 bg-slate-50">
      {/* LEFT PANEL: Saved Specs, Document Tree, Templates */}
      <aside className="lg:col-span-3 xl:col-span-2 bg-white border-r border-slate-200 flex flex-col min-h-0 overflow-y-auto p-3.5 space-y-4">
        {/* Builder Mode Toggle */}
        <div className="grid grid-cols-2 bg-slate-100 p-0.5 rounded-lg">
          <button
            type="button"
            onClick={() => setBuilderMode('specs')}
            className={`py-1.5 text-[11px] font-semibold rounded-md cursor-pointer transition-colors ${
              builderMode === 'specs' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
            }`}
          >
            Specifications
          </button>
          <button
            type="button"
            onClick={() => setBuilderMode('briefs')}
            className={`py-1.5 text-[11px] font-semibold rounded-md cursor-pointer transition-colors ${
              builderMode === 'briefs' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
            }`}
          >
            Design Briefs
          </button>
        </div>

        {builderMode === 'specs' ? (
          <>
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => createSpecification({ starterTemplate: 'discipline' })}
                className="w-full py-2 px-3 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                New Spec (Main Template)
              </button>
              <button
                type="button"
                onClick={() => createSpecification({ starterTemplate: 'mil_std_main' })}
                className="w-full py-1.5 px-2.5 rounded-lg border border-slate-300 bg-slate-50 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Load DD Form 672 Template
              </button>
              <button
                type="button"
                onClick={() => createSpecification({ starterTemplate: 'ultratech' })}
                className="w-full py-1.5 px-2.5 rounded-lg border border-slate-300 bg-white text-[11px] font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Load Ultratech Starter
              </button>
            </div>

            {/* Saved Specs */}
            <div className="space-y-1.5">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                Saved Specs ({specifications.length})
              </div>
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {specifications.map((s) => (
                  <div
                    key={s.id}
                    onClick={() => setActiveSpecId(s.id)}
                    className={`group px-2.5 py-2 rounded-lg border text-xs cursor-pointer flex items-center justify-between gap-1 ${
                      activeSpecification?.id === s.id
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{s.name}</div>
                      <div
                        className={`text-[10px] font-mono-tabular ${
                          activeSpecification?.id === s.id ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {s.identity.documentId} · Rev {s.identity.documentRevision}
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          duplicateSpecification(s.id);
                        }}
                        title="Duplicate"
                        className="p-1 hover:text-sky-300 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteSpecification(s.id);
                        }}
                        title="Delete"
                        className="p-1 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* DOCUMENT TREE */}
            {activeSpecification && (
              <div className="space-y-1 pt-2 border-t border-slate-200">
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Document Tree
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCenterTab('editor');
                    setActivePart('part1');
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded text-xs font-medium cursor-pointer ${
                    activePart === 'part1' && centerTab === 'editor'
                      ? 'bg-slate-100 text-slate-900 font-semibold'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  I. Cover &amp; Identity
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCenterTab('editor');
                    setActivePart('part2');
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded text-xs font-medium cursor-pointer ${
                    activePart === 'part2' && centerTab === 'editor'
                      ? 'bg-slate-100 text-slate-900 font-semibold'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  II. Revision Control
                </button>
                <div>
                  <button
                    type="button"
                    onClick={() => setTreeBodyExpanded((v) => !v)}
                    className="w-full text-left px-2 py-1.5 rounded text-xs font-semibold text-slate-800 hover:bg-slate-50 flex items-center gap-1 cursor-pointer"
                  >
                    {treeBodyExpanded ? (
                      <ChevronDown className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5" />
                    )}
                    <span>III. Body</span>
                  </button>
                  {treeBodyExpanded && (
                    <div className="pl-4 space-y-0.5 mt-0.5">
                      {activeSpecification.part3.sections.map((sec) => (
                        <button
                          key={sec.id}
                          type="button"
                          onClick={() => {
                            setCenterTab('editor');
                            setActivePart('part3');
                            setActiveSectionKey(sec.key);
                          }}
                          className={`w-full text-left px-2 py-1 rounded text-[11.5px] cursor-pointer truncate ${
                            activePart === 'part3' &&
                            activeSectionKey === sec.key &&
                            centerTab === 'editor'
                              ? 'bg-slate-900 text-white font-semibold'
                              : 'text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {sec.number} {sec.title}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCenterTab('editor');
                    setActivePart('part4');
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded text-xs font-medium cursor-pointer ${
                    activePart === 'part4' && centerTab === 'editor'
                      ? 'bg-slate-100 text-slate-900 font-semibold'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  IV. Sheets &amp; Drawing Block
                </button>
              </div>
            )}

            {/* Discipline Templates */}
            {activeSpecification && (
              <div className="space-y-1.5 pt-2 border-t border-slate-200">
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                  Discipline Profile
                </div>
                <select
                  value={activeSpecification.disciplineProfile}
                  onChange={(e) => {
                    const prof = e.target.value as SpecDisciplineId;
                    const meta = SPEC_DISCIPLINE_PROFILES[prof];
                    updateActiveSpec((prev) => ({
                      ...prev,
                      disciplineProfile: prof,
                      part1: {
                        ...prev.part1,
                        subtitle: `${meta.label} Detail Specification`,
                      },
                    }));
                  }}
                  className="w-full px-2 py-1.5 rounded-md border border-slate-300 text-xs bg-white"
                >
                  {SPEC_DISCIPLINE_LIST.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </>
        ) : (
          /* DESIGN BRIEFS LEFT PANEL */
          <>
            <button
              type="button"
              onClick={() => createDesignBrief({ projectId: projects[0]?.id })}
              className="w-full py-2 px-3 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Design Brief
            </button>
            <div className="space-y-1.5">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                Saved Briefs ({designBriefs.length})
              </div>
              {designBriefs.map((b) => (
                <div
                  key={b.id}
                  onClick={() => setActiveBriefId(b.id)}
                  className={`group px-2.5 py-2 rounded-lg border text-xs cursor-pointer flex items-center justify-between gap-1 ${
                    activeDesignBrief?.id === b.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{b.title}</div>
                    <div className="text-[10px] opacity-70 font-mono-tabular">
                      {b.documentId} · Rev {b.revision}
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        duplicateDesignBrief(b.id);
                      }}
                      className="p-1 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteDesignBrief(b.id);
                      }}
                      className="p-1 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </aside>

      {/* CENTER PANEL: SPECIFICATION EDITOR OR DESIGN BRIEF EDITOR */}
      <main className="lg:col-span-5 bg-slate-50 flex flex-col min-h-0 overflow-hidden">
        {builderMode === 'specs' ? (
          !activeSpecification ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
              <FileText className="w-10 h-10 text-slate-300" />
              <h2 className="text-base font-bold text-slate-900">
                No Active Specification
              </h2>
              <p className="text-xs text-slate-500 max-w-sm">
                Create a blank MIL-STD-inspired technical specification or start from the Ultratech Backpack template.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => createSpecification({ starterTemplate: 'discipline' })}
                  className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                >
                  + New Specification (Main Template)
                </button>
                <button
                  type="button"
                  onClick={() => createSpecification({ starterTemplate: 'mil_std_main' })}
                  className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Load DD Form 672 / MIL-STD Reference
                </button>
                <button
                  type="button"
                  onClick={() => createSpecification({ starterTemplate: 'ultratech' })}
                  className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Load Ultratech Starter
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Editor Top Bar */}
              <div className="bg-white border-b border-slate-200 px-4 py-3 space-y-2.5 shrink-0">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={activeSpecification.name}
                    onChange={(e) =>
                      updateActiveSpec((prev) => ({ ...prev, name: e.target.value }))
                    }
                    aria-label="Document Name"
                    className="flex-1 min-w-[180px] text-sm font-bold text-slate-900 px-2.5 py-1.5 rounded border border-slate-200 focus:border-slate-900 outline-none"
                  />
                  <input
                    type="text"
                    value={activeSpecification.identity.documentId}
                    onChange={(e) =>
                      updateActiveSpec((prev) => ({
                        ...prev,
                        identity: { ...prev.identity, documentId: e.target.value },
                      }))
                    }
                    aria-label="Document ID"
                    className="w-28 text-xs font-mono-tabular font-semibold px-2.5 py-1.5 rounded border border-slate-200"
                  />
                  <div className="flex items-center gap-1 border border-slate-200 rounded px-2 py-1 bg-slate-50 text-xs font-mono-tabular">
                    <span className="text-slate-500">Rev</span>
                    <span className="font-bold text-slate-900">
                      {activeSpecification.identity.documentRevision}
                    </span>
                    <button
                      type="button"
                      onClick={() => setRevModalOpen(true)}
                      title="Increment Revision & Snapshot"
                      className="ml-1 px-1.5 py-0.5 rounded bg-slate-900 text-white text-[10px] font-semibold cursor-pointer"
                    >
                      + Rev
                    </button>
                  </div>
                </div>

                {/* Part Switcher & Editor Sub-Tabs */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center bg-slate-100 p-0.5 rounded-md">
                    {(
                      [
                        ['part1', 'Part I'],
                        ['part2', 'Part II'],
                        ['part3', 'Part III'],
                        ['part4', 'Part IV'],
                      ] as const
                    ).map(([id, lbl]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setCenterTab('editor');
                          setActivePart(id);
                        }}
                        className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${
                          centerTab === 'editor' && activePart === id
                            ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setCenterTab('formatting')}
                      className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                        centerTab === 'formatting'
                          ? 'bg-slate-900 text-white'
                          : 'bg-white border border-slate-200 text-slate-700'
                      }`}
                    >
                      Formatting
                    </button>
                    <button
                      type="button"
                      onClick={() => setCenterTab('quality')}
                      className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                        centerTab === 'quality'
                          ? 'bg-slate-900 text-white'
                          : 'bg-white border border-slate-200 text-slate-700'
                      }`}
                    >
                      Completeness ({qualityReport?.totalScore ?? 0}%)
                    </button>
                  </div>
                </div>
              </div>

              {/* Editor Body */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {aiError && (
                  <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center justify-between">
                    <span>{aiError}</span>
                    <button
                      type="button"
                      onClick={() => setAiError(null)}
                      className="font-semibold underline cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                )}

                {centerTab === 'quality' && qualityReport && (
                  <QualityReportPanel
                    report={qualityReport}
                    onRunAiReview={() => void handleRunAiSpecReview()}
                    aiLoading={Boolean(aiBusyLabel)}
                  />
                )}

                {centerTab === 'formatting' && (
                  <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Specification Typography &amp; Page Layout
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Template Layout
                        </label>
                        <select
                          value={activeSpecification.template}
                          onChange={(e) =>
                            updateActiveSpec((prev) => ({
                              ...prev,
                              template: e.target.value as SpecTemplateId,
                            }))
                          }
                          className="w-full px-3 py-1.5 rounded border border-slate-300 text-xs bg-white"
                        >
                          <option value="mil_standard">MIL-STD Detail Spec</option>
                          <option value="engineering_modern">Engineering Modern</option>
                          <option value="minimal_technical">Minimal Technical</option>
                          <option value="studio_dossier">Studio Dossier</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Font Family
                        </label>
                        <select
                          value={activeSpecification.formatting.fontFamily}
                          onChange={(e) =>
                            updateActiveSpec((prev) => ({
                              ...prev,
                              formatting: {
                                ...prev.formatting,
                                fontFamily: e.target.value as DocumentFontFamily,
                              },
                            }))
                          }
                          className="w-full px-3 py-1.5 rounded border border-slate-300 text-xs bg-white"
                        >
                          <option value="sans">Plus Jakarta Sans</option>
                          <option value="serif">Source Serif 4</option>
                          <option value="editorial">Fraunces Editorial</option>
                          <option value="mono">JetBrains Mono</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Body Font Size (pt)
                        </label>
                        <input
                          type="number"
                          min={8}
                          max={13}
                          step={0.5}
                          value={activeSpecification.formatting.fontSizePt}
                          onChange={(e) =>
                            updateActiveSpec((prev) => ({
                              ...prev,
                              formatting: {
                                ...prev.formatting,
                                fontSizePt: Number(e.target.value) || 10,
                              },
                            }))
                          }
                          className="w-full px-3 py-1.5 rounded border border-slate-300 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Margins (inches)
                        </label>
                        <input
                          type="number"
                          min={0.4}
                          max={1.25}
                          step={0.05}
                          value={activeSpecification.formatting.pageMarginsInches}
                          onChange={(e) =>
                            updateActiveSpec((prev) => ({
                              ...prev,
                              formatting: {
                                ...prev.formatting,
                                pageMarginsInches: Number(e.target.value) || 0.75,
                              },
                            }))
                          }
                          className="w-full px-3 py-1.5 rounded border border-slate-300 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {centerTab === 'editor' && activePart === 'part1' && (
                  <div className="space-y-4">
                    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Part I — Project &amp; Document Identity System
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Organization</label>
                          <input
                            type="text"
                            value={activeSpecification.identity.organization}
                            onChange={(e) =>
                              updateActiveSpec((p) => ({
                                ...p,
                                identity: { ...p.identity, organization: e.target.value },
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Designer</label>
                          <input
                            type="text"
                            value={activeSpecification.identity.designer}
                            onChange={(e) =>
                              updateActiveSpec((p) => ({
                                ...p,
                                identity: { ...p.identity, designer: e.target.value },
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
                          <input
                            type="text"
                            value={activeSpecification.identity.department}
                            onChange={(e) =>
                              updateActiveSpec((p) => ({
                                ...p,
                                identity: { ...p.identity, department: e.target.value },
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Project Name</label>
                          <input
                            type="text"
                            value={activeSpecification.identity.projectName}
                            onChange={(e) =>
                              updateActiveSpec((p) => ({
                                ...p,
                                identity: { ...p.identity, projectName: e.target.value },
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Project ID</label>
                          <input
                            type="text"
                            value={activeSpecification.identity.projectId}
                            onChange={(e) =>
                              updateActiveSpec((p) => ({
                                ...p,
                                identity: { ...p.identity, projectId: e.target.value },
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono-tabular"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Design Version</label>
                          <input
                            type="text"
                            value={activeSpecification.identity.designVersion}
                            onChange={(e) =>
                              updateActiveSpec((p) => ({
                                ...p,
                                identity: { ...p.identity, designVersion: e.target.value },
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono-tabular"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                          <select
                            value={activeSpecification.identity.status}
                            onChange={(e) =>
                              updateActiveSpec((p) => ({
                                ...p,
                                identity: {
                                  ...p.identity,
                                  status: e.target.value as SpecDocumentStatus,
                                },
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
                          >
                            <option value="Draft">Draft</option>
                            <option value="In Review">In Review</option>
                            <option value="Approved">Approved</option>
                            <option value="Released">Released</option>
                            <option value="Obsolete">Obsolete</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Measurement System</label>
                          <select
                            value={activeSpecification.identity.measurementSystem}
                            onChange={(e) =>
                              updateActiveSpec((p) => ({
                                ...p,
                                identity: {
                                  ...p.identity,
                                  measurementSystem: e.target.value as MeasurementSystem,
                                },
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
                          >
                            <option value="Metric">Metric</option>
                            <option value="Imperial">Imperial</option>
                          </select>
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-medium text-slate-700 mb-1">Design Classification</label>
                          <input
                            type="text"
                            value={activeSpecification.identity.designClassification}
                            onChange={(e) =>
                              updateActiveSpec((p) => ({
                                ...p,
                                identity: { ...p.identity, designClassification: e.target.value },
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                        <div>Created: {activeSpecification.identity.createdAt.slice(0, 10)}</div>
                        <div>Modified: {activeSpecification.identity.updatedAt.slice(0, 10)}</div>
                      </div>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        MIL-STD-361-1 Self-Cover &amp; Distribution Metadata
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Document Type Label</label>
                          <input
                            type="text"
                            value={activeSpecification.part1.documentTypeLabel}
                            onChange={(e) =>
                              updateActiveSpec((p) => ({
                                ...p,
                                part1: { ...p.part1, documentTypeLabel: e.target.value },
                              }))
                            }
                            placeholder="MILITARY SPECIFICATION"
                            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Measurement Sensitivity</label>
                          <input
                            type="text"
                            value={activeSpecification.part1.measurementSensitivity || ''}
                            onChange={(e) =>
                              updateActiveSpec((p) => ({
                                ...p,
                                part1: { ...p.part1, measurementSensitivity: e.target.value },
                              }))
                            }
                            placeholder="NOT MEASUREMENT SENSITIVE"
                            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Effective Date</label>
                          <input
                            type="text"
                            value={activeSpecification.part1.effectiveDate || ''}
                            onChange={(e) =>
                              updateActiveSpec((p) => ({
                                ...p,
                                part1: { ...p.part1, effectiveDate: e.target.value },
                              }))
                            }
                            placeholder="YYYY-MM-DD"
                            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono-tabular"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Superseding Notice</label>
                          <input
                            type="text"
                            value={activeSpecification.part1.supersedingNotice || ''}
                            onChange={(e) =>
                              updateActiveSpec((p) => ({
                                ...p,
                                part1: { ...p.part1, supersedingNotice: e.target.value },
                              }))
                            }
                            placeholder="SUPERSEDING MIL-XXX-XXXXX(XX)"
                            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Issuing Authority</label>
                          <input
                            type="text"
                            value={activeSpecification.part1.issuingAuthority || ''}
                            onChange={(e) =>
                              updateActiveSpec((p) => ({
                                ...p,
                                part1: { ...p.part1, issuingAuthority: e.target.value },
                              }))
                            }
                            placeholder="Organization / Issuing Authority"
                            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">AMSC Number</label>
                            <input
                              type="text"
                              value={activeSpecification.part1.amscNumber || ''}
                              onChange={(e) =>
                                updateActiveSpec((p) => ({
                                  ...p,
                                  part1: { ...p.part1, amscNumber: e.target.value },
                                }))
                              }
                              placeholder="AMSC N/A"
                              className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono-tabular"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">FSC / Area Code</label>
                            <input
                              type="text"
                              value={activeSpecification.part1.fscAreaCode || ''}
                              onChange={(e) =>
                                updateActiveSpec((p) => ({
                                  ...p,
                                  part1: { ...p.part1, fscAreaCode: e.target.value },
                                }))
                              }
                              placeholder="AREA XXXX / FSC XXXX"
                              className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono-tabular"
                            />
                          </div>
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-medium text-slate-700 mb-1">Distribution Statement</label>
                          <input
                            type="text"
                            value={activeSpecification.part1.distributionStatement}
                            onChange={(e) =>
                              updateActiveSpec((p) => ({
                                ...p,
                                part1: { ...p.part1, distributionStatement: e.target.value },
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                          />
                        </div>
                      </div>

                      <input
                        type="text"
                        value={activeSpecification.part1.subtitle}
                        onChange={(e) =>
                          updateActiveSpec((p) => ({
                            ...p,
                            part1: { ...p.part1, subtitle: e.target.value },
                          }))
                        }
                        placeholder="Subtitle"
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                      />
                      <textarea
                        rows={3}
                        value={activeSpecification.part1.abstract}
                        onChange={(e) =>
                          updateActiveSpec((p) => ({
                            ...p,
                            part1: { ...p.part1, abstract: e.target.value },
                          }))
                        }
                        placeholder="Specification abstract / executive summary..."
                        className="w-full px-2.5 py-2 rounded border border-slate-300 text-xs"
                      />
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={activeSpecification.part1.preparedBy}
                          onChange={(e) =>
                            updateActiveSpec((p) => ({
                              ...p,
                              part1: { ...p.part1, preparedBy: e.target.value },
                            }))
                          }
                          placeholder="Prepared by"
                          className="px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                        />
                        <input
                          type="text"
                          value={activeSpecification.part1.reviewedBy}
                          onChange={(e) =>
                            updateActiveSpec((p) => ({
                              ...p,
                              part1: { ...p.part1, reviewedBy: e.target.value },
                            }))
                          }
                          placeholder="Reviewed by"
                          className="px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                        />
                        <input
                          type="text"
                          value={activeSpecification.part1.approvedBy}
                          onChange={(e) =>
                            updateActiveSpec((p) => ({
                              ...p,
                              part1: { ...p.part1, approvedBy: e.target.value },
                            }))
                          }
                          placeholder="Approved by"
                          className="px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {centerTab === 'editor' && activePart === 'part2' && (
                  <div className="space-y-4">
                    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Part II — MIL-STD-1519 Notice Header &amp; Agency Control
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Notice Number</label>
                          <input
                            type="text"
                            value={activeSpecification.part2.noticeNumber || ''}
                            onChange={(e) =>
                              updateActiveSpec((p) => ({
                                ...p,
                                part2: { ...p.part2, noticeNumber: e.target.value },
                              }))
                            }
                            placeholder="NOTICE 1"
                            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono-tabular"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Notice Date</label>
                          <input
                            type="text"
                            value={activeSpecification.part2.noticeDate || ''}
                            onChange={(e) =>
                              updateActiveSpec((p) => ({
                                ...p,
                                part2: { ...p.part2, noticeDate: e.target.value },
                              }))
                            }
                            placeholder="YYYY-MM-DD"
                            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono-tabular"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Custodian</label>
                          <input
                            type="text"
                            value={activeSpecification.part2.custodian || ''}
                            onChange={(e) =>
                              updateActiveSpec((p) => ({
                                ...p,
                                part2: { ...p.part2, custodian: e.target.value },
                              }))
                            }
                            placeholder="Army - XX / Navy - XX / Air Force - XX"
                            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Preparing Activity</label>
                          <input
                            type="text"
                            value={activeSpecification.part2.preparingActivity || ''}
                            onChange={(e) =>
                              updateActiveSpec((p) => ({
                                ...p,
                                part2: { ...p.part2, preparingActivity: e.target.value },
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Review Activities</label>
                          <input
                            type="text"
                            value={activeSpecification.part2.reviewActivities || ''}
                            onChange={(e) =>
                              updateActiveSpec((p) => ({
                                ...p,
                                part2: { ...p.part2, reviewActivities: e.target.value },
                              }))
                            }
                            placeholder="DLA - XX / OSD - XX"
                            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Project Number</label>
                            <input
                              type="text"
                              value={activeSpecification.part2.projectNumber || ''}
                              onChange={(e) =>
                                updateActiveSpec((p) => ({
                                  ...p,
                                  part2: { ...p.part2, projectNumber: e.target.value },
                                }))
                              }
                              className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono-tabular"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">FSC</label>
                            <input
                              type="text"
                              value={activeSpecification.part2.fsc || ''}
                              onChange={(e) =>
                                updateActiveSpec((p) => ({
                                  ...p,
                                  part2: { ...p.part2, fsc: e.target.value },
                                }))
                              }
                              className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono-tabular"
                            />
                          </div>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">1. Pen and Ink Change</label>
                        <textarea
                          rows={2}
                          value={activeSpecification.part2.penAndInkChange || ''}
                          onChange={(e) =>
                            updateActiveSpec((p) => ({
                              ...p,
                              part2: { ...p.part2, penAndInkChange: e.target.value },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">2. Revised &amp; Superseded Pages Summary</label>
                        <textarea
                          rows={2}
                          value={activeSpecification.part2.pageControlSummary}
                          onChange={(e) =>
                            updateActiveSpec((p) => ({
                              ...p,
                              part2: { ...p.part2, pageControlSummary: e.target.value },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">3. Retention Instruction</label>
                          <textarea
                            rows={2}
                            value={activeSpecification.part2.retentionInstruction || ''}
                            onChange={(e) =>
                              updateActiveSpec((p) => ({
                                ...p,
                                part2: { ...p.part2, retentionInstruction: e.target.value },
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">4. Verification Clause</label>
                          <textarea
                            rows={2}
                            value={activeSpecification.part2.verificationClause || ''}
                            onChange={(e) =>
                              updateActiveSpec((p) => ({
                                ...p,
                                part2: { ...p.part2, verificationClause: e.target.value },
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Revised &amp; Superseded Pages Matrix
                        </h3>
                        <button
                          type="button"
                          onClick={() =>
                            updateActiveSpec((p) => ({
                              ...p,
                              part2: {
                                ...p.part2,
                                pageControlTable: [
                                  ...p.part2.pageControlTable,
                                  {
                                    id: generateId('pgc'),
                                    sectionOrPage: 'New Page',
                                    revision: p.identity.documentRevision,
                                    date: new Date().toISOString().slice(0, 10),
                                    status: 'Active',
                                    supersededPage: '(NEW PAGE)',
                                    supersededDate: '—',
                                  },
                                ],
                              },
                            }))
                          }
                          className="px-2.5 py-1 rounded bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                        >
                          + Add Page Row
                        </button>
                      </div>
                      <div className="space-y-2">
                        {activeSpecification.part2.pageControlTable.map((row, idx) => (
                          <div key={row.id} className="grid grid-cols-12 gap-1.5 items-center border border-slate-200 rounded p-2">
                            <input
                              type="text"
                              value={row.sectionOrPage}
                              onChange={(e) =>
                                updateActiveSpec((p) => ({
                                  ...p,
                                  part2: {
                                    ...p.part2,
                                    pageControlTable: p.part2.pageControlTable.map((r, i) =>
                                      i === idx ? { ...r, sectionOrPage: e.target.value } : r
                                    ),
                                  },
                                }))
                              }
                              placeholder="New Page"
                              className="col-span-3 px-2 py-1 border border-slate-200 rounded text-xs"
                            />
                            <input
                              type="text"
                              value={row.date}
                              onChange={(e) =>
                                updateActiveSpec((p) => ({
                                  ...p,
                                  part2: {
                                    ...p.part2,
                                    pageControlTable: p.part2.pageControlTable.map((r, i) =>
                                      i === idx ? { ...r, date: e.target.value } : r
                                    ),
                                  },
                                }))
                              }
                              placeholder="Date"
                              className="col-span-2 px-2 py-1 border border-slate-200 rounded text-xs font-mono-tabular"
                            />
                            <input
                              type="text"
                              value={row.supersededPage || ''}
                              onChange={(e) =>
                                updateActiveSpec((p) => ({
                                  ...p,
                                  part2: {
                                    ...p.part2,
                                    pageControlTable: p.part2.pageControlTable.map((r, i) =>
                                      i === idx ? { ...r, supersededPage: e.target.value } : r
                                    ),
                                  },
                                }))
                              }
                              placeholder="Superseded Page"
                              className="col-span-4 px-2 py-1 border border-slate-200 rounded text-xs"
                            />
                            <input
                              type="text"
                              value={row.supersededDate || ''}
                              onChange={(e) =>
                                updateActiveSpec((p) => ({
                                  ...p,
                                  part2: {
                                    ...p.part2,
                                    pageControlTable: p.part2.pageControlTable.map((r, i) =>
                                      i === idx ? { ...r, supersededDate: e.target.value } : r
                                    ),
                                  },
                                }))
                              }
                              placeholder="Sup. Date"
                              className="col-span-2 px-2 py-1 border border-slate-200 rounded text-xs font-mono-tabular"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateActiveSpec((p) => ({
                                  ...p,
                                  part2: {
                                    ...p.part2,
                                    pageControlTable: p.part2.pageControlTable.filter((_, i) => i !== idx),
                                  },
                                }))
                              }
                              className="col-span-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Revision History Log
                        </h3>
                        <button
                          type="button"
                          onClick={() =>
                            updateActiveSpec((p) => ({
                              ...p,
                              part2: {
                                ...p.part2,
                                revisionLog: [
                                  ...p.part2.revisionLog,
                                  {
                                    id: generateId('rev'),
                                    revision: p.identity.documentRevision,
                                    date: new Date().toISOString().slice(0, 10),
                                    author: p.identity.designer || 'Designer',
                                    summaryOfChanges: '',
                                    affectedSections: 'Part III',
                                  },
                                ],
                              },
                            }))
                          }
                          className="px-2.5 py-1 rounded bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                        >
                          + Add Revision Row
                        </button>
                      </div>
                      <div className="space-y-2">
                        {activeSpecification.part2.revisionLog.map((rev, idx) => (
                          <div key={rev.id} className="grid grid-cols-12 gap-2 items-center border border-slate-200 rounded p-2">
                            <input
                              type="text"
                              value={rev.revision}
                              onChange={(e) =>
                                updateActiveSpec((p) => ({
                                  ...p,
                                  part2: {
                                    ...p.part2,
                                    revisionLog: p.part2.revisionLog.map((r, i) =>
                                      i === idx ? { ...r, revision: e.target.value } : r
                                    ),
                                  },
                                }))
                              }
                              className="col-span-2 px-2 py-1 border border-slate-200 rounded text-xs font-mono-tabular"
                            />
                            <input
                              type="text"
                              value={rev.date}
                              onChange={(e) =>
                                updateActiveSpec((p) => ({
                                  ...p,
                                  part2: {
                                    ...p.part2,
                                    revisionLog: p.part2.revisionLog.map((r, i) =>
                                      i === idx ? { ...r, date: e.target.value } : r
                                    ),
                                  },
                                }))
                              }
                              className="col-span-3 px-2 py-1 border border-slate-200 rounded text-xs font-mono-tabular"
                            />
                            <input
                              type="text"
                              value={rev.summaryOfChanges}
                              onChange={(e) =>
                                updateActiveSpec((p) => ({
                                  ...p,
                                  part2: {
                                    ...p.part2,
                                    revisionLog: p.part2.revisionLog.map((r, i) =>
                                      i === idx ? { ...r, summaryOfChanges: e.target.value } : r
                                    ),
                                  },
                                }))
                              }
                              placeholder="Summary of changes..."
                              className="col-span-6 px-2 py-1 border border-slate-200 rounded text-xs"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateActiveSpec((p) => ({
                                  ...p,
                                  part2: {
                                    ...p.part2,
                                    revisionLog: p.part2.revisionLog.filter((_, i) => i !== idx),
                                  },
                                }))
                              }
                              className="col-span-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {centerTab === 'editor' && activePart === 'part3' && activeBodySection && (
                  <div className="space-y-4">
                    {/* Section Navigation Pills */}
                    <div className="flex flex-wrap gap-1.5">
                      {activeSpecification.part3.sections.map((sec) => (
                        <button
                          key={sec.id}
                          type="button"
                          onClick={() => setActiveSectionKey(sec.key)}
                          className={`px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                            activeBodySection.key === sec.key
                              ? 'bg-slate-900 text-white'
                              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {sec.number} {sec.title}
                        </button>
                      ))}
                    </div>

                    {/* AI Actions Toolbar (Section 1.8) */}
                    <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                          <Sparkles className="w-3.5 h-3.5 text-slate-900" />
                          AI Specification Actions
                          {aiBusyLabel && (
                            <span className="text-slate-500 font-normal">· Running {aiBusyLabel}...</span>
                          )}
                        </span>
                        <button
                          type="button"
                          disabled={Boolean(aiBusyLabel)}
                          onClick={() => void handleRunAiSpecReview()}
                          className="px-2.5 py-1 rounded bg-slate-900 text-white text-[11px] font-semibold hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                        >
                          AI Specification Review
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {AI_ACTION_BUTTONS.map((btn) => (
                          <button
                            key={btn.id}
                            type="button"
                            disabled={Boolean(aiBusyLabel)}
                            onClick={() => void handleTriggerAiAction(btn.id, btn.label)}
                            className="px-2 py-1 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-medium text-slate-700 disabled:opacity-50 cursor-pointer"
                          >
                            {btn.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Active Section Header & Subsections */}
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-slate-900">
                        Section {activeBodySection.number} — {activeBodySection.title}
                      </h2>
                      <button
                        type="button"
                        onClick={() => {
                          const newSub: SpecSubsection = {
                            id: generateId('sub'),
                            title: 'New Subsection',
                            blocks: [
                              createDefaultBlock(
                                'paragraph',
                                activeSpecification.identity.measurementSystem
                              ),
                            ],
                            children: [],
                          };
                          updateActiveSpec((prev) => ({
                            ...prev,
                            part3: {
                              ...prev.part3,
                              sections: prev.part3.sections.map((s) =>
                                s.id === activeBodySection.id
                                  ? { ...s, subsections: [...s.subsections, newSub] }
                                  : s
                              ),
                            },
                          }));
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add Subsection
                      </button>
                    </div>

                    <div className="space-y-3">
                      {activeBodySection.subsections.map((sub, idx) => {
                        const major = activeBodySection.number.replace(/\.0$/, '');
                        return renderSubsectionEditor(sub, `${major}.${idx + 1}`, 0);
                      })}
                    </div>
                  </div>
                )}

                {centerTab === 'editor' && activePart === 'part4' && (
                  <div className="space-y-4">
                    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Part IV — Specification Sheet Matrix
                        </h3>
                        <button
                          type="button"
                          onClick={() =>
                            updateActiveSpec((p) => ({
                              ...p,
                              part4: {
                                ...p.part4,
                                specSheetEntries: [
                                  ...p.part4.specSheetEntries,
                                  {
                                    id: generateId('sse'),
                                    parameter: '',
                                    specification: '',
                                    unitOrMethod: '',
                                  },
                                ],
                              },
                            }))
                          }
                          className="px-2.5 py-1 rounded bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                        >
                          + Add Parameter
                        </button>
                      </div>
                      <div className="space-y-2">
                        {activeSpecification.part4.specSheetEntries.map((entry, idx) => (
                          <div key={entry.id} className="grid grid-cols-12 gap-2 items-center">
                            <input
                              type="text"
                              value={entry.parameter}
                              onChange={(e) =>
                                updateActiveSpec((p) => ({
                                  ...p,
                                  part4: {
                                    ...p.part4,
                                    specSheetEntries: p.part4.specSheetEntries.map((r, i) =>
                                      i === idx ? { ...r, parameter: e.target.value } : r
                                    ),
                                  },
                                }))
                              }
                              placeholder="Parameter"
                              className="col-span-4 px-2 py-1.5 border border-slate-300 rounded text-xs"
                            />
                            <input
                              type="text"
                              value={entry.specification}
                              onChange={(e) =>
                                updateActiveSpec((p) => ({
                                  ...p,
                                  part4: {
                                    ...p.part4,
                                    specSheetEntries: p.part4.specSheetEntries.map((r, i) =>
                                      i === idx ? { ...r, specification: e.target.value } : r
                                    ),
                                  },
                                }))
                              }
                              placeholder="Specification value"
                              className="col-span-4 px-2 py-1.5 border border-slate-300 rounded text-xs"
                            />
                            <input
                              type="text"
                              value={entry.unitOrMethod}
                              onChange={(e) =>
                                updateActiveSpec((p) => ({
                                  ...p,
                                  part4: {
                                    ...p.part4,
                                    specSheetEntries: p.part4.specSheetEntries.map((r, i) =>
                                      i === idx ? { ...r, unitOrMethod: e.target.value } : r
                                    ),
                                  },
                                }))
                              }
                              placeholder="Unit / Method"
                              className="col-span-3 px-2 py-1.5 border border-slate-300 rounded text-xs font-mono-tabular"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateActiveSpec((p) => ({
                                  ...p,
                                  part4: {
                                    ...p.part4,
                                    specSheetEntries: p.part4.specSheetEntries.filter(
                                      (_, i) => i !== idx
                                    ),
                                  },
                                }))
                              }
                              className="col-span-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        DD Form 672 Compliance, Clauses &amp; Engineering Notes
                      </h3>
                      <div className="space-y-2.5">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Approval Line</label>
                          <input
                            type="text"
                            value={activeSpecification.part4.approvalLine || ''}
                            onChange={(e) =>
                              updateActiveSpec((p) => ({
                                ...p,
                                part4: { ...p.part4, approvalLine: e.target.value },
                              }))
                            }
                            placeholder="Form Approved — OMB No. 0704-0188"
                            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Procurement Clause</label>
                          <textarea
                            rows={2}
                            value={activeSpecification.part4.procurementClause || ''}
                            onChange={(e) =>
                              updateActiveSpec((p) => ({
                                ...p,
                                part4: { ...p.part4, procurementClause: e.target.value },
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Sheet Requirements (one per line)
                          </label>
                          <textarea
                            rows={3}
                            value={(activeSpecification.part4.sheetRequirements || []).join('\n')}
                            onChange={(e) =>
                              updateActiveSpec((p) => ({
                                ...p,
                                part4: {
                                  ...p.part4,
                                  sheetRequirements: e.target.value
                                    .split('\n')
                                    .map((line) => line.trim())
                                    .filter(Boolean),
                                },
                              }))
                            }
                            placeholder="1. MATERIAL: ..."
                            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Engineering Notes (one per line)
                          </label>
                          <textarea
                            rows={4}
                            value={(activeSpecification.part4.engineeringNotes || []).join('\n')}
                            onChange={(e) =>
                              updateActiveSpec((p) => ({
                                ...p,
                                part4: {
                                  ...p.part4,
                                  engineeringNotes: e.target.value
                                    .split('\n')
                                    .map((line) => line.trim())
                                    .filter(Boolean),
                                },
                              }))
                            }
                            placeholder="Dimensions are in inches unless otherwise specified."
                            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        DD Form 672 Title Block &amp; Engineering Drawing Metadata
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        <input
                          type="text"
                          value={activeSpecification.part4.titleBlock.drawingNumber}
                          onChange={(e) =>
                            updateActiveSpec((p) => ({
                              ...p,
                              part4: {
                                ...p.part4,
                                titleBlock: { ...p.part4.titleBlock, drawingNumber: e.target.value },
                              },
                            }))
                          }
                          placeholder="Drawing Number"
                          className="px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono-tabular"
                        />
                        <input
                          type="text"
                          value={activeSpecification.part4.titleBlock.specSheetNumber || ''}
                          onChange={(e) =>
                            updateActiveSpec((p) => ({
                              ...p,
                              part4: {
                                ...p.part4,
                                titleBlock: { ...p.part4.titleBlock, specSheetNumber: e.target.value },
                              },
                            }))
                          }
                          placeholder="Spec Sheet No. (MSXXXXX)"
                          className="px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono-tabular"
                        />
                        <input
                          type="text"
                          value={activeSpecification.part4.titleBlock.fsc || ''}
                          onChange={(e) =>
                            updateActiveSpec((p) => ({
                              ...p,
                              part4: {
                                ...p.part4,
                                titleBlock: { ...p.part4.titleBlock, fsc: e.target.value },
                              },
                            }))
                          }
                          placeholder="FSC (e.g. 5315)"
                          className="px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono-tabular"
                        />
                        <input
                          type="text"
                          value={activeSpecification.part4.titleBlock.preparingActivity || ''}
                          onChange={(e) =>
                            updateActiveSpec((p) => ({
                              ...p,
                              part4: {
                                ...p.part4,
                                titleBlock: { ...p.part4.titleBlock, preparingActivity: e.target.value },
                              },
                            }))
                          }
                          placeholder="Preparing Activity"
                          className="px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                        />
                        <input
                          type="text"
                          value={activeSpecification.part4.titleBlock.custodian || ''}
                          onChange={(e) =>
                            updateActiveSpec((p) => ({
                              ...p,
                              part4: {
                                ...p.part4,
                                titleBlock: { ...p.part4.titleBlock, custodian: e.target.value },
                              },
                            }))
                          }
                          placeholder="Custodian"
                          className="px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                        />
                        <input
                          type="text"
                          value={activeSpecification.part4.titleBlock.reviewActivities || ''}
                          onChange={(e) =>
                            updateActiveSpec((p) => ({
                              ...p,
                              part4: {
                                ...p.part4,
                                titleBlock: { ...p.part4.titleBlock, reviewActivities: e.target.value },
                              },
                            }))
                          }
                          placeholder="Review Activities"
                          className="px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                        />
                        <input
                          type="text"
                          value={activeSpecification.part4.titleBlock.userActivities || ''}
                          onChange={(e) =>
                            updateActiveSpec((p) => ({
                              ...p,
                              part4: {
                                ...p.part4,
                                titleBlock: { ...p.part4.titleBlock, userActivities: e.target.value },
                              },
                            }))
                          }
                          placeholder="User Activities"
                          className="px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                        />
                        <input
                          type="text"
                          value={activeSpecification.part4.titleBlock.scale}
                          onChange={(e) =>
                            updateActiveSpec((p) => ({
                              ...p,
                              part4: {
                                ...p.part4,
                                titleBlock: { ...p.part4.titleBlock, scale: e.target.value },
                              },
                            }))
                          }
                          placeholder="Scale (e.g. 1:1)"
                          className="px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono-tabular"
                        />
                        <select
                          value={activeSpecification.part4.titleBlock.projection}
                          onChange={(e) =>
                            updateActiveSpec((p) => ({
                              ...p,
                              part4: {
                                ...p.part4,
                                titleBlock: {
                                  ...p.part4.titleBlock,
                                  projection: e.target.value as
                                    | 'Third Angle'
                                    | 'First Angle'
                                    | 'Isometric',
                                },
                              },
                            }))
                          }
                          className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
                        >
                          <option value="Third Angle">Third Angle</option>
                          <option value="First Angle">First Angle</option>
                          <option value="Isometric">Isometric</option>
                        </select>
                        <input
                          type="text"
                          value={activeSpecification.part4.titleBlock.toleranceStandard}
                          onChange={(e) =>
                            updateActiveSpec((p) => ({
                              ...p,
                              part4: {
                                ...p.part4,
                                titleBlock: {
                                  ...p.part4.titleBlock,
                                  toleranceStandard: e.target.value,
                                },
                              },
                            }))
                          }
                          placeholder="Tolerance Standard"
                          className="px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                        />
                        <input
                          type="text"
                          value={activeSpecification.part4.titleBlock.drawnBy}
                          onChange={(e) =>
                            updateActiveSpec((p) => ({
                              ...p,
                              part4: {
                                ...p.part4,
                                titleBlock: { ...p.part4.titleBlock, drawnBy: e.target.value },
                              },
                            }))
                          }
                          placeholder="Drawn by"
                          className="px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                        />
                        <input
                          type="text"
                          value={activeSpecification.part4.titleBlock.checkedBy}
                          onChange={(e) =>
                            updateActiveSpec((p) => ({
                              ...p,
                              part4: {
                                ...p.part4,
                                titleBlock: { ...p.part4.titleBlock, checkedBy: e.target.value },
                              },
                            }))
                          }
                          placeholder="Checked by"
                          className="px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                        />
                        <input
                          type="text"
                          value={activeSpecification.part4.titleBlock.approvedBy}
                          onChange={(e) =>
                            updateActiveSpec((p) => ({
                              ...p,
                              part4: {
                                ...p.part4,
                                titleBlock: { ...p.part4.titleBlock, approvedBy: e.target.value },
                              },
                            }))
                          }
                          placeholder="Approved by"
                          className="px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                        />
                        <input
                          type="text"
                          value={activeSpecification.part4.titleBlock.sheetCount || ''}
                          onChange={(e) =>
                            updateActiveSpec((p) => ({
                              ...p,
                              part4: {
                                ...p.part4,
                                titleBlock: { ...p.part4.titleBlock, sheetCount: e.target.value },
                              },
                            }))
                          }
                          placeholder="Page 1 of 1 (DD Form 672)"
                          className="px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                        />
                      </div>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Part IV Drawing &amp; Visual Blocks
                        </h3>
                        <button
                          type="button"
                          onClick={() =>
                            updateActiveSpec((p) => ({
                              ...p,
                              part4: {
                                ...p.part4,
                                blocks: [
                                  ...p.part4.blocks,
                                  createDefaultBlock('drawing', p.identity.measurementSystem),
                                ],
                              },
                            }))
                          }
                          className="px-2.5 py-1 rounded bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                        >
                          + Add Drawing Block
                        </button>
                      </div>
                      <div className="space-y-2.5">
                        {activeSpecification.part4.blocks.map((blk, bIdx) => (
                          <SpecBlockEditor
                            key={blk.id}
                            block={blk}
                            index={bIdx}
                            total={activeSpecification.part4.blocks.length}
                            onChange={(nextBlk) =>
                              updateActiveSpec((p) => ({
                                ...p,
                                part4: {
                                  ...p.part4,
                                  blocks: p.part4.blocks.map((b, i) => (i === bIdx ? nextBlk : b)),
                                },
                              }))
                            }
                            onDuplicate={() =>
                              updateActiveSpec((p) => ({
                                ...p,
                                part4: {
                                  ...p.part4,
                                  blocks: [
                                    ...p.part4.blocks,
                                    { ...(JSON.parse(JSON.stringify(blk)) as SpecBlock), id: generateId('blk') },
                                  ],
                                },
                              }))
                            }
                            onDelete={() =>
                              updateActiveSpec((p) => ({
                                ...p,
                                part4: {
                                  ...p.part4,
                                  blocks: p.part4.blocks.filter((_, i) => i !== bIdx),
                                },
                              }))
                            }
                            onMove={(dir) => {
                              const tIdx = bIdx + dir;
                              if (tIdx < 0 || tIdx >= activeSpecification.part4.blocks.length) return;
                              updateActiveSpec((p) => {
                                const next = [...p.part4.blocks];
                                const [m] = next.splice(bIdx, 1);
                                next.splice(tIdx, 0, m);
                                return { ...p, part4: { ...p.part4, blocks: next } };
                              });
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          )
        ) : /* DESIGN BRIEF BUILDER MODE */ !activeDesignBrief ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
            <Layers className="w-10 h-10 text-slate-300" />
            <h2 className="text-base font-bold text-slate-900">Design Brief Builder</h2>
            <p className="text-xs text-slate-500 max-w-sm">
              Create concise engineering and industrial design briefs linked to your projects and specifications.
            </p>
            <button
              type="button"
              onClick={() => createDesignBrief({ projectId: projects[0]?.id })}
              className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
            >
              + New Design Brief
            </button>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  type="text"
                  value={activeDesignBrief.title}
                  onChange={(e) =>
                    updateDesignBrief(activeDesignBrief.id, (b) => ({
                      ...b,
                      title: e.target.value,
                    }))
                  }
                  className="flex-1 text-sm font-bold text-slate-900 px-2.5 py-1.5 rounded border border-slate-200"
                />
                <button
                  type="button"
                  disabled={Boolean(aiBusyLabel)}
                  onClick={() => void handleRunBriefAi()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {aiBusyLabel ? 'Refining...' : 'Refine Brief with AI'}
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <input
                  type="text"
                  value={activeDesignBrief.documentId}
                  onChange={(e) =>
                    updateDesignBrief(activeDesignBrief.id, (b) => ({
                      ...b,
                      documentId: e.target.value,
                    }))
                  }
                  placeholder="Document ID"
                  className="px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono-tabular"
                />
                <input
                  type="text"
                  value={activeDesignBrief.revision}
                  onChange={(e) =>
                    updateDesignBrief(activeDesignBrief.id, (b) => ({
                      ...b,
                      revision: e.target.value,
                    }))
                  }
                  placeholder="Rev"
                  className="px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono-tabular"
                />
                <select
                  value={activeDesignBrief.linkedProjectId || ''}
                  onChange={(e) =>
                    updateDesignBrief(activeDesignBrief.id, (b) => ({
                      ...b,
                      linkedProjectId: e.target.value || undefined,
                    }))
                  }
                  className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
                >
                  <option value="">Link Project...</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.projectName}
                    </option>
                  ))}
                </select>
                <select
                  value={activeDesignBrief.template}
                  onChange={(e) =>
                    updateDesignBrief(activeDesignBrief.id, (b) => ({
                      ...b,
                      template: e.target.value as BriefTemplateId,
                    }))
                  }
                  className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
                >
                  <option value="standard_brief">Standard Brief</option>
                  <option value="modern_brief">Modern Brief</option>
                  <option value="minimal_brief">Minimal Brief</option>
                  <option value="technical_brief">Technical Brief</option>
                </select>
              </div>
            </div>

            {(
              [
                ['executiveSummary', '1. Executive Summary'],
                ['problemStatement', '2. Problem Statement & Opportunity'],
                ['designObjectives', '3. Design Objectives'],
                ['constraintsAndScope', '4. Constraints & Scope Boundaries'],
                ['deliverablesAndMilestones', '5. Deliverables & Milestones'],
                ['closingSignoff', '6. Closing Sign-off'],
              ] as const
            ).map(([field, label]) => (
              <div key={field} className="bg-white border border-slate-200 rounded-xl p-4 space-y-1.5">
                <label className="block text-xs font-semibold text-slate-800">{label}</label>
                <textarea
                  rows={field === 'closingSignoff' ? 2 : 4}
                  value={activeDesignBrief.content[field]}
                  onChange={(e) =>
                    updateDesignBrief(activeDesignBrief.id, (b) => ({
                      ...b,
                      content: { ...b.content, [field]: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 rounded border border-slate-300 text-xs text-slate-800 leading-relaxed"
                />
              </div>
            ))}
          </div>
        )}
      </main>

      {/* RIGHT PANEL: LIVE PAGINATED PREVIEW */}
      <section className="lg:col-span-4 xl:col-span-5 flex flex-col min-h-0">
        {builderMode === 'specs' && activeSpecification ? (
          <PaginatedPaperPreview
            blocks={specPreviewBlocks}
            pageMarginsInches={activeSpecification.formatting.pageMarginsInches}
            paperColor={activeSpecification.formatting.paperColor}
            documentTitle={activeSpecification.name}
            isExportingDocx={exportingDocx}
            isExportingDrive={exportingDrive}
            driveWebViewLink={activeSpecification.driveWebViewLink}
            driveSyncStatus={activeSpecification.driveSyncStatus}
            onExportDocx={async () => {
              setExportingDocx(true);
              try {
                await exportSpecificationToDocx(activeSpecification);
              } finally {
                setExportingDocx(false);
              }
            }}
            onExportPdf={() => exportSpecificationToPdf(activeSpecification)}
            onExportDrive={async () => {
              setExportingDrive(true);
              try {
                await exportSpecToDrive(activeSpecification.id);
              } finally {
                setExportingDrive(false);
              }
            }}
          />
        ) : builderMode === 'briefs' && activeDesignBrief ? (
          <PaginatedPaperPreview
            blocks={briefPreviewBlocks}
            pageMarginsInches={activeDesignBrief.formatting.pageMarginsInches}
            paperColor={activeDesignBrief.formatting.paperColor}
            documentTitle={activeDesignBrief.title}
            isExportingDocx={exportingDocx}
            isExportingDrive={exportingDrive}
            driveWebViewLink={activeDesignBrief.driveWebViewLink}
            driveSyncStatus={activeDesignBrief.driveSyncStatus}
            onExportDocx={async () => {
              setExportingDocx(true);
              try {
                await exportDesignBriefToDocx(activeDesignBrief);
              } finally {
                setExportingDocx(false);
              }
            }}
            onExportPdf={() => exportDesignBriefToPdf(activeDesignBrief)}
            onExportDrive={async () => {
              setExportingDrive(true);
              try {
                await exportBriefToDrive(activeDesignBrief.id);
              } finally {
                setExportingDrive(false);
              }
            }}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center bg-slate-100 border-l border-slate-200 p-8 text-center text-xs text-slate-500">
            Select or create a specification or design brief to inspect its live multi-page preview.
          </div>
        )}
      </section>

      {/* Increment Revision Modal */}
      {revModalOpen && activeSpecification && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-slate-700" />
              <h3 className="text-sm font-bold text-slate-900">
                Create New Revision (Current: Rev {activeSpecification.identity.documentRevision})
              </h3>
            </div>
            <p className="text-xs text-slate-600">
              Snapshots the current revision to Document History, increments the revision letter, and logs the change in Part II.
            </p>
            <textarea
              rows={3}
              value={revNote}
              onChange={(e) => setRevNote(e.target.value)}
              placeholder="Summary of changes for Part II Revision Log..."
              className="w-full px-3 py-2 rounded border border-slate-300 text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRevModalOpen(false)}
                className="px-3 py-1.5 rounded border border-slate-300 text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  incrementSpecificationRevision(activeSpecification.id, revNote);
                  setRevNote('');
                  setRevModalOpen(false);
                }}
                className="px-3.5 py-1.5 rounded bg-slate-900 text-white text-xs font-semibold cursor-pointer"
              >
                Save Revision
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI Proposed Diff Review Modal */}
      <AiDiffModal
        isOpen={Boolean(pendingAiDiff)}
        title={pendingAiDiff ? `AI Proposal: ${pendingAiDiff.actionLabel}` : ''}
        subtitle={
          pendingAiDiff
            ? `Target: Section ${pendingAiDiff.targetSectionKey.replace('_', ' ')}`
            : undefined
        }
        rationale={pendingAiDiff?.result.rationale}
        warnings={pendingAiDiff?.result.warnings}
        applyLabel="Insert Proposed Blocks"
        onApply={handleApplyAiDiff}
        onDiscard={() => setPendingAiDiff(null)}
      >
        {pendingAiDiff && (
          <div className="space-y-2.5">
            <div className="text-xs text-slate-600">
              AI-generated measurements, material properties, and performance requirements remain tagged as{' '}
              <strong className="text-amber-800">AI Proposed</strong> until you confirm them in the editor.
            </div>
            {pendingAiDiff.result.proposedBlocks.map((blk) => (
              <div
                key={blk.id}
                className={`p-3 rounded-lg border text-xs ${
                  blk.proposed
                    ? 'bg-amber-50/70 border-amber-300'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-mono-tabular font-semibold uppercase text-[10.5px] text-slate-700">
                    {blk.type}
                  </span>
                  {blk.proposed && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-200/80 text-amber-950 text-[10px] font-semibold">
                      PROPOSED
                    </span>
                  )}
                </div>
                <pre className="whitespace-pre-wrap font-sans text-slate-800">
                  {blk.type === 'requirement'
                    ? `[${blk.reqId}] ${blk.title}: ${blk.statement}`
                    : blk.type === 'dimension'
                      ? `${blk.parameter}: ${blk.nominal} ${blk.tolerance} ${blk.unit}`
                      : blk.type === 'material'
                        ? `${blk.materialName} (${blk.specificationGrade}) — ${blk.properties}`
                        : 'text' in blk
                          ? blk.text
                          : ''}
                </pre>
              </div>
            ))}
          </div>
        )}
      </AiDiffModal>
    </div>
  );
}
