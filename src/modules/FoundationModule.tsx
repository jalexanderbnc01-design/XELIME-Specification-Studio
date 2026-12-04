import React, { useMemo, useRef, useState } from 'react';
import {
  Award,
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  Copy,
  Download,
  FilePlus2,
  GitBranch,
  Layers,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { useStudio } from '../store/StudioContext';
import {
  ComponentMaturityEntry,
  DesignMaturityLevel,
  FoundationAiAction,
  FoundationDocumentTypeId,
  FoundationLifecycleStage,
  FoundationRecord,
  FoundationSectionKey,
  FoundationSectionsData,
  SpecDisciplineId,
} from '../types/spec';
import { SPEC_DISCIPLINE_LIST } from '../data/specProfiles';
import {
  DESIGN_MATURITY_SCALE,
  DISCIPLINE_FOUNDATION_ADAPTATIONS,
  FOUNDATION_DOCUMENT_TYPES,
  FOUNDATION_LIFECYCLE_STAGES,
  FOUNDATION_SECTION_DEFS,
  FOUNDATION_WORKFLOW_LIBRARY,
  FoundationToSpecTransferSelection,
  WorkflowPreset,
  buildFoundationMarkdown,
  createEmptyFoundationSections,
  createWorkflowFromPreset,
  getDocumentTypeMeta,
  getMaturityMeta,
  normalizeFoundationRecord,
} from '../data/foundationData';
import { generateId } from '../data/defaultSpecData';
import { PaginatedPaperPreview } from '../components/PaginatedPaperPreview';
import { buildFoundationPreviewBlocks } from '../components/SpecPreviewBuilder';
import {
  exportFoundationToDocx,
  exportFoundationToMarkdown,
  exportFoundationToPdf,
} from '../services/specExport';
import {
  FoundationAiPatch,
  FoundationAiResult,
  runFoundationAiAction,
} from '../services/specAiService';
import {
  AdvanceMaturityModal,
  FoundationToSpecModal,
  NewFoundationModal,
  ResetFoundationModal,
  WorkflowPickerModal,
} from '../components/FoundationModals';
import {
  DesignLockMatrixEditor,
  FoundationAiPanel,
  ReferenceLibraryEditor,
  SectionWorkflowPanel,
} from '../components/FoundationWorkspacePanels';

const ALL_SECTIONS: FoundationSectionKey[] = [
  '01',
  '02',
  '03',
  '04',
  '05',
  '06',
  '07',
  '08',
  '09',
  '10',
];

export function FoundationModule() {
  const {
    profile,
    projects,
    foundations,
    activeFoundation,
    setActiveFoundationId,
    createFoundation,
    updateFoundation,
    duplicateFoundation,
    deleteFoundation,
    createSpecificationFromFoundation,
    setActiveModule,
  } = useStudio();

  const [projectFilterId, setProjectFilterId] = useState<string>('all');
  const [mobilePane, setMobilePane] = useState<'editor' | 'preview'>('editor');
  const [expandedSections, setExpandedSections] = useState<
    Record<FoundationSectionKey, boolean>
  >({
    '01': true,
    '02': true,
    '03': true,
    '04': true,
    '05': true,
    '06': false,
    '07': false,
    '08': false,
    '09': false,
    '10': true,
  });
  const [activeSectionKey, setActiveSectionKey] = useState<FoundationSectionKey>('01');
  const [componentMaturityOpen, setComponentMaturityOpen] = useState(false);

  // Modals
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [workflowModalSection, setWorkflowModalSection] =
    useState<FoundationSectionKey | null>(null);
  const [maturityModalOpen, setMaturityModalOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [specTransferModalOpen, setSpecTransferModalOpen] = useState(false);

  // Toolbar feedback
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [copiedFeedback, setCopiedFeedback] = useState(false);
  const [exportingDocx, setExportingDocx] = useState(false);

  // AI state
  const [aiBusyAction, setAiBusyAction] = useState<FoundationAiAction | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<FoundationAiResult | null>(null);

  const sectionRefs = useRef<Partial<Record<FoundationSectionKey, HTMLDivElement | null>>>(
    {}
  );

  const normalizedActive = useMemo(
    () => (activeFoundation ? normalizeFoundationRecord(activeFoundation) : undefined),
    [activeFoundation]
  );

  const filteredFoundations = useMemo(() => {
    if (projectFilterId === 'all') return foundations;
    if (projectFilterId === 'unlinked') {
      return foundations.filter((f) => !f.projectId);
    }
    return foundations.filter((f) => f.projectId === projectFilterId);
  }, [foundations, projectFilterId]);

  const previewBlocks = useMemo(
    () => (normalizedActive ? buildFoundationPreviewBlocks(normalizedActive) : []),
    [normalizedActive]
  );

  const disciplineId: SpecDisciplineId =
    normalizedActive?.disciplineProfile || 'industrial_design';
  const adapt =
    DISCIPLINE_FOUNDATION_ADAPTATIONS[disciplineId] ||
    DISCIPLINE_FOUNDATION_ADAPTATIONS.industrial_design;

  const updateActive = (updater: (prev: FoundationRecord) => FoundationRecord) => {
    if (!normalizedActive) return;
    updateFoundation(normalizedActive.id, (raw) => updater(normalizeFoundationRecord(raw)));
  };

  const updateSectionField = <K extends keyof FoundationSectionsData>(
    sectionKey: K,
    patch: Partial<FoundationSectionsData[K]>
  ) => {
    updateActive((prev) => {
      const sec = prev.sections!;
      return {
        ...prev,
        sections: {
          ...sec,
          [sectionKey]: {
            ...sec[sectionKey],
            ...patch,
          },
        },
      };
    });
  };

  const toggleSection = (key: FoundationSectionKey) => {
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));
    setActiveSectionKey(key);
  };

  const jumpToSection = (key: FoundationSectionKey) => {
    setActiveSectionKey(key);
    setExpandedSections((prev) => ({ ...prev, [key]: true }));
    setMobilePane('editor');
    requestAnimationFrame(() => {
      sectionRefs.current[key]?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
  };

  const expandOrCollapseAll = (open: boolean) => {
    const next = {} as Record<FoundationSectionKey, boolean>;
    ALL_SECTIONS.forEach((k) => {
      next[k] = open;
    });
    setExpandedSections(next);
  };

  const handleSaveDraft = () => {
    if (!normalizedActive) return;
    updateActive((prev) => ({ ...prev }));
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 1800);
  };

  const handleCopyMarkdown = async () => {
    if (!normalizedActive) return;
    const md = buildFoundationMarkdown(normalizedActive);
    try {
      await navigator.clipboard.writeText(md);
      setCopiedFeedback(true);
      window.setTimeout(() => setCopiedFeedback(false), 1800);
    } catch {
      // Fallback: download if clipboard blocked
      exportFoundationToMarkdown(normalizedActive);
    }
  };

  const handleResetActiveSections = () => {
    if (!normalizedActive) return;
    updateActive((prev) => ({
      ...prev,
      sections: createEmptyFoundationSections(
        prev.sections?.identity.designName || prev.title,
        prev.sections?.identity.ownerProject || profile.organization || 'XELIME'
      ),
      sectionWorkflows: {},
      disciplineFields: {},
    }));
  };

  const handleAssignWorkflow = (
    sectionKey: FoundationSectionKey,
    preset: WorkflowPreset
  ) => {
    updateActive((prev) => ({
      ...prev,
      sectionWorkflows: {
        ...(prev.sectionWorkflows || {}),
        [sectionKey]: createWorkflowFromPreset(preset),
      },
    }));
  };

  const handleAdvanceMaturity = (params: {
    targetLevel: DesignMaturityLevel;
    approvedBy: string;
    evidence: string;
  }) => {
    if (!normalizedActive) return;
    updateActive((prev) => ({
      ...prev,
      maturityLevel: params.targetLevel,
      maturityHistory: [
        {
          id: generateId('mat'),
          fromLevel: prev.maturityLevel || 'D1',
          toLevel: params.targetLevel,
          approvedBy: params.approvedBy,
          evidence: params.evidence,
          timestamp: new Date().toISOString(),
        },
        ...(prev.maturityHistory || []),
      ],
    }));
  };

  const handleRunAi = async (action: FoundationAiAction, userPrompt: string) => {
    if (!normalizedActive) return;
    setAiBusyAction(action);
    setAiError(null);
    try {
      const res = await runFoundationAiAction({
        action,
        foundation: normalizedActive,
        targetSectionKey: activeSectionKey,
        userPrompt,
      });
      setAiResult(res);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Foundation AI request failed.');
    } finally {
      setAiBusyAction(null);
    }
  };

  const handleApplyAiPatch = (patch: FoundationAiPatch) => {
    if (!normalizedActive) return;
    const protectedItems = (normalizedActive.sections?.designLock?.lockItems || []).filter(
      (l) => l.status === 'LOCKED' || l.status === 'APPROVED'
    );
    if (
      patch.requiresLockOverride ||
      (patch.sectionKey === 'designLock' &&
        patch.field === 'lockedSummary' &&
        protectedItems.length > 0)
    ) {
      return;
    }

    updateActive((prev) => {
      const sec = prev.sections!;
      const targetObj = sec[patch.sectionKey] as Record<string, unknown>;
      if (!targetObj || !(patch.field in targetObj)) return prev;
      if (typeof targetObj[patch.field] !== 'string') return prev;
      return {
        ...prev,
        sections: {
          ...sec,
          [patch.sectionKey]: {
            ...targetObj,
            [patch.field]: patch.value,
          },
        },
      };
    });
  };

  const handleGenerateSpecification = (
    selection: FoundationToSpecTransferSelection
  ) => {
    if (!normalizedActive) return;
    const created = createSpecificationFromFoundation(normalizedActive.id, selection);
    if (created) {
      setActiveModule('specifications');
    }
  };

  const handleAddComponentMaturity = () => {
    updateActive((prev) => {
      const entry: ComponentMaturityEntry = {
        id: generateId('cmp'),
        componentName: 'New Component / Subsystem',
        maturityLevel: prev.maturityLevel || 'D1',
        notes: '',
      };
      return {
        ...prev,
        componentMaturity: [...(prev.componentMaturity || []), entry],
      };
    });
  };

  const getSectionAdaptedTitle = (key: FoundationSectionKey, fallbackTitle: string) => {
    switch (key) {
      case '03':
        return adapt.section03Title;
      case '04':
        return adapt.section04Title;
      case '07':
        return adapt.section07Title;
      case '08':
        return adapt.section08Title;
      case '09':
        return adapt.section09Title;
      default:
        return fallbackTitle;
    }
  };

  const sec = normalizedActive?.sections;
  const maturityMeta = getMaturityMeta(normalizedActive?.maturityLevel);
  const docTypeMeta = getDocumentTypeMeta(normalizedActive?.documentType);

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-slate-50">
      {/* Mobile / Tablet View Toggle */}
      <div className="lg:hidden shrink-0 bg-white border-b border-slate-200 px-4 py-2 flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-900 truncate">
          {normalizedActive
            ? normalizedActive.sections?.identity.designName || normalizedActive.title
            : 'Design Foundation'}
        </span>
        <div className="grid grid-cols-2 bg-slate-100 p-0.5 rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => setMobilePane('editor')}
            className={`px-3 py-1 text-[11px] font-semibold rounded cursor-pointer ${
              mobilePane === 'editor' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
            }`}
          >
            Editor
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('preview')}
            className={`px-3 py-1 text-[11px] font-semibold rounded cursor-pointer ${
              mobilePane === 'preview' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
            }`}
          >
            Preview
          </button>
        </div>
      </div>

      {/* 3-Panel Foundation Workspace */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT PANEL: Projects, Foundation Docs List, Section Tree & Lifecycle */}
        <aside
          className={`lg:col-span-3 xl:col-span-2 bg-white border-r border-slate-200 flex flex-col min-h-0 overflow-y-auto p-3.5 space-y-4 ${
            mobilePane === 'preview' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => setNewModalOpen(true)}
              className="w-full py-2 px-3 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Foundation Doc
            </button>
            <button
              type="button"
              onClick={() =>
                createFoundation({
                  projectId:
                    projectFilterId !== 'all' && projectFilterId !== 'unlinked'
                      ? projectFilterId
                      : projects[0]?.id,
                  sampleUltratech: true,
                })
              }
              className="w-full py-1.5 px-2.5 rounded-lg border border-slate-300 bg-slate-50 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Load Ultratech Sample
            </button>
          </div>

          {/* Project Filter */}
          <div className="space-y-1">
            <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
              Filter by Project
            </div>
            <select
              value={projectFilterId}
              onChange={(e) => setProjectFilterId(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white text-slate-800"
            >
              <option value="all">All Projects ({foundations.length})</option>
              <option value="unlinked">Standalone / Unlinked</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.projectId} — {p.projectName}
                </option>
              ))}
            </select>
          </div>

          {/* Saved Foundation Documents */}
          <div className="space-y-1.5">
            <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
              Foundation Docs ({filteredFoundations.length})
            </div>
            <div className="space-y-1 max-h-44 overflow-y-auto">
              {filteredFoundations.length === 0 ? (
                <div className="text-[11px] text-slate-400 py-2">
                  No matching foundation documents.
                </div>
              ) : (
                filteredFoundations.map((f) => {
                  const isActive = normalizedActive?.id === f.id;
                  return (
                    <div
                      key={f.id}
                      onClick={() => setActiveFoundationId(f.id)}
                      className={`group px-2.5 py-2 rounded-lg border text-xs cursor-pointer flex items-center justify-between gap-1 ${
                        isActive
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-semibold truncate">
                          {f.sections?.identity.designName || f.title}
                        </div>
                        <div
                          className={`text-[10px] font-mono-tabular ${
                            isActive ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          {f.documentId || f.documentCode || 'XEL-DFD'} · {f.maturityLevel || 'D1'} · Rev {f.revision || 'A'}
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            duplicateFoundation(f.id);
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
                            deleteFoundation(f.id);
                          }}
                          title="Delete"
                          className="p-1 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* 01-10 Foundation Section Tree */}
          {normalizedActive && (
            <div className="space-y-1 pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                  Foundation Sections
                </span>
                <div className="flex gap-1 text-[10px] text-slate-500">
                  <button
                    type="button"
                    onClick={() => expandOrCollapseAll(true)}
                    className="hover:text-slate-900 cursor-pointer"
                  >
                    Expand
                  </button>
                  <span>/</span>
                  <button
                    type="button"
                    onClick={() => expandOrCollapseAll(false)}
                    className="hover:text-slate-900 cursor-pointer"
                  >
                    Collapse
                  </button>
                </div>
              </div>
              {FOUNDATION_SECTION_DEFS.map((def) => {
                const wf = normalizedActive.sectionWorkflows?.[def.key];
                const isSelected = activeSectionKey === def.key;
                return (
                  <button
                    key={def.key}
                    type="button"
                    onClick={() => jumpToSection(def.key)}
                    className={`w-full text-left px-2 py-1.5 rounded text-[11.5px] flex items-center justify-between gap-1.5 cursor-pointer ${
                      isSelected
                        ? 'bg-slate-100 text-slate-900 font-semibold'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="truncate">
                      {def.key} · {def.shortTitle}
                    </span>
                    {wf && (
                      <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[9.5px] font-mono-tabular shrink-0 max-w-[82px] truncate">
                        {wf.name}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Design Lifecycle Stages */}
          {normalizedActive && (
            <div className="space-y-1.5 pt-2 border-t border-slate-200">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                Design Lifecycle Stage
              </div>
              <select
                value={normalizedActive.lifecycleStage || 'DESIGN IDENTITY'}
                onChange={(e) =>
                  updateActive((prev) => ({
                    ...prev,
                    lifecycleStage: e.target.value as FoundationLifecycleStage,
                  }))
                }
                className="w-full px-2 py-1.5 rounded border border-slate-300 text-[11px] font-mono-tabular bg-white text-slate-800"
              >
                {FOUNDATION_LIFECYCLE_STAGES.map((st, idx) => (
                  <option key={st} value={st}>
                    {String(idx + 1).padStart(2, '0')}. {st}
                  </option>
                ))}
              </select>
            </div>
          )}
        </aside>

        {/* CENTER PANEL: Accordion Foundation Editor */}
        <main
          className={`lg:col-span-5 xl:col-span-5 flex flex-col min-h-0 overflow-hidden ${
            mobilePane === 'preview' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {!normalizedActive || !sec ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
              <Compass className="w-10 h-10 text-slate-300" />
              <div className="space-y-1 max-w-md">
                <h2 className="text-base font-bold text-slate-900">
                  Design Foundation Workspace
                </h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Define project identity, authoritative references, architecture, design locks, development workflows, and D0–D8 maturity before generating formal MIL-STD specifications.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setNewModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Create Design Foundation
                </button>
                <button
                  type="button"
                  onClick={() =>
                    createFoundation({
                      projectId: projects[0]?.id,
                      sampleUltratech: true,
                    })
                  }
                  className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Load Ultratech Sample
                </button>
              </div>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {/* Top Action Toolbar (2.2 + 2.11) */}
              <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleSaveDraft}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                  >
                    {savedFeedback ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    {savedFeedback ? 'Saved' : 'Save Draft'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyMarkdown()}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    {copiedFeedback ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedFeedback ? 'Copied' : 'Copy MD'}
                  </button>
                  <button
                    type="button"
                    onClick={() => exportFoundationToMarkdown(normalizedActive)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    .md
                  </button>
                  <button
                    type="button"
                    onClick={() => setResetModalOpen(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-rose-700 hover:bg-rose-50 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setSpecTransferModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer"
                >
                  <FilePlus2 className="w-3.5 h-3.5" />
                  Create Specification from Foundation
                </button>
              </div>

              {/* Document Header Metadata, Discipline Selector & Maturity Controls */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex-1 min-w-[200px]">
                    <div className="text-[10.5px] font-mono-tabular uppercase tracking-wider text-slate-500">
                      {docTypeMeta.code} · {docTypeMeta.label}
                    </div>
                    <input
                      type="text"
                      value={sec.identity.designName}
                      onChange={(e) => {
                        const val = e.target.value;
                        updateActive((prev) => ({
                          ...prev,
                          title: val || prev.title,
                          sections: {
                            ...prev.sections!,
                            identity: {
                              ...prev.sections!.identity,
                              designName: val,
                            },
                          },
                        }));
                      }}
                      placeholder="Design Name / Project Title"
                      className="mt-1 w-full text-base font-bold text-slate-900 border-b border-slate-200 focus:border-slate-900 outline-none pb-0.5 bg-transparent"
                    />
                  </div>

                  {/* Gated D0-D8 Maturity Pill */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setMaturityModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:border-slate-900 text-xs font-semibold text-slate-900 cursor-pointer"
                    >
                      <Award className="w-3.5 h-3.5 text-slate-700" />
                      <span className="font-mono-tabular">{maturityMeta.level}</span>
                      <span>· {maturityMeta.label}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div>
                    <label className="block text-[10.5px] font-semibold text-slate-500 mb-0.5">
                      Document Type
                    </label>
                    <select
                      value={normalizedActive.documentType || 'design_foundation'}
                      onChange={(e) => {
                        const dt = getDocumentTypeMeta(
                          e.target.value as FoundationDocumentTypeId
                        );
                        updateActive((prev) => ({
                          ...prev,
                          documentType: dt.id,
                          documentCode: dt.code,
                        }));
                      }}
                      className="w-full px-2 py-1.5 rounded border border-slate-300 text-xs bg-white"
                    >
                      {FOUNDATION_DOCUMENT_TYPES.map((dt) => (
                        <option key={dt.id} value={dt.id}>
                          {dt.code} — {dt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10.5px] font-semibold text-slate-500 mb-0.5">
                      Document ID
                    </label>
                    <input
                      type="text"
                      value={normalizedActive.documentId || ''}
                      onChange={(e) =>
                        updateActive((prev) => ({ ...prev, documentId: e.target.value }))
                      }
                      className="w-full px-2 py-1.5 rounded border border-slate-300 text-xs font-mono-tabular"
                    />
                  </div>

                  <div>
                    <label className="block text-[10.5px] font-semibold text-slate-500 mb-0.5">
                      Design Version / Rev
                    </label>
                    <div className="grid grid-cols-2 gap-1">
                      <input
                        type="text"
                        value={normalizedActive.designVersion || 'V01'}
                        onChange={(e) =>
                          updateActive((prev) => ({
                            ...prev,
                            designVersion: e.target.value,
                          }))
                        }
                        placeholder="V01"
                        className="px-2 py-1.5 rounded border border-slate-300 text-xs font-mono-tabular"
                      />
                      <input
                        type="text"
                        value={normalizedActive.revision || 'A'}
                        onChange={(e) =>
                          updateActive((prev) => ({ ...prev, revision: e.target.value }))
                        }
                        placeholder="A"
                        className="px-2 py-1.5 rounded border border-slate-300 text-xs font-mono-tabular"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10.5px] font-semibold text-slate-500 mb-0.5">
                      Discipline Profile
                    </label>
                    <select
                      value={disciplineId}
                      onChange={(e) =>
                        updateActive((prev) => ({
                          ...prev,
                          disciplineProfile: e.target.value as SpecDisciplineId,
                        }))
                      }
                      className="w-full px-2 py-1.5 rounded border border-slate-300 text-xs bg-white"
                    >
                      {SPEC_DISCIPLINE_LIST.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center pt-1">
                  <div>
                    <label className="block text-[10.5px] font-semibold text-slate-500 mb-0.5">
                      Linked Design Project
                    </label>
                    <select
                      value={normalizedActive.projectId}
                      onChange={(e) =>
                        updateActive((prev) => ({ ...prev, projectId: e.target.value }))
                      }
                      className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
                    >
                      <option value="">Standalone (Unlinked)</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.projectId} — {p.projectName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-end justify-between gap-2 pt-3 sm:pt-4">
                    <button
                      type="button"
                      onClick={() => setComponentMaturityOpen((v) => !v)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      Component Maturity ({normalizedActive.componentMaturity?.length || 0})
                    </button>
                    {normalizedActive.linkedSpecId && (
                      <button
                        type="button"
                        onClick={() => setActiveModule('specifications')}
                        className="text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer"
                      >
                        Open Linked Specification →
                      </button>
                    )}
                  </div>
                </div>

                {componentMaturityOpen && (
                  <div className="pt-2.5 border-t border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-700">
                        Component-Level Maturity Tracking
                      </span>
                      <button
                        type="button"
                        onClick={handleAddComponentMaturity}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-900 text-white text-[10.5px] font-semibold cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        Add Component
                      </button>
                    </div>
                    {(normalizedActive.componentMaturity || []).map((cmp) => (
                      <div key={cmp.id} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={cmp.componentName}
                          onChange={(e) =>
                            updateActive((prev) => ({
                              ...prev,
                              componentMaturity: (prev.componentMaturity || []).map((c) =>
                                c.id === cmp.id
                                  ? { ...c, componentName: e.target.value }
                                  : c
                              ),
                            }))
                          }
                          className="flex-1 px-2 py-1 rounded border border-slate-300 text-xs"
                        />
                        <select
                          value={cmp.maturityLevel}
                          onChange={(e) =>
                            updateActive((prev) => ({
                              ...prev,
                              componentMaturity: (prev.componentMaturity || []).map((c) =>
                                c.id === cmp.id
                                  ? {
                                      ...c,
                                      maturityLevel: e.target.value as DesignMaturityLevel,
                                    }
                                  : c
                              ),
                            }))
                          }
                          className="px-2 py-1 rounded border border-slate-300 text-xs font-mono-tabular bg-white"
                        >
                          {DESIGN_MATURITY_SCALE.map((m) => (
                            <option key={m.level} value={m.level}>
                              {m.level} — {m.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            updateActive((prev) => ({
                              ...prev,
                              componentMaturity: (prev.componentMaturity || []).filter(
                                (c) => c.id !== cmp.id
                              ),
                            }))
                          }
                          className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 11 Contextual AI Design Actions */}
              <FoundationAiPanel
                foundation={normalizedActive}
                activeSectionKey={activeSectionKey}
                busyAction={aiBusyAction}
                error={aiError}
                result={aiResult}
                onRunAction={(action, prompt) => void handleRunAi(action, prompt)}
                onApplyPatch={handleApplyAiPatch}
                onAssignWorkflowPreset={(presetId) => {
                  const preset = FOUNDATION_WORKFLOW_LIBRARY.find((p) => p.id === presetId);
                  if (preset) handleAssignWorkflow(activeSectionKey, preset);
                }}
                onAppendDraftRequirements={(reqs) => {
                  const block = `\n\n[AI Draft Requirements — Confirm Before Spec Release]\n• ${reqs.join('\n• ')}`;
                  updateSectionField('validation', {
                    decisionNotes: `${sec.validation.decisionNotes}${block}`.trim(),
                  });
                }}
                onClear={() => {
                  setAiResult(null);
                  setAiError(null);
                }}
              />

              {/* 10 Collapsible Accordion Sections */}
              {FOUNDATION_SECTION_DEFS.map((def) => {
                const isExpanded = expandedSections[def.key];
                const wf = normalizedActive.sectionWorkflows?.[def.key];
                const titleText = getSectionAdaptedTitle(def.key, def.defaultTitle);
                const hintText =
                  def.key === '03' ? adapt.section03Hint : def.defaultHint;

                return (
                  <div
                    key={def.key}
                    ref={(el) => {
                      sectionRefs.current[def.key] = el;
                    }}
                    className="bg-white border border-slate-200 rounded-xl overflow-hidden"
                  >
                    {/* Accordion Header */}
                    <div className="px-4 py-3 bg-white flex flex-wrap items-center justify-between gap-2 border-b border-slate-100">
                      <button
                        type="button"
                        onClick={() => toggleSection(def.key)}
                        className="flex items-center gap-2 text-left min-w-0 flex-1 cursor-pointer"
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                            {titleText}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {hintText}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {wf && (
                          <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10.5px] font-semibold text-slate-800">
                            {wf.name} · {wf.status}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => setWorkflowModalSection(def.key)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
                        >
                          <GitBranch className="w-3 h-3" />
                          {wf ? 'Workflow' : '+ Workflow Type'}
                        </button>
                      </div>
                    </div>

                    {/* Accordion Body */}
                    {isExpanded && (
                      <div className="p-4 space-y-3">
                        {wf && (
                          <SectionWorkflowPanel
                            workflow={wf}
                            onChange={(nextWf) =>
                              updateActive((prev) => ({
                                ...prev,
                                sectionWorkflows: {
                                  ...(prev.sectionWorkflows || {}),
                                  [def.key]: nextWf,
                                },
                              }))
                            }
                            onChangePreset={() => setWorkflowModalSection(def.key)}
                            onRemove={() =>
                              updateActive((prev) => {
                                const next = { ...(prev.sectionWorkflows || {}) };
                                delete next[def.key];
                                return { ...prev, sectionWorkflows: next };
                              })
                            }
                          />
                        )}

                        {def.key === '01' && (
                          <div className="space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                  Owner / Organization
                                </label>
                                <input
                                  type="text"
                                  value={sec.identity.ownerProject}
                                  onChange={(e) =>
                                    updateSectionField('identity', {
                                      ownerProject: e.target.value,
                                    })
                                  }
                                  placeholder="XELIME"
                                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                  Intended Users / Operators
                                </label>
                                <input
                                  type="text"
                                  value={sec.identity.targetUsers}
                                  onChange={(e) =>
                                    updateSectionField('identity', {
                                      targetUsers: e.target.value,
                                    })
                                  }
                                  placeholder="Urban commuters, field engineers, industrial designers..."
                                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Purpose — What does this design exist to accomplish?
                              </label>
                              <textarea
                                rows={3}
                                value={sec.identity.purpose}
                                onChange={(e) =>
                                  updateSectionField('identity', { purpose: e.target.value })
                                }
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                              />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                  Primary User Goal
                                </label>
                                <textarea
                                  rows={2}
                                  value={sec.identity.userGoal}
                                  onChange={(e) =>
                                    updateSectionField('identity', {
                                      userGoal: e.target.value,
                                    })
                                  }
                                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                  Problem Statement
                                </label>
                                <textarea
                                  rows={2}
                                  value={sec.identity.problemStatement}
                                  onChange={(e) =>
                                    updateSectionField('identity', {
                                      problemStatement: e.target.value,
                                    })
                                  }
                                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        {def.key === '02' && (
                          <div className="space-y-3">
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Authoritative Base (Primary Source of Truth)
                              </label>
                              <input
                                type="text"
                                value={sec.references.authoritativeBase}
                                onChange={(e) =>
                                  updateSectionField('references', {
                                    authoritativeBase: e.target.value,
                                  })
                                }
                                placeholder="e.g., Master CAD Rev A, UL-94 V-0 standard, or design benchmark..."
                                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                              />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                  Reference Summary (Keep / Improve / Remove)
                                </label>
                                <textarea
                                  rows={3}
                                  value={sec.references.referenceSummary}
                                  onChange={(e) =>
                                    updateSectionField('references', {
                                      referenceSummary: e.target.value,
                                    })
                                  }
                                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                  Design Direction &amp; Precedent Rationale
                                </label>
                                <textarea
                                  rows={3}
                                  value={sec.references.designDirection}
                                  onChange={(e) =>
                                    updateSectionField('references', {
                                      designDirection: e.target.value,
                                    })
                                  }
                                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                                />
                              </div>
                            </div>

                            <ReferenceLibraryEditor
                              assets={sec.references.assets}
                              onChange={(assets) =>
                                updateSectionField('references', { assets })
                              }
                            />
                          </div>
                        )}

                        {def.key === '03' && (
                          <div className="space-y-3">
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">
                                {adapt.section03Labels.mainViewOrForm}
                              </label>
                              <textarea
                                rows={2}
                                value={sec.structure.mainViewOrForm}
                                onChange={(e) =>
                                  updateSectionField('structure', {
                                    mainViewOrForm: e.target.value,
                                  })
                                }
                                placeholder={adapt.section03Labels.mainViewPlaceholder}
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                              />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                  {adapt.section03Labels.panelsOrSubsystems}
                                </label>
                                <textarea
                                  rows={3}
                                  value={sec.structure.panelsOrSubsystems}
                                  onChange={(e) =>
                                    updateSectionField('structure', {
                                      panelsOrSubsystems: e.target.value,
                                    })
                                  }
                                  placeholder={adapt.section03Labels.panelsPlaceholder}
                                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                  {adapt.section03Labels.tabsOrModules}
                                </label>
                                <textarea
                                  rows={3}
                                  value={sec.structure.tabsOrModules}
                                  onChange={(e) =>
                                    updateSectionField('structure', {
                                      tabsOrModules: e.target.value,
                                    })
                                  }
                                  placeholder={adapt.section03Labels.tabsPlaceholder}
                                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">
                                {adapt.section03Labels.layoutRelationships}
                              </label>
                              <textarea
                                rows={3}
                                value={sec.structure.layoutRelationships}
                                onChange={(e) =>
                                  updateSectionField('structure', {
                                    layoutRelationships: e.target.value,
                                  })
                                }
                                placeholder={adapt.section03Labels.layoutPlaceholder}
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                              />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                  {adapt.section03Labels.widthOrLength}
                                </label>
                                <input
                                  type="text"
                                  value={sec.structure.widthOrLength}
                                  onChange={(e) =>
                                    updateSectionField('structure', {
                                      widthOrLength: e.target.value,
                                    })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono-tabular"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                  {adapt.section03Labels.height}
                                </label>
                                <input
                                  type="text"
                                  value={sec.structure.height}
                                  onChange={(e) =>
                                    updateSectionField('structure', {
                                      height: e.target.value,
                                    })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono-tabular"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                  {adapt.section03Labels.minSizeOrDepth}
                                </label>
                                <input
                                  type="text"
                                  value={sec.structure.minSizeOrDepth}
                                  onChange={(e) =>
                                    updateSectionField('structure', {
                                      minSizeOrDepth: e.target.value,
                                    })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono-tabular"
                                />
                              </div>
                            </div>

                            {/* Dynamic Discipline-Specific Fields (2.9) */}
                            {adapt.specializedFields.length > 0 && (
                              <div className="pt-2.5 border-t border-slate-200 space-y-2.5">
                                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                  Discipline-Specific Parameters ({disciplineId.replace(/_/g, ' ')})
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                  {adapt.specializedFields.map((fld) => (
                                    <div key={fld.key}>
                                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                        {fld.label}
                                      </label>
                                      <textarea
                                        rows={2}
                                        value={normalizedActive.disciplineFields?.[fld.key] || ''}
                                        onChange={(e) =>
                                          updateActive((prev) => ({
                                            ...prev,
                                            disciplineFields: {
                                              ...(prev.disciplineFields || {}),
                                              [fld.key]: e.target.value,
                                            },
                                          }))
                                        }
                                        placeholder={fld.placeholder}
                                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                                      />
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {def.key === '04' && (
                          <div className="space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                  {adapt.section04Labels.mainControlsOrMechanisms}
                                </label>
                                <textarea
                                  rows={3}
                                  value={sec.functionality.mainControlsOrMechanisms}
                                  onChange={(e) =>
                                    updateSectionField('functionality', {
                                      mainControlsOrMechanisms: e.target.value,
                                    })
                                  }
                                  placeholder={adapt.section04Labels.controlsPlaceholder}
                                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                  {adapt.section04Labels.displayedDataOrOutputs}
                                </label>
                                <textarea
                                  rows={3}
                                  value={sec.functionality.displayedDataOrOutputs}
                                  onChange={(e) =>
                                    updateSectionField('functionality', {
                                      displayedDataOrOutputs: e.target.value,
                                    })
                                  }
                                  placeholder={adapt.section04Labels.dataPlaceholder}
                                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">
                                {adapt.section04Labels.primaryActionsOrOperations}
                              </label>
                              <textarea
                                rows={3}
                                value={sec.functionality.primaryActionsOrOperations}
                                onChange={(e) =>
                                  updateSectionField('functionality', {
                                    primaryActionsOrOperations: e.target.value,
                                  })
                                }
                                placeholder={adapt.section04Labels.actionsPlaceholder}
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                              />
                            </div>
                          </div>
                        )}

                        {def.key === '05' && (
                          <div className="space-y-3">
                            <DesignLockMatrixEditor
                              lockItems={sec.designLock.lockItems}
                              defaultAuthor={profile.designerName || 'Lead Designer'}
                              onChange={(lockItems) =>
                                updateSectionField('designLock', { lockItems })
                              }
                            />
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                              <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                  LOCKED — Do Not Change Summary
                                </label>
                                <textarea
                                  rows={3}
                                  value={sec.designLock.lockedSummary}
                                  onChange={(e) =>
                                    updateSectionField('designLock', {
                                      lockedSummary: e.target.value,
                                    })
                                  }
                                  placeholder="Approved elements protected against accidental modification..."
                                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                  CHANGE — Current Modification Scope
                                </label>
                                <textarea
                                  rows={3}
                                  value={sec.designLock.changeScopeSummary}
                                  onChange={(e) =>
                                    updateSectionField('designLock', {
                                      changeScopeSummary: e.target.value,
                                    })
                                  }
                                  placeholder="Only the elements actively permitted to change in this version..."
                                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        {def.key === '06' && (
                          <div className="space-y-3">
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">
                                {adapt.section06Labels.interactionRules}
                              </label>
                              <textarea
                                rows={3}
                                value={sec.interaction.interactionRules}
                                onChange={(e) =>
                                  updateSectionField('interaction', {
                                    interactionRules: e.target.value,
                                  })
                                }
                                placeholder={adapt.section06Labels.interactionPlaceholder}
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">
                                {adapt.section06Labels.keyboardOrControlInputs}
                              </label>
                              <textarea
                                rows={2}
                                value={sec.interaction.keyboardOrControlInputs}
                                onChange={(e) =>
                                  updateSectionField('interaction', {
                                    keyboardOrControlInputs: e.target.value,
                                  })
                                }
                                placeholder={adapt.section06Labels.keyboardPlaceholder}
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                              />
                            </div>
                          </div>
                        )}

                        {def.key === '07' && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">
                                {adapt.section07Labels[0]}
                              </label>
                              <textarea
                                rows={2}
                                value={sec.configurations.smallOrCompact}
                                onChange={(e) =>
                                  updateSectionField('configurations', {
                                    smallOrCompact: e.target.value,
                                  })
                                }
                                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">
                                {adapt.section07Labels[1]}
                              </label>
                              <textarea
                                rows={2}
                                value={sec.configurations.mediumOrStandard}
                                onChange={(e) =>
                                  updateSectionField('configurations', {
                                    mediumOrStandard: e.target.value,
                                  })
                                }
                                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">
                                {adapt.section07Labels[2]}
                              </label>
                              <textarea
                                rows={2}
                                value={sec.configurations.largeOrExtended}
                                onChange={(e) =>
                                  updateSectionField('configurations', {
                                    largeOrExtended: e.target.value,
                                  })
                                }
                                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">
                                {adapt.section07Labels[3]}
                              </label>
                              <textarea
                                rows={2}
                                value={sec.configurations.fullOrExtreme}
                                onChange={(e) =>
                                  updateSectionField('configurations', {
                                    fullOrExtreme: e.target.value,
                                  })
                                }
                                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                              />
                            </div>
                          </div>
                        )}

                        {def.key === '08' && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">
                                {adapt.section08Labels[0]}
                              </label>
                              <textarea
                                rows={2}
                                value={sec.conditions.loadingOrStartup}
                                onChange={(e) =>
                                  updateSectionField('conditions', {
                                    loadingOrStartup: e.target.value,
                                  })
                                }
                                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">
                                {adapt.section08Labels[1]}
                              </label>
                              <textarea
                                rows={2}
                                value={sec.conditions.readyOrNominal}
                                onChange={(e) =>
                                  updateSectionField('conditions', {
                                    readyOrNominal: e.target.value,
                                  })
                                }
                                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">
                                {adapt.section08Labels[2]}
                              </label>
                              <textarea
                                rows={2}
                                value={sec.conditions.emptyOrIdle}
                                onChange={(e) =>
                                  updateSectionField('conditions', {
                                    emptyOrIdle: e.target.value,
                                  })
                                }
                                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">
                                {adapt.section08Labels[3]}
                              </label>
                              <textarea
                                rows={2}
                                value={sec.conditions.errorOrFailure}
                                onChange={(e) =>
                                  updateSectionField('conditions', {
                                    errorOrFailure: e.target.value,
                                  })
                                }
                                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                              />
                            </div>
                          </div>
                        )}

                        {def.key === '09' && (
                          <div className="space-y-3">
                            {adapt.showSoftwareHostMode && (
                              <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                  Preferred Host Mode (Software Design)
                                </label>
                                <div className="inline-flex rounded-lg border border-slate-300 bg-slate-50 p-0.5 gap-1">
                                  {(['embedded', 'native', 'auto'] as const).map((mode) => (
                                    <button
                                      key={mode}
                                      type="button"
                                      onClick={() =>
                                        updateSectionField('integration', { hostMode: mode })
                                      }
                                      className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                                        sec.integration.hostMode === mode
                                          ? 'bg-slate-900 text-white'
                                          : 'text-slate-700 hover:bg-white'
                                      }`}
                                    >
                                      {mode === 'embedded'
                                        ? 'Embedded in Slate'
                                        : mode === 'native'
                                          ? 'Native Electron'
                                          : 'Auto'}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">
                                {adapt.section09Labels.systemIntegrations}
                              </label>
                              <textarea
                                rows={2}
                                value={sec.integration.systemIntegrations}
                                onChange={(e) =>
                                  updateSectionField('integration', {
                                    systemIntegrations: e.target.value,
                                  })
                                }
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                              />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                  {adapt.section09Labels.dataOrMaterialSources}
                                </label>
                                <textarea
                                  rows={2}
                                  value={sec.integration.dataOrMaterialSources}
                                  onChange={(e) =>
                                    updateSectionField('integration', {
                                      dataOrMaterialSources: e.target.value,
                                    })
                                  }
                                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                  {adapt.section09Labels.integrationBoundaries}
                                </label>
                                <textarea
                                  rows={2}
                                  value={sec.integration.integrationBoundaries}
                                  onChange={(e) =>
                                    updateSectionField('integration', {
                                      integrationBoundaries: e.target.value,
                                    })
                                  }
                                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        {def.key === '10' && (
                          <div className="space-y-3">
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Acceptance / Validation Checks
                              </label>
                              <textarea
                                rows={3}
                                value={sec.validation.acceptanceChecks}
                                onChange={(e) =>
                                  updateSectionField('validation', {
                                    acceptanceChecks: e.target.value,
                                  })
                                }
                                placeholder="Define measurable pass criteria before moving to formal spec/verification..."
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                              />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                  Known Risks &amp; Open Questions
                                </label>
                                <textarea
                                  rows={2}
                                  value={sec.validation.knownRisks}
                                  onChange={(e) =>
                                    updateSectionField('validation', {
                                      knownRisks: e.target.value,
                                    })
                                  }
                                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                  Next Allowed Design Step
                                </label>
                                <textarea
                                  rows={2}
                                  value={sec.validation.nextDesignStep}
                                  onChange={(e) =>
                                    updateSectionField('validation', {
                                      nextDesignStep: e.target.value,
                                    })
                                  }
                                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Decision Notes &amp; Trade-off Log
                              </label>
                              <textarea
                                rows={2}
                                value={sec.validation.decisionNotes}
                                onChange={(e) =>
                                  updateSectionField('validation', {
                                    decisionNotes: e.target.value,
                                  })
                                }
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </main>

        {/* RIGHT PANEL: LIVE PAGINATED PREVIEW */}
        <section
          className={`lg:col-span-4 xl:col-span-5 flex flex-col min-h-0 ${
            mobilePane === 'editor' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {normalizedActive ? (
            <PaginatedPaperPreview
              blocks={previewBlocks}
              pageMarginsInches={normalizedActive.formatting?.pageMarginsInches || 0.75}
              paperColor={normalizedActive.formatting?.paperColor || '#FFFFFF'}
              documentTitle={
                normalizedActive.sections?.identity.designName || normalizedActive.title
              }
              isExportingDocx={exportingDocx}
              onExportDocx={async () => {
                setExportingDocx(true);
                try {
                  await exportFoundationToDocx(normalizedActive);
                } finally {
                  setExportingDocx(false);
                }
              }}
              onExportPdf={() => exportFoundationToPdf(normalizedActive)}
            />
          ) : (
            <div className="flex-1 bg-slate-100 border-l border-slate-200 flex items-center justify-center p-8 text-center">
              <div className="max-w-xs space-y-2 text-slate-500 text-xs">
                <p className="font-semibold text-slate-700">Live Foundation Preview</p>
                <p>
                  Select or create a Design Foundation document to preview its paginated layout and export to Markdown, DOCX, or PDF.
                </p>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Modals */}
      <NewFoundationModal
        isOpen={newModalOpen}
        projects={projects}
        defaultProjectId={
          projectFilterId !== 'all' && projectFilterId !== 'unlinked'
            ? projectFilterId
            : projects[0]?.id
        }
        onClose={() => setNewModalOpen(false)}
        onCreate={(opts) => createFoundation(opts)}
      />

      <WorkflowPickerModal
        isOpen={Boolean(workflowModalSection)}
        targetSectionKey={workflowModalSection}
        currentWorkflowId={
          workflowModalSection
            ? normalizedActive?.sectionWorkflows?.[workflowModalSection]?.workflowId
            : undefined
        }
        onClose={() => setWorkflowModalSection(null)}
        onSelectPreset={(preset) => {
          if (workflowModalSection) {
            handleAssignWorkflow(workflowModalSection, preset);
          }
        }}
      />

      {normalizedActive && (
        <>
          <AdvanceMaturityModal
            isOpen={maturityModalOpen}
            foundation={normalizedActive}
            defaultApprover={profile.designerName || ''}
            onClose={() => setMaturityModalOpen(false)}
            onAdvance={handleAdvanceMaturity}
          />

          <ResetFoundationModal
            isOpen={resetModalOpen}
            foundationTitle={
              normalizedActive.sections?.identity.designName || normalizedActive.title
            }
            onClose={() => setResetModalOpen(false)}
            onConfirmReset={handleResetActiveSections}
          />

          <FoundationToSpecModal
            isOpen={specTransferModalOpen}
            foundation={normalizedActive}
            disciplineProfile={disciplineId}
            onClose={() => setSpecTransferModalOpen(false)}
            onGenerate={handleGenerateSpecification}
          />
        </>
      )}
    </div>
  );
}
