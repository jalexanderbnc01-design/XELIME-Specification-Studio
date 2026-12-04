import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  FilePlus2,
  GitBranch,
  Layers,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  DesignMaturityLevel,
  DesignProject,
  FoundationDocumentTypeId,
  FoundationRecord,
  FoundationSectionKey,
  SpecDisciplineId,
} from '../types/spec';
import {
  DEFAULT_TRANSFER_SELECTION,
  DESIGN_MATURITY_SCALE,
  FOUNDATION_DOCUMENT_TYPES,
  FOUNDATION_WORKFLOW_LIBRARY,
  FoundationToSpecTransferSelection,
  WorkflowPreset,
  getMaturityMeta,
} from '../data/foundationData';

/* 1. New Foundation Document Modal */
export function NewFoundationModal({
  isOpen,
  projects,
  defaultProjectId,
  onClose,
  onCreate,
}: {
  isOpen: boolean;
  projects: DesignProject[];
  defaultProjectId?: string;
  onClose: () => void;
  onCreate: (opts: {
    title: string;
    documentType: FoundationDocumentTypeId;
    projectId: string;
    sampleUltratech?: boolean;
  }) => void;
}) {
  const [title, setTitle] = useState('New Design Foundation');
  const [documentType, setDocumentType] =
    useState<FoundationDocumentTypeId>('design_foundation');
  const [projectId, setProjectId] = useState(defaultProjectId || projects[0]?.id || '');

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-lg w-full overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-slate-700" />
            <h2 className="text-sm font-bold text-slate-900">
              New Design Foundation Document
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Document Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Ultratech Backpack — Design Foundation"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Document Type
              </label>
              <select
                value={documentType}
                onChange={(e) =>
                  setDocumentType(e.target.value as FoundationDocumentTypeId)
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white text-slate-900"
              >
                {FOUNDATION_DOCUMENT_TYPES.map((dt) => (
                  <option key={dt.id} value={dt.id}>
                    {dt.code} — {dt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Linked Design Project
              </label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white text-slate-900"
              >
                <option value="">Standalone (Unlinked)</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.projectId} — {p.projectName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600">
            <strong className="text-slate-900">
              {FOUNDATION_DOCUMENT_TYPES.find((d) => d.id === documentType)?.code}:
            </strong>{' '}
            {FOUNDATION_DOCUMENT_TYPES.find((d) => d.id === documentType)?.description}
          </div>
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onCreate({
                title: 'Ultratech Backpack — Design Foundation',
                documentType: 'design_foundation',
                projectId,
                sampleUltratech: true,
              });
              onClose();
            }}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Load Ultratech Sample
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onCreate({
                  title: title.trim() || 'Design Foundation Document',
                  documentType,
                  projectId,
                });
                onClose();
              }}
              className="px-4 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
            >
              Create Foundation
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* 2. Categorized Workflow Picker Modal (2.2 + 2.5) */
export function WorkflowPickerModal({
  isOpen,
  targetSectionKey,
  currentWorkflowId,
  onClose,
  onSelectPreset,
}: {
  isOpen: boolean;
  targetSectionKey: FoundationSectionKey | null;
  currentWorkflowId?: string;
  onClose: () => void;
  onSelectPreset: (preset: WorkflowPreset) => void;
}) {
  const categories = useMemo(() => {
    const map = new Map<string, WorkflowPreset[]>();
    FOUNDATION_WORKFLOW_LIBRARY.forEach((wf) => {
      const list = map.get(wf.category) || [];
      list.push(wf);
      map.set(wf.category, list);
    });
    return Array.from(map.entries());
  }, []);

  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [search, setSearch] = useState('');

  if (!isOpen || !targetSectionKey) return null;

  const filtered = FOUNDATION_WORKFLOW_LIBRARY.filter((wf) => {
    const matchCat = activeCategory === 'All' || wf.category === activeCategory;
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      wf.name.toLowerCase().includes(q) ||
      wf.description.toLowerCase().includes(q) ||
      wf.category.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-slate-700" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Assign Section {targetSectionKey} Workflow Type
              </h2>
              <p className="text-[11px] text-slate-500">
                Choose a design, engineering, manufacturing, software, or custom development workflow.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-slate-200 bg-slate-50 space-y-2.5">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter workflows by name, stage, or discipline..."
            className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
          />
          <div className="flex flex-wrap gap-1.5">
            {['All', ...categories.map(([c]) => c)].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                  activeCategory === cat
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((wf) => {
            const isSelected = currentWorkflowId === wf.id;
            return (
              <button
                key={wf.id}
                type="button"
                onClick={() => {
                  onSelectPreset(wf);
                  onClose();
                }}
                className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                  isSelected
                    ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900'
                    : 'border-slate-200 bg-white hover:border-slate-400'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">{wf.name}</span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-medium text-slate-600">
                      {wf.category}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                    {wf.description}
                  </p>
                </div>
                <div className="text-[10.5px] font-mono-tabular text-slate-500 pt-1.5 border-t border-slate-100">
                  {wf.stages.join(' → ')}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* 3. Gated D0–D8 Design Maturity Advancement Modal (2.7) */
export function AdvanceMaturityModal({
  isOpen,
  foundation,
  defaultApprover,
  onClose,
  onAdvance,
}: {
  isOpen: boolean;
  foundation: FoundationRecord;
  defaultApprover: string;
  onClose: () => void;
  onAdvance: (params: {
    targetLevel: DesignMaturityLevel;
    approvedBy: string;
    evidence: string;
  }) => void;
}) {
  const currentLevel = foundation.maturityLevel || 'D1';
  const currentIdx = Math.max(
    0,
    DESIGN_MATURITY_SCALE.findIndex((m) => m.level === currentLevel)
  );
  const nextDefault =
    DESIGN_MATURITY_SCALE[Math.min(currentIdx + 1, DESIGN_MATURITY_SCALE.length - 1)].level;

  const [targetLevel, setTargetLevel] = useState<DesignMaturityLevel>(nextDefault);
  const [approvedBy, setApprovedBy] = useState(defaultApprover || '');
  const [evidence, setEvidence] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const isSoftware = foundation.disciplineProfile === 'software_design';
  const targetMeta = getMaturityMeta(targetLevel);

  const handleConfirm = () => {
    if (!approvedBy.trim()) {
      setError('Designer approval name is required before changing maturity.');
      return;
    }
    if (evidence.trim().length < 8) {
      setError('Supporting evidence or review documentation is required to advance maturity.');
      return;
    }
    setError(null);
    onAdvance({
      targetLevel,
      approvedBy: approvedBy.trim(),
      evidence: evidence.trim(),
    });
    setEvidence('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Design Maturity Progression (D0–D8)
            </h2>
            <p className="text-[11px] text-slate-500">
              Advancement requires explicit designer approval and supporting verification evidence.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="grid grid-cols-3 gap-1.5">
            {DESIGN_MATURITY_SCALE.map((m) => {
              const isCur = m.level === currentLevel;
              const isTarget = m.level === targetLevel;
              return (
                <button
                  key={m.level}
                  type="button"
                  onClick={() => setTargetLevel(m.level)}
                  className={`text-left p-2.5 rounded-lg border text-[11px] cursor-pointer transition-colors ${
                    isTarget
                      ? 'bg-slate-900 text-white border-slate-900'
                      : isCur
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="font-mono-tabular font-bold flex items-center justify-between">
                    <span>
                      {m.level} · {m.label}
                    </span>
                    {isCur && (
                      <span className="text-[9.5px] uppercase px-1 rounded bg-emerald-200 text-emerald-900">
                        Current
                      </span>
                    )}
                  </div>
                  <div
                    className={`text-[10px] mt-0.5 ${
                      isTarget ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {isSoftware ? m.softwareLegacyLabel : m.requiredOutcome}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 flex items-center gap-2">
            <span className="font-mono-tabular font-bold px-2 py-0.5 rounded bg-white border border-slate-300">
              {currentLevel}
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-mono-tabular font-bold px-2 py-0.5 rounded bg-slate-900 text-white">
              {targetLevel} · {targetMeta.label}
            </span>
            <span className="text-slate-500 ml-1">({targetMeta.requiredOutcome})</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Approved By (Designer / Lead) *
              </label>
              <input
                type="text"
                value={approvedBy}
                onChange={(e) => setApprovedBy(e.target.value)}
                placeholder="Designer full name"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target Level
              </label>
              <div className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-mono-tabular text-slate-800">
                {targetLevel} — {targetMeta.label}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Supporting Evidence &amp; Review Record *
            </label>
            <textarea
              rows={3}
              value={evidence}
              onChange={(e) => setEvidence(e.target.value)}
              placeholder="Reference CAD/prototype artifact, test results, design review date, or lock contract sign-off..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
          </div>

          {error && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {foundation.maturityHistory && foundation.maturityHistory.length > 0 && (
            <div className="pt-2 border-t border-slate-200 space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Approval Evidence History
              </div>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {foundation.maturityHistory.map((h) => (
                  <div
                    key={h.id}
                    className="p-2 rounded bg-slate-50 border border-slate-200 text-[11px] text-slate-700"
                  >
                    <div className="font-semibold flex items-center justify-between">
                      <span>
                        {h.fromLevel} → {h.toLevel} · Approved by {h.approvedBy}
                      </span>
                      <span className="font-mono-tabular text-[10px] text-slate-400">
                        {h.timestamp.slice(0, 10)}
                      </span>
                    </div>
                    <div className="text-slate-600 mt-0.5">{h.evidence}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Approve &amp; Record Maturity
          </button>
        </div>
      </div>
    </div>
  );
}

/* 4. Reset Foundation Confirmation Modal (2.2) */
export function ResetFoundationModal({
  isOpen,
  foundationTitle,
  onClose,
  onConfirmReset,
}: {
  isOpen: boolean;
  foundationTitle: string;
  onClose: () => void;
  onConfirmReset: () => void;
}) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-md w-full p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-rose-50 text-rose-700 shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-slate-900">
              Reset Foundation Document?
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              This will clear all 10 sections, assigned workflows, reference assets, and design lock rows inside{' '}
              <strong className="text-slate-900">{foundationTitle}</strong>. Your document metadata and project link remain intact.
            </p>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirmReset();
              onClose();
            }}
            className="px-3.5 py-1.5 rounded-lg bg-rose-700 text-white text-xs font-semibold hover:bg-rose-800 cursor-pointer"
          >
            Reset Sections
          </button>
        </div>
      </div>
    </div>
  );
}

/* 5. Create Specification from Foundation Modal (2.11) */
export function FoundationToSpecModal({
  isOpen,
  foundation,
  disciplineProfile,
  onClose,
  onGenerate,
}: {
  isOpen: boolean;
  foundation: FoundationRecord;
  disciplineProfile: SpecDisciplineId;
  onClose: () => void;
  onGenerate: (selection: FoundationToSpecTransferSelection) => void;
}) {
  const [selection, setSelection] = useState<FoundationToSpecTransferSelection>({
    ...DEFAULT_TRANSFER_SELECTION,
  });

  if (!isOpen) return null;

  const toggle = (key: keyof FoundationToSpecTransferSelection) => {
    setSelection((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const options: Array<{
    key: keyof FoundationToSpecTransferSelection;
    label: string;
    target: string;
  }> = [
    {
      key: 'includeIdentityAndPurpose',
      label: 'Design Identity, Purpose & Design Version',
      target: 'Part I Title Page, Part II Revision Log & Sec 1.0 Scope',
    },
    {
      key: 'includeReferences',
      label: 'Authoritative Base & Reference Library',
      target: 'Part III Sec 2.0 Applicable Documents',
    },
    {
      key: 'includeStructureAndFunctions',
      label: 'Architecture, Dimensions & Functionality',
      target: 'Part III Sec 3.0 Draft Requirements & Envelope Dimension',
    },
    {
      key: 'includeDesignLocks',
      label: 'LOCKED & APPROVED Design Lock Contract Items',
      target: 'Part III Sec 3.0 Baseline Preservation Requirements',
    },
    {
      key: 'includeInteractionsAndConfigs',
      label: 'Interaction Contract & Size/Configuration States',
      target: 'Part III Sec 3.0 Draft Operational Requirements',
    },
    {
      key: 'includeIntegration',
      label: 'Integration & Interface Boundaries',
      target: 'Part III Sec 3.0 Interface Requirements',
    },
    {
      key: 'includeValidationAndRisks',
      label: 'Validation Criteria, Known Risks & Rationale',
      target: 'Part III Sec 4.0 Verification Checklist & Sec 6.0 Notes',
    },
    {
      key: 'includeAssetsToPart4',
      label: 'Sketches, Renders, CAD & Drawings',
      target: 'Part IV Specification Sheet & Drawing Blocks',
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-xl w-full overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FilePlus2 className="w-4 h-4 text-slate-800" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Create Specification from Foundation
              </h2>
              <p className="text-[11px] text-slate-500">
                Generates a MIL-STD specification ({disciplineProfile.replace(/_/g, ' ')}) with draft requirements flagged for confirmation.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-2.5 max-h-[60vh] overflow-y-auto">
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2">
            <Layers className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              Transferred requirements and dimensions are created as <strong>Draft / Proposed</strong> blocks inside <strong>{foundation.sections?.identity.designName || foundation.title} — Specification</strong> so you can review and approve tolerances before formal release.
            </span>
          </div>

          {options.map((opt) => (
            <label
              key={opt.key}
              className="flex items-start gap-3 p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={selection[opt.key]}
                onChange={() => toggle(opt.key)}
                className="mt-0.5 rounded border-slate-300 text-slate-900"
              />
              <div className="text-xs">
                <div className="font-semibold text-slate-900">{opt.label}</div>
                <div className="text-[11px] text-slate-500">→ {opt.target}</div>
              </div>
            </label>
          ))}
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onGenerate(selection);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            Generate &amp; Open Specification
          </button>
        </div>
      </div>
    </div>
  );
}
