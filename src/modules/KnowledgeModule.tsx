import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Bot,
  Columns,
  Eye,
  FileCheck2,
  Focus,
  LayoutGrid,
  Layers,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useStudio } from '../store/StudioContext';
import {
  FoundationSectionsData,
  KnowledgeBlock,
  KnowledgeBlockType,
  KnowledgeColumn,
  KnowledgeLinkedRecords,
  KnowledgePage,
  KnowledgeWorkspaceMode,
} from '../types/spec';
import { generateId } from '../data/defaultSpecData';
import {
  KNOWLEDGE_BLOCK_LIBRARY,
  createDefaultKnowledgeBlock,
  createDefaultWhiteboardState,
} from '../services/foundryKnowledgeService';
import { FoundationAiPatch } from '../services/specAiService';
import { KnowledgeSidebar } from '../components/knowledge/KnowledgeSidebar';
import { KnowledgeBlockRenderer } from '../components/knowledge/KnowledgeBlockRenderer';
import {
  KnowledgeRightPanel,
  RightInspectorTab,
} from '../components/knowledge/KnowledgeRightPanel';
import { KnowledgeWhiteboard } from '../components/knowledge/KnowledgeWhiteboard';
import { KnowledgeResearchView } from '../components/knowledge/KnowledgeResearchView';
import { KnowledgeDocumentViewer } from '../components/knowledge/KnowledgeDocumentViewer';
import { KnowledgeAiPanel } from '../components/knowledge/KnowledgeAiPanel';

const WORKSPACE_MODES: Array<{
  id: KnowledgeWorkspaceMode;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'notebook', label: 'Notebook', icon: NotebookPen },
  { id: 'whiteboard', label: 'Whiteboard', icon: LayoutGrid },
  { id: 'research', label: 'Research', icon: BookOpen },
  { id: 'focus', label: 'Focus', icon: Focus },
  { id: 'document_viewer', label: 'Document Viewer', icon: Eye },
  { id: 'components', label: 'Components', icon: Layers },
  { id: 'ai_assistant', label: 'AI Assistant', icon: Bot },
];

export const KnowledgeModule: React.FC = () => {
  const {
    projects,
    specifications,
    foundations,
    components,
    materials,
    decisions,
    assets,
    prototypes,
    reviews,
    knowledgePages,
    activeKnowledgePage,
    setActiveKnowledgePageId,
    createKnowledgePage,
    updateKnowledgePage,
    duplicateKnowledgePage,
    deleteKnowledgePage,
    knowledgeSources,
    addKnowledgeSource,
    deleteKnowledgeSource,
    knowledgeWhiteboards,
    saveKnowledgeWhiteboard,
    createSpecificationFromKnowledge,
    appendKnowledgeToSpecification,
    addComponent,
    addDecision,
    addPrototype,
    addRelationship,
    updateFoundation,
    setActiveModule,
  } = useStudio();

  const [mode, setMode] = useState<KnowledgeWorkspaceMode>('notebook');
  const [selectedProjectId, setSelectedProjectId] = useState<string>(projects[0]?.id || '');
  const [showLeftNav, setShowLeftNav] = useState(true);
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [rightTab, setRightTab] = useState<RightInspectorTab>('studio');
  const [activeColumnId, setActiveColumnId] = useState<string>('');
  const [openAddMenuColId, setOpenAddMenuColId] = useState<string | null>(null);
  const [selectedBlockIds, setSelectedBlockIds] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  // Convert to Specification modal state
  const [showConvertModal, setShowConvertModal] = useState(false);
  const [convertTargetMode, setConvertTargetMode] = useState<'new' | 'append'>('new');
  const [convertTargetSpecId, setConvertTargetSpecId] = useState<string>(
    specifications[0]?.id || ''
  );
  const [convertNewSpecName, setConvertNewSpecName] = useState('');

  const flashNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => {
      setNotice((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  const currentPage: KnowledgePage | undefined = activeKnowledgePage;
  const activeProject =
    projects.find((p) => p.id === (currentPage?.projectId || selectedProjectId)) || projects[0];

  const currentBoard = useMemo(() => {
    if (!currentPage) return null;
    const found = knowledgeWhiteboards.find((wb) => wb.pageId === currentPage.id);
    return (
      found ||
      createDefaultWhiteboardState({
        projectId: currentPage.projectId,
        pageId: currentPage.id,
        title: `${currentPage.title} — Whiteboard`,
      })
    );
  }, [currentPage, knowledgeWhiteboards]);

  const handleSeedStarterKnowledge = () => {
    const pid = selectedProjectId || projects[0]?.id || '';
    const src = addKnowledgeSource({
      projectId: pid,
      name: 'Enclosure Thermal & Drop Baseline Notes.md',
      folderName: 'Standards & Regulations',
      sourceType: 'note',
      rawText: `# Enclosure Thermal & Drop Design Baseline
## Environmental Envelope
Nominal ambient range: -10 °C to +55 °C continuous operation. Enclosure exterior touch limit: 75 °C max.

## Structural & Ingress Protection
MIL-STD-810H Method 516.8 Procedure IV 1.2 m transit drop across 6 faces onto concrete. IP65 continuous perimeter elastomer gland.`,
    });

    const page = createKnowledgePage({
      projectId: pid,
      title: activeProject
        ? `${activeProject.projectName} — System Architecture Notebook`
        : 'Hardware Architecture & Materials Notebook',
      subtitle: 'Multi-column engineering research, requirements, and trade-off documentation',
      tags: ['Architecture', 'Materials', 'Verification'],
    });
    updateKnowledgePage(page.id, (prev) => ({
      ...prev,
      sourceIds: [src.id],
    }));
    flashNotice('Created starter Knowledge Page and indexed Knowledge Base source.');
  };

  const handleCreatePage = (parentPageId?: string | null) => {
    const created = createKnowledgePage({
      projectId: selectedProjectId || currentPage?.projectId || projects[0]?.id || '',
      parentPageId: parentPageId ?? null,
      title: parentPageId ? 'Untitled Subpage' : 'New Knowledge Page',
    });
    setActiveColumnId(created.columns[0]?.id || '');
    setSelectedBlockIds([]);
  };

  const handleAddColumn = () => {
    if (!currentPage) return;
    const newCol: KnowledgeColumn = {
      id: generateId('col'),
      title: `Column ${currentPage.columns.length + 1}`,
      widthWeight: 1,
      blocks: [createDefaultKnowledgeBlock('text')],
    };
    updateKnowledgePage(currentPage.id, (prev) => ({
      ...prev,
      columns: [...prev.columns, newCol],
    }));
    setActiveColumnId(newCol.id);
  };

  const handleRemoveColumn = (colId: string) => {
    if (!currentPage || currentPage.columns.length <= 1) return;
    updateKnowledgePage(currentPage.id, (prev) => ({
      ...prev,
      columns: prev.columns.filter((c) => c.id !== colId),
    }));
  };

  const handleInsertBlock = (colId: string, block: KnowledgeBlock) => {
    if (!currentPage) return;
    const targetCol =
      currentPage.columns.find((c) => c.id === colId) || currentPage.columns[0];
    if (!targetCol) return;
    updateKnowledgePage(currentPage.id, (prev) => ({
      ...prev,
      columns: prev.columns.map((c) =>
        c.id === targetCol.id ? { ...c, blocks: [...c.blocks, block] } : c
      ),
    }));
    setOpenAddMenuColId(null);
    flashNotice(`Added ${block.type.replace(/_/g, ' ')} block to "${targetCol.title}".`);
  };

  const handleUpdateBlock = (colId: string, updatedBlock: KnowledgeBlock) => {
    if (!currentPage) return;
    updateKnowledgePage(currentPage.id, (prev) => ({
      ...prev,
      columns: prev.columns.map((c) =>
        c.id === colId
          ? {
              ...c,
              blocks: c.blocks.map((b) => (b.id === updatedBlock.id ? updatedBlock : b)),
            }
          : c
      ),
    }));
  };

  const handleMoveBlockVertical = (colId: string, blockId: string, dir: -1 | 1) => {
    if (!currentPage) return;
    updateKnowledgePage(currentPage.id, (prev) => ({
      ...prev,
      columns: prev.columns.map((c) => {
        if (c.id !== colId) return c;
        const idx = c.blocks.findIndex((b) => b.id === blockId);
        const nextIdx = idx + dir;
        if (idx < 0 || nextIdx < 0 || nextIdx >= c.blocks.length) return c;
        const copy = [...c.blocks];
        const [item] = copy.splice(idx, 1);
        copy.splice(nextIdx, 0, item);
        return { ...c, blocks: copy };
      }),
    }));
  };

  const handleMoveBlockToColumn = (fromColId: string, toColId: string, blockId: string) => {
    if (!currentPage || fromColId === toColId) return;
    let moved: KnowledgeBlock | undefined;
    updateKnowledgePage(currentPage.id, (prev) => {
      const nextCols = prev.columns.map((c) => {
        if (c.id !== fromColId) return c;
        moved = c.blocks.find((b) => b.id === blockId);
        return { ...c, blocks: c.blocks.filter((b) => b.id !== blockId) };
      });
      if (!moved) return prev;
      return {
        ...prev,
        columns: nextCols.map((c) =>
          c.id === toColId ? { ...c, blocks: [...c.blocks, moved!] } : c
        ),
      };
    });
  };

  const handleDuplicateBlock = (colId: string, block: KnowledgeBlock) => {
    if (!currentPage) return;
    const copy: KnowledgeBlock = {
      ...JSON.parse(JSON.stringify(block)),
      id: generateId('kblk'),
      title: block.title ? `${block.title} (Copy)` : undefined,
    };
    updateKnowledgePage(currentPage.id, (prev) => ({
      ...prev,
      columns: prev.columns.map((c) => {
        if (c.id !== colId) return c;
        const idx = c.blocks.findIndex((b) => b.id === block.id);
        const nextBlocks = [...c.blocks];
        nextBlocks.splice(idx + 1, 0, copy);
        return { ...c, blocks: nextBlocks };
      }),
    }));
  };

  const handleDeleteBlock = (colId: string, blockId: string) => {
    if (!currentPage) return;
    updateKnowledgePage(currentPage.id, (prev) => ({
      ...prev,
      columns: prev.columns.map((c) =>
        c.id === colId ? { ...c, blocks: c.blocks.filter((b) => b.id !== blockId) } : c
      ),
    }));
    setSelectedBlockIds((prev) => prev.filter((id) => id !== blockId));
  };

  const handleSyncBlockToProjectDb = (block: KnowledgeBlock) => {
    if (!currentPage) return;
    const pid = currentPage.projectId;
    if (block.type === 'component_spec') {
      const created = addComponent({
        projectId: pid,
        name: block.title || 'Knowledge Component',
        subsystem: block.subsystem || 'Assembly',
        status: block.componentStatus || 'Concept',
        notes: [block.dimensions, block.text].filter(Boolean).join(' · '),
      });
      updateKnowledgePage(currentPage.id, (prev) => ({
        ...prev,
        linkedRecords: {
          ...prev.linkedRecords,
          componentIds: [...prev.linkedRecords.componentIds, created.id],
        },
      }));
      flashNotice(`Saved component "${created.name}" (${created.componentId}) to Project DB.`);
    } else if (block.type === 'design_decision') {
      const created = addDecision({
        projectId: pid,
        title: block.title || 'Knowledge Design Decision',
        problem: block.problem || '',
        alternatives: block.alternatives || [],
        selectedOption: block.selectedOption || 'Selected option',
        reasoning: block.reasoning || '',
        status: block.decisionStatus || 'Draft',
      });
      updateKnowledgePage(currentPage.id, (prev) => ({
        ...prev,
        linkedRecords: {
          ...prev.linkedRecords,
          decisionIds: [...prev.linkedRecords.decisionIds, created.id],
        },
      }));
      flashNotice(`Saved decision "${created.title}" (${created.decisionId}) to Project DB.`);
    } else if (block.type === 'prototype_record') {
      const created = addPrototype({
        projectId: pid,
        name: block.title || 'Knowledge Prototype',
        version: block.prototypeVersion || 'v0.1',
        buildStage: block.buildStage || 'Engineering Prototype',
        status: block.prototypeStatus || 'Testing',
        materialsUsed: block.materialsUsed || '',
        observations: block.observations || '',
      });
      updateKnowledgePage(currentPage.id, (prev) => ({
        ...prev,
        linkedRecords: {
          ...prev.linkedRecords,
          prototypeIds: [...prev.linkedRecords.prototypeIds, created.id],
        },
      }));
      flashNotice(`Saved prototype "${created.name}" (${created.prototypeCode}) to Project DB.`);
    }
  };

  const handleToggleRecordLink = (
    category: keyof KnowledgeLinkedRecords,
    recordId: string,
    label: string
  ) => {
    if (!currentPage) return;
    const existing = currentPage.linkedRecords[category] || [];
    const isLinked = existing.includes(recordId);
    updateKnowledgePage(currentPage.id, (prev) => ({
      ...prev,
      linkedRecords: {
        ...prev.linkedRecords,
        [category]: isLinked
          ? prev.linkedRecords[category].filter((x) => x !== recordId)
          : [...prev.linkedRecords[category], recordId],
      },
    }));
    if (!isLinked) {
      addRelationship({
        projectId: currentPage.projectId,
        sourceId: currentPage.id,
        sourceType: 'knowledge_page',
        targetId: recordId,
        targetType: category.replace(/Ids$/, ''),
        relationshipType: 'references',
        notes: `Linked from Knowledge Page ${currentPage.pageCode} to ${label}.`,
      });
    }
  };

  const handleApplyFoundationPatch = (foundationId: string, patch: FoundationAiPatch) => {
    if (patch.requiresLockOverride) {
      flashNotice('Blocked: Patch touches a LOCKED/APPROVED element.');
      return;
    }
    updateFoundation(foundationId, (prev) => {
      if (!prev.sections) return prev;
      const sectionKey = patch.sectionKey as keyof FoundationSectionsData;
      const secObj = prev.sections[sectionKey];
      if (!secObj || typeof secObj !== 'object') return prev;
      return {
        ...prev,
        sections: {
          ...prev.sections,
          [sectionKey]: {
            ...(secObj as Record<string, unknown>),
            [patch.field]: patch.value,
          },
        },
      };
    });
    flashNotice(`Applied approved update to Foundation (${patch.sectionKey}.${patch.field}).`);
  };

  const handleExecuteConvertToSpec = () => {
    if (!currentPage) return;
    if (convertTargetMode === 'new') {
      const created = createSpecificationFromKnowledge(
        currentPage.id,
        selectedBlockIds.length > 0 ? selectedBlockIds : undefined,
        convertNewSpecName.trim() || undefined
      );
      if (created) {
        setShowConvertModal(false);
        setSelectedBlockIds([]);
        setActiveModule('specifications');
      }
    } else if (convertTargetSpecId) {
      const updated = appendKnowledgeToSpecification(
        currentPage.id,
        convertTargetSpecId,
        selectedBlockIds.length > 0 ? selectedBlockIds : undefined
      );
      if (updated) {
        setShowConvertModal(false);
        setSelectedBlockIds([]);
        setActiveModule('specifications');
      }
    }
  };

  const resolvedActiveColId =
    currentPage?.columns.find((c) => c.id === activeColumnId)?.id ||
    currentPage?.columns[0]?.id ||
    '';

  const isFocusMode = mode === 'focus';

  return (
    <div className="flex flex-col h-full bg-slate-50 overflow-hidden">
      {/* Main Workspace Row */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Page Navigator & Knowledge Base */}
        {!isFocusMode && showLeftNav && (
          <KnowledgeSidebar
            projects={projects}
            selectedProjectId={selectedProjectId}
            onSelectProjectId={setSelectedProjectId}
            pages={knowledgePages}
            activePageId={currentPage?.id || ''}
            onSelectPage={(id) => {
              setActiveKnowledgePageId(id);
              setSelectedBlockIds([]);
            }}
            onCreatePage={handleCreatePage}
            onDuplicatePage={duplicateKnowledgePage}
            onDeletePage={deleteKnowledgePage}
            sources={knowledgeSources}
            onOpenResearchMode={() => setMode('research')}
          />
        )}

        {/* Center Main Workspace */}
        <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {!currentPage ? (
            <div className="flex-1 flex items-center justify-center p-8">
              <div className="max-w-md w-full bg-white border border-slate-200 rounded-md p-6 text-center space-y-4">
                <div className="w-10 h-10 rounded-md bg-slate-100 text-slate-800 flex items-center justify-center mx-auto">
                  <NotebookPen className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-base font-semibold text-slate-900">
                    FOUNDRY Knowledge Workspace
                  </h2>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Create multi-column design notebooks, index research documents for RAG,
                    explore architecture on the concept whiteboard, and convert knowledge directly
                    into formal MIL-STD specifications.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2 justify-center">
                  <button
                    type="button"
                    onClick={handleSeedStarterKnowledge}
                    className="px-3.5 py-2 rounded bg-slate-900 text-white text-xs font-medium hover:bg-slate-800"
                  >
                    Create Starter Engineering Workspace
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCreatePage(null)}
                    className="px-3.5 py-2 rounded border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50"
                  >
                    Blank Knowledge Page
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Active Page Context Bar */}
              <div className="bg-white border-b border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  {!isFocusMode && (
                    <button
                      type="button"
                      onClick={() => setShowLeftNav((v) => !v)}
                      className="p-1.5 rounded border border-slate-200 text-slate-600 hover:bg-slate-50"
                      title="Toggle Page Navigator"
                    >
                      {showLeftNav ? (
                        <PanelLeftClose className="w-3.5 h-3.5" />
                      ) : (
                        <PanelLeftOpen className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}

                  <span className="font-mono-tabular text-[11px] text-slate-500 shrink-0">
                    {currentPage.pageCode}
                  </span>

                  <input
                    value={currentPage.title}
                    onChange={(e) =>
                      updateKnowledgePage(currentPage.id, (prev) => ({
                        ...prev,
                        title: e.target.value,
                      }))
                    }
                    className="text-sm font-semibold text-slate-900 bg-transparent border-b border-transparent focus:border-slate-300 focus:outline-none min-w-[180px] flex-1"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0 text-xs">
                  <select
                    value={currentPage.projectId}
                    onChange={(e) =>
                      updateKnowledgePage(currentPage.id, (prev) => ({
                        ...prev,
                        projectId: e.target.value,
                      }))
                    }
                    className="border border-slate-200 rounded px-2 py-1 bg-slate-50 text-slate-700 max-w-[170px]"
                    title="Associate Knowledge Page with Project"
                  >
                    <option value="">Unassigned Project</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.projectId} · {p.projectName}
                      </option>
                    ))}
                  </select>

                  <select
                    value={currentPage.status}
                    onChange={(e) =>
                      updateKnowledgePage(currentPage.id, (prev) => ({
                        ...prev,
                        status: e.target.value as KnowledgePage['status'],
                      }))
                    }
                    className="border border-slate-200 rounded px-2 py-1 bg-slate-50 text-slate-700"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Active">Active</option>
                    <option value="In Review">In Review</option>
                    <option value="Approved">Approved</option>
                  </select>

                  {(mode === 'notebook' || mode === 'focus') && (
                    <button
                      type="button"
                      onClick={handleAddColumn}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 whitespace-nowrap"
                    >
                      <Columns className="w-3.5 h-3.5" /> Add Column
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setConvertNewSpecName(`${currentPage.title} — Technical Specification`);
                      setConvertTargetSpecId(specifications[0]?.id || '');
                      setShowConvertModal(true);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-900 text-white hover:bg-slate-800 font-medium whitespace-nowrap"
                  >
                    <FileCheck2 className="w-3.5 h-3.5" />
                    <span>
                      {selectedBlockIds.length > 0
                        ? `Convert (${selectedBlockIds.length}) to Spec`
                        : 'Convert to Spec'}
                    </span>
                  </button>

                  {!isFocusMode && (
                    <button
                      type="button"
                      onClick={() => setShowRightPanel((v) => !v)}
                      className="p-1.5 rounded border border-slate-200 text-slate-600 hover:bg-slate-50"
                      title="Toggle Studio & Inspector Panel"
                    >
                      {showRightPanel ? (
                        <PanelRightClose className="w-3.5 h-3.5" />
                      ) : (
                        <PanelRightOpen className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </div>

              {notice && (
                <div className="bg-slate-900 text-white text-xs px-4 py-1.5 flex items-center justify-between">
                  <span>{notice}</span>
                  <button type="button" onClick={() => setNotice(null)}>
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Active Mode Viewport */}
              <div className="flex-1 overflow-hidden">
                {(mode === 'notebook' || mode === 'focus') && (
                  <div
                    className={`h-full overflow-auto p-4 ${
                      isFocusMode ? 'max-w-4xl mx-auto' : ''
                    }`}
                  >
                    {/* Multi-column container */}
                    <div className="flex flex-col lg:flex-row gap-4 items-start min-h-full">
                      {currentPage.columns.map((col) => (
                        <div
                          key={col.id}
                          style={{ flex: col.widthWeight || 1 }}
                          onClick={() => setActiveColumnId(col.id)}
                          className={`w-full lg:min-w-[320px] rounded-md border bg-slate-100/70 flex flex-col ${
                            resolvedActiveColId === col.id
                              ? 'border-slate-300'
                              : 'border-slate-200'
                          }`}
                        >
                          {/* Column Header */}
                          <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-slate-200 bg-white rounded-t-md">
                            <input
                              value={col.title}
                              onChange={(e) =>
                                updateKnowledgePage(currentPage.id, (prev) => ({
                                  ...prev,
                                  columns: prev.columns.map((c) =>
                                    c.id === col.id ? { ...c, title: e.target.value } : c
                                  ),
                                }))
                              }
                              className="text-xs font-semibold text-slate-900 bg-transparent focus:outline-none min-w-0 flex-1"
                            />
                            <div className="flex items-center gap-1.5 shrink-0 text-[10px]">
                              <select
                                value={col.widthWeight || 1}
                                onChange={(e) =>
                                  updateKnowledgePage(currentPage.id, (prev) => ({
                                    ...prev,
                                    columns: prev.columns.map((c) =>
                                      c.id === col.id
                                        ? { ...c, widthWeight: Number(e.target.value) }
                                        : c
                                    ),
                                  }))
                                }
                                className="border border-slate-200 rounded px-1 py-0.5 bg-slate-50 font-mono-tabular text-slate-600"
                                title="Column width ratio"
                              >
                                <option value={1}>1x</option>
                                <option value={1.5}>1.5x</option>
                                <option value={2}>2x</option>
                              </select>
                              <span className="font-mono-tabular text-slate-400">
                                {col.blocks.length}
                              </span>
                              {currentPage.columns.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveColumn(col.id)}
                                  className="text-slate-400 hover:text-red-600"
                                  title="Remove column"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Column Blocks */}
                          <div className="p-2.5 space-y-2.5">
                            {col.blocks.map((blk, bIdx) => (
                              <KnowledgeBlockRenderer
                                key={blk.id}
                                block={blk}
                                columnId={col.id}
                                columns={currentPage.columns}
                                index={bIdx}
                                totalInColumn={col.blocks.length}
                                isSelectedForExport={selectedBlockIds.includes(blk.id)}
                                onToggleSelectForExport={(bid) =>
                                  setSelectedBlockIds((prev) =>
                                    prev.includes(bid)
                                      ? prev.filter((x) => x !== bid)
                                      : [...prev, bid]
                                  )
                                }
                                onChange={(updated) => handleUpdateBlock(col.id, updated)}
                                onMoveVertical={(dir) =>
                                  handleMoveBlockVertical(col.id, blk.id, dir)
                                }
                                onMoveToColumn={(targetId) =>
                                  handleMoveBlockToColumn(col.id, targetId, blk.id)
                                }
                                onDuplicate={() => handleDuplicateBlock(col.id, blk)}
                                onDelete={() => handleDeleteBlock(col.id, blk.id)}
                                onSyncToProjectDb={handleSyncBlockToProjectDb}
                              />
                            ))}

                            {/* Add Block Trigger */}
                            <div className="relative">
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenAddMenuColId((prev) =>
                                    prev === col.id ? null : col.id
                                  )
                                }
                                className="w-full py-1.5 rounded border border-dashed border-slate-300 bg-white/70 hover:bg-white text-xs text-slate-600 font-medium flex items-center justify-center gap-1"
                              >
                                <Plus className="w-3.5 h-3.5" /> Add Design Block
                              </button>

                              {openAddMenuColId === col.id && (
                                <div className="mt-1.5 rounded-md border border-slate-200 bg-white shadow-md p-2 grid grid-cols-1 sm:grid-cols-2 gap-1 z-20">
                                  {KNOWLEDGE_BLOCK_LIBRARY.map((item) => (
                                    <button
                                      key={item.type}
                                      type="button"
                                      onClick={() =>
                                        handleInsertBlock(
                                          col.id,
                                          createDefaultKnowledgeBlock(
                                            item.type as KnowledgeBlockType
                                          )
                                        )
                                      }
                                      className="text-left px-2 py-1.5 rounded hover:bg-slate-50 text-xs"
                                    >
                                      <div className="font-medium text-slate-900 truncate">
                                        {item.label}
                                      </div>
                                      <div className="text-[10px] text-slate-500 truncate">
                                        {item.category}
                                      </div>
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {mode === 'whiteboard' && currentBoard && (
                  <KnowledgeWhiteboard
                    board={currentBoard}
                    page={currentPage}
                    foundations={foundations}
                    specifications={specifications}
                    components={components}
                    onSaveBoard={saveKnowledgeWhiteboard}
                  />
                )}

                {mode === 'research' && (
                  <KnowledgeResearchView
                    projectId={currentPage.projectId || selectedProjectId}
                    page={currentPage}
                    sources={knowledgeSources}
                    onAddSource={addKnowledgeSource}
                    onDeleteSource={deleteKnowledgeSource}
                    onToggleAttachToPage={(sourceId) => {
                      const attached = currentPage.sourceIds.includes(sourceId);
                      updateKnowledgePage(currentPage.id, (prev) => ({
                        ...prev,
                        sourceIds: attached
                          ? prev.sourceIds.filter((x) => x !== sourceId)
                          : [...prev.sourceIds, sourceId],
                      }));
                    }}
                    onInsertCitationBlock={(blk) => {
                      handleInsertBlock(resolvedActiveColId, blk);
                      setMode('notebook');
                    }}
                  />
                )}

                {mode === 'document_viewer' && (
                  <KnowledgeDocumentViewer
                    page={currentPage}
                    project={activeProject}
                    sources={knowledgeSources}
                    onConvertToSpec={() => {
                      setConvertNewSpecName(`${currentPage.title} — Technical Specification`);
                      setShowConvertModal(true);
                    }}
                  />
                )}

                {mode === 'components' && (
                  <div className="h-full overflow-y-auto p-5 bg-slate-50">
                    <div className="max-w-5xl mx-auto space-y-4">
                      <div className="bg-white border border-slate-200 rounded-md p-4 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-semibold text-slate-900">
                            Interactive Design Component & Block Catalog (17)
                          </h3>
                          <p className="text-xs text-slate-500">
                            Insert modular engineering blocks directly into "{currentPage.title}"
                            column "{currentPage.columns.find((c) => c.id === resolvedActiveColId)?.title}".
                          </p>
                        </div>
                        <select
                          value={resolvedActiveColId}
                          onChange={(e) => setActiveColumnId(e.target.value)}
                          className="text-xs border border-slate-200 rounded px-2.5 py-1.5 bg-slate-50"
                        >
                          {currentPage.columns.map((c) => (
                            <option key={c.id} value={c.id}>
                              Insert into: {c.title}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {KNOWLEDGE_BLOCK_LIBRARY.map((item) => (
                          <div
                            key={item.type}
                            className="bg-white border border-slate-200 rounded-md p-3.5 flex flex-col justify-between gap-3"
                          >
                            <div>
                              <div className="text-[10px] font-mono-tabular uppercase text-slate-500">
                                {item.category}
                              </div>
                              <div className="text-xs font-semibold text-slate-900 mt-0.5">
                                {item.label}
                              </div>
                              <p className="text-[11px] text-slate-600 mt-1">
                                {item.shortDescription}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                handleInsertBlock(
                                  resolvedActiveColId,
                                  createDefaultKnowledgeBlock(item.type as KnowledgeBlockType)
                                );
                                setMode('notebook');
                              }}
                              className="w-full py-1.5 rounded border border-slate-200 bg-slate-50 hover:bg-slate-900 hover:text-white text-xs font-medium text-slate-800 transition-colors"
                            >
                              Insert & Open Notebook
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {mode === 'ai_assistant' && (
                  <KnowledgeAiPanel
                    page={currentPage}
                    project={activeProject}
                    sources={knowledgeSources}
                    foundations={foundations}
                    specifications={specifications}
                    decisions={decisions}
                    components={components}
                    materials={materials}
                    onInsertBlock={(colId, blk) => {
                      handleInsertBlock(colId, blk);
                      setMode('notebook');
                    }}
                    onApplyFoundationPatch={handleApplyFoundationPatch}
                  />
                )}
              </div>
            </>
          )}
        </main>

        {/* Right Panel: Studio / Sources / Components / Unified DB Links */}
        {currentPage && !isFocusMode && showRightPanel && (
          <KnowledgeRightPanel
            activeTab={rightTab}
            onChangeTab={setRightTab}
            page={currentPage}
            activeColumnId={resolvedActiveColId}
            onSelectColumnId={setActiveColumnId}
            project={activeProject}
            sources={knowledgeSources}
            foundations={foundations}
            specifications={specifications}
            components={components}
            materials={materials}
            decisions={decisions}
            assets={assets}
            prototypes={prototypes}
            reviews={reviews}
            onInsertBlock={handleInsertBlock}
            onToggleSourceLink={(sourceId) => {
              const attached = currentPage.sourceIds.includes(sourceId);
              updateKnowledgePage(currentPage.id, (prev) => ({
                ...prev,
                sourceIds: attached
                  ? prev.sourceIds.filter((x) => x !== sourceId)
                  : [...prev.sourceIds, sourceId],
              }));
            }}
            onToggleRecordLink={handleToggleRecordLink}
            onApplyFoundationPatch={handleApplyFoundationPatch}
            onCreateSpecFromStudio={() => {
              setConvertNewSpecName(`${currentPage.title} — Technical Specification`);
              setShowConvertModal(true);
            }}
          />
        )}
      </div>

      {/* Bottom Toolbar (7 Workspace Modes + Quick Studio Trigger) */}
      <footer className="bg-white border-t border-slate-200 px-4 py-1.5 flex items-center justify-between gap-3 shrink-0 overflow-x-auto">
        <div className="flex items-center gap-1">
          {WORKSPACE_MODES.map((m) => {
            const Icon = m.icon;
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>

        <div className="hidden md:flex items-center gap-3 text-[11px] text-slate-500 font-mono-tabular shrink-0">
          {currentPage && (
            <>
              <span>
                {currentPage.columns.length} cols ·{' '}
                {currentPage.columns.reduce((acc, c) => acc + c.blocks.length, 0)} blocks
              </span>
              <span>·</span>
              <button
                type="button"
                onClick={() => {
                  setShowRightPanel(true);
                  setRightTab('studio');
                  if (isFocusMode) setMode('notebook');
                }}
                className="inline-flex items-center gap-1 text-slate-700 hover:text-slate-900 font-sans font-medium"
              >
                <Sparkles className="w-3 h-3" /> Studio Panel
              </button>
            </>
          )}
        </div>
      </footer>

      {/* Convert Knowledge to Formal Specification Modal */}
      {showConvertModal && currentPage && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-md max-w-md w-full p-5 space-y-4 shadow-lg text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                Convert Knowledge to Formal Specification
              </h3>
              <button
                type="button"
                onClick={() => setShowConvertModal(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-slate-600">
              {selectedBlockIds.length > 0
                ? `Exporting ${selectedBlockIds.length} selected block(s) from "${currentPage.title}".`
                : `Exporting all ${currentPage.columns.reduce(
                    (a, c) => a + c.blocks.length,
                    0
                  )} blocks from "${currentPage.title}" into structured Part III specification sections.`}
            </p>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConvertTargetMode('new')}
                className={`py-2 px-3 rounded border font-medium ${
                  convertTargetMode === 'new'
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                New Specification
              </button>
              <button
                type="button"
                disabled={specifications.length === 0}
                onClick={() => setConvertTargetMode('append')}
                className={`py-2 px-3 rounded border font-medium disabled:opacity-40 ${
                  convertTargetMode === 'append'
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                Append to Existing
              </button>
            </div>

            {convertTargetMode === 'new' ? (
              <label className="block">
                <span className="text-[11px] font-medium text-slate-700">
                  New Specification Title
                </span>
                <input
                  value={convertNewSpecName}
                  onChange={(e) => setConvertNewSpecName(e.target.value)}
                  className="mt-1 w-full border border-slate-200 rounded px-2.5 py-1.5 text-slate-900"
                />
              </label>
            ) : (
              <label className="block">
                <span className="text-[11px] font-medium text-slate-700">
                  Target Specification Document
                </span>
                <select
                  value={convertTargetSpecId}
                  onChange={(e) => setConvertTargetSpecId(e.target.value)}
                  className="mt-1 w-full border border-slate-200 rounded px-2.5 py-1.5 bg-slate-50"
                >
                  {specifications.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.identity.documentId} · {s.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowConvertModal(false)}
                className="px-3 py-1.5 rounded border border-slate-200 text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteConvertToSpec}
                className="px-3.5 py-1.5 rounded bg-slate-900 text-white font-medium hover:bg-slate-800"
              >
                Generate & Open Specification
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
