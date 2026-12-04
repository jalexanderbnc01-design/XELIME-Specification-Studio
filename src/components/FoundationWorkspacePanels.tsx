import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  GitBranch,
  ImagePlus,
  Lock,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  DesignLockStatus,
  FoundationAiAction,
  FoundationLockItem,
  FoundationRecord,
  FoundationReferenceAsset,
  FoundationSectionKey,
  FoundationSectionsData,
  FoundationWorkflowConfig,
  FoundationWorkflowStatus,
  ReferenceAssetRole,
  ReferenceAssetType,
} from '../types/spec';
import {
  DESIGN_LOCK_STATUS_META,
  FOUNDATION_WORKFLOW_LIBRARY,
  REFERENCE_ASSET_ROLES,
  REFERENCE_ASSET_TYPES,
} from '../data/foundationData';
import { generateId } from '../data/defaultSpecData';
import { FoundationAiPatch, FoundationAiResult } from '../services/specAiService';
import { isSafeDataImageUrl, toSafeHttpUrl } from '../utils/urlSafety';

const WORKFLOW_STATUSES: FoundationWorkflowStatus[] = [
  'Not Started',
  'Active',
  'Review',
  'Complete',
];

const WORKFLOW_STATUS_CLASS: Record<FoundationWorkflowStatus, string> = {
  'Not Started': 'bg-slate-100 text-slate-700 border-slate-300',
  Active: 'bg-sky-50 text-sky-900 border-sky-300',
  Review: 'bg-amber-50 text-amber-900 border-amber-300',
  Complete: 'bg-emerald-50 text-emerald-900 border-emerald-300',
};

const ROLE_BADGE_CLASS: Record<ReferenceAssetRole, string> = {
  Authoritative: 'bg-slate-900 text-white border-slate-900',
  Inspiration: 'bg-indigo-50 text-indigo-900 border-indigo-200',
  Supporting: 'bg-sky-50 text-sky-900 border-sky-200',
  Experimental: 'bg-amber-50 text-amber-900 border-amber-200',
  Obsolete: 'bg-slate-100 text-slate-500 border-slate-300 line-through',
};

const LOCK_STATUS_OPTIONS: DesignLockStatus[] = [
  'LOCKED',
  'APPROVED',
  'CHANGE',
  'EXPERIMENTAL',
  'REVIEW',
  'UNDEFINED',
  'REJECTED',
];

export const FOUNDATION_AI_ACTIONS: Array<{
  id: FoundationAiAction;
  label: string;
  hint: string;
}> = [
  { id: 'develop_idea', label: 'Develop Design Idea', hint: 'Expand concepts & detail' },
  { id: 'define_purpose', label: 'Define Purpose & Users', hint: 'Clarify Section 01 intent' },
  { id: 'identify_missing', label: 'Identify Missing Info', hint: 'Audit gaps across 01–10' },
  { id: 'suggest_workflow', label: 'Suggest Workflow', hint: 'Recommend methodology' },
  { id: 'explore_alternatives', label: 'Explore Alternatives', hint: 'Options for CHANGE scope' },
  { id: 'review_structure', label: 'Review Structure', hint: 'Check Section 03 envelope' },
  { id: 'identify_constraints', label: 'Identify Constraints', hint: 'Extract physical & interface limits' },
  { id: 'review_lock', label: 'Review Design Lock', hint: 'Check lock consistency' },
  { id: 'suggest_next_step', label: 'Suggest Next Step', hint: 'Maturity & lifecycle path' },
  { id: 'generate_requirements', label: 'Draft Requirements', hint: 'Proposed MIL-STD statements' },
  { id: 'review_foundation', label: 'Full Foundation Review', hint: 'Spec readiness audit' },
];

/* 1. Inline Section Workflow Editor (2.5) */
export function SectionWorkflowPanel({
  workflow,
  onChange,
  onChangePreset,
  onRemove,
}: {
  workflow: FoundationWorkflowConfig;
  onChange: (next: FoundationWorkflowConfig) => void;
  onChangePreset: () => void;
  onRemove: () => void;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="mb-3 rounded-lg border border-slate-200 bg-slate-50/90 overflow-hidden">
      <div className="px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-2 text-left cursor-pointer min-w-0"
        >
          {expanded ? (
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          )}
          <GitBranch className="w-3.5 h-3.5 text-slate-700 shrink-0" />
          <span className="text-xs font-semibold text-slate-900 truncate">
            {workflow.name}
          </span>
          <span className="text-[10.5px] text-slate-500 hidden sm:inline truncate">
            ({workflow.category})
          </span>
        </button>

        <div className="flex items-center gap-1.5">
          <select
            value={workflow.status}
            onChange={(e) =>
              onChange({
                ...workflow,
                status: e.target.value as FoundationWorkflowStatus,
              })
            }
            className={`px-2 py-0.5 rounded border text-[10.5px] font-semibold cursor-pointer ${WORKFLOW_STATUS_CLASS[workflow.status]}`}
          >
            {WORKFLOW_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onChangePreset}
            className="px-2 py-0.5 rounded border border-slate-300 bg-white text-[10.5px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Switch
          </button>
          <button
            type="button"
            onClick={onRemove}
            title="Remove workflow from section"
            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {workflow.stages.length > 0 && !expanded && (
        <div className="px-3 pb-2 text-[10.5px] font-mono-tabular text-slate-500 truncate">
          Stages: {workflow.stages.join(' → ')}
        </div>
      )}

      {expanded && (
        <div className="p-3 border-t border-slate-200 bg-white space-y-2.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10.5px] font-semibold text-slate-600 mb-1">
                Workflow Name
              </label>
              <input
                type="text"
                value={workflow.name}
                onChange={(e) => onChange({ ...workflow, name: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-[10.5px] font-semibold text-slate-600 mb-1">
                Stages (comma-separated)
              </label>
              <input
                type="text"
                value={workflow.stages.join(', ')}
                onChange={(e) =>
                  onChange({
                    ...workflow,
                    stages: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="Discover, Define, Develop, Deliver"
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono-tabular"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10.5px] font-semibold text-slate-600 mb-1">
              Description
            </label>
            <input
              type="text"
              value={workflow.description}
              onChange={(e) => onChange({ ...workflow, description: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[10.5px] font-semibold text-slate-600 mb-1">
                Inputs
              </label>
              <textarea
                rows={2}
                value={workflow.inputs}
                onChange={(e) => onChange({ ...workflow, inputs: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-[10.5px] font-semibold text-slate-600 mb-1">
                Actions
              </label>
              <textarea
                rows={2}
                value={workflow.actions}
                onChange={(e) => onChange({ ...workflow, actions: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-[10.5px] font-semibold text-slate-600 mb-1">
                Outputs
              </label>
              <textarea
                rows={2}
                value={workflow.outputs}
                onChange={(e) => onChange({ ...workflow, outputs: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10.5px] font-semibold text-slate-600 mb-1">
                Dependencies
              </label>
              <input
                type="text"
                value={workflow.dependencies}
                onChange={(e) => onChange({ ...workflow, dependencies: e.target.value })}
                placeholder="Prerequisite sections or locked decisions..."
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-[10.5px] font-semibold text-slate-600 mb-1">
                Completion Criteria
              </label>
              <input
                type="text"
                value={workflow.completionCriteria}
                onChange={(e) =>
                  onChange({ ...workflow, completionCriteria: e.target.value })
                }
                placeholder="Verification gate to mark Complete..."
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10.5px] font-semibold text-slate-600 mb-1">
              Workflow Notes
            </label>
            <textarea
              rows={2}
              value={workflow.notes}
              onChange={(e) => onChange({ ...workflow, notes: e.target.value })}
              placeholder="Team checkpoints, blockers, or methodology notes..."
              className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
            />
          </div>
        </div>
      )}
    </div>
  );
}

/* 2. Structured Reference & Asset Library (2.10) */
async function compressImageFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Empty image file.'));
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxDim = 900;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', 0.78);
        if (compressed.length > 350_000) {
          reject(new Error('Compressed image exceeds 350 KB cloud sync limit. Use an image URL or smaller file.'));
          return;
        }
        resolve(compressed);
      };
      img.onerror = () => reject(new Error('Unsupported image format.'));
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export function ReferenceLibraryEditor({
  assets,
  onChange,
}: {
  assets: FoundationReferenceAsset[];
  onChange: (next: FoundationReferenceAsset[]) => void;
}) {
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleAddAsset = () => {
    const item: FoundationReferenceAsset = {
      id: generateId('ast'),
      assetType: 'Sketch',
      title: 'New Reference Asset',
      referenceCodeOrUrl: '',
      revisionOrVersion: 'Rev A',
      role: 'Supporting',
      description: '',
      findingsOrRelevance: '',
    };
    onChange([...assets, item]);
  };

  const updateAsset = (id: string, patch: Partial<FoundationReferenceAsset>) => {
    onChange(assets.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  };

  const removeAsset = (id: string) => {
    onChange(assets.filter((a) => a.id !== id));
  };

  const handleFileUpload = async (id: string, file?: File) => {
    if (!file) return;
    setUploadError(null);
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      updateAsset(id, { imageUrl: dataUrl });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Image upload failed.');
    }
  };

  return (
    <div className="pt-2 border-t border-slate-200 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-semibold text-slate-900">
            Reference &amp; Asset Library ({assets.length})
          </div>
          <div className="text-[11px] text-slate-500">
            Track sketches, renders, CAD files, technical drawings, research, and material samples with explicit role status.
          </div>
        </div>
        <button
          type="button"
          onClick={handleAddAsset}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-semibold hover:bg-slate-800 cursor-pointer"
        >
          <Plus className="w-3 h-3" />
          Add Reference Asset
        </button>
      </div>

      {uploadError && (
        <div className="p-2 rounded bg-rose-50 border border-rose-200 text-[11px] text-rose-800">
          {uploadError}
        </div>
      )}

      {assets.length === 0 ? (
        <div className="p-4 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 text-center text-[11px] text-slate-500">
          No structured reference assets recorded yet. Add sketches, CAD references, standards, or material benchmarks.
        </div>
      ) : (
        <div className="space-y-2.5">
          {assets.map((asset) => {
            const safeImg =
              isSafeDataImageUrl(asset.imageUrl) || toSafeHttpUrl(asset.imageUrl)
                ? asset.imageUrl
                : '';
            return (
              <div
                key={asset.id}
                className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-2.5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={asset.assetType}
                    onChange={(e) =>
                      updateAsset(asset.id, {
                        assetType: e.target.value as ReferenceAssetType,
                      })
                    }
                    className="px-2 py-1 rounded border border-slate-300 bg-white text-[11px] font-medium"
                  >
                    {REFERENCE_ASSET_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={asset.title}
                    onChange={(e) => updateAsset(asset.id, { title: e.target.value })}
                    placeholder="Asset title"
                    className="flex-1 min-w-[140px] px-2.5 py-1 rounded border border-slate-300 bg-white text-xs font-semibold text-slate-900"
                  />
                  <select
                    value={asset.role}
                    onChange={(e) =>
                      updateAsset(asset.id, {
                        role: e.target.value as ReferenceAssetRole,
                      })
                    }
                    className={`px-2 py-1 rounded border text-[11px] font-semibold cursor-pointer ${ROLE_BADGE_CLASS[asset.role]}`}
                  >
                    {REFERENCE_ASSET_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => removeAsset(asset.id)}
                    title="Delete asset"
                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={asset.referenceCodeOrUrl}
                    onChange={(e) =>
                      updateAsset(asset.id, { referenceCodeOrUrl: e.target.value })
                    }
                    placeholder="Code / Link (e.g., DWG-104 or URL)"
                    className="sm:col-span-2 px-2.5 py-1 rounded border border-slate-300 bg-white text-[11px] font-mono-tabular"
                  />
                  <input
                    type="text"
                    value={asset.revisionOrVersion}
                    onChange={(e) =>
                      updateAsset(asset.id, { revisionOrVersion: e.target.value })
                    }
                    placeholder="Rev / Version"
                    className="px-2.5 py-1 rounded border border-slate-300 bg-white text-[11px] font-mono-tabular"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={asset.description}
                    onChange={(e) => updateAsset(asset.id, { description: e.target.value })}
                    placeholder="Description of asset"
                    className="px-2.5 py-1 rounded border border-slate-300 bg-white text-[11px]"
                  />
                  <input
                    type="text"
                    value={asset.findingsOrRelevance}
                    onChange={(e) =>
                      updateAsset(asset.id, { findingsOrRelevance: e.target.value })
                    }
                    placeholder="Key findings or design relevance"
                    className="px-2.5 py-1 rounded border border-slate-300 bg-white text-[11px]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 bg-white text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer">
                    <ImagePlus className="w-3.5 h-3.5" />
                    Attach Image
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        void handleFileUpload(asset.id, e.target.files?.[0])
                      }
                    />
                  </label>
                  <input
                    type="text"
                    value={asset.imageUrl?.startsWith('data:') ? '(Attached local image)' : asset.imageUrl || ''}
                    readOnly={Boolean(asset.imageUrl?.startsWith('data:'))}
                    onChange={(e) => updateAsset(asset.id, { imageUrl: e.target.value })}
                    placeholder="Or paste HTTPS image URL..."
                    className="flex-1 min-w-[160px] px-2.5 py-1 rounded border border-slate-300 bg-white text-[11px]"
                  />
                  {safeImg && (
                    <div className="flex items-center gap-2">
                      <img
                        src={safeImg}
                        alt={asset.title}
                        className="w-10 h-10 object-cover rounded border border-slate-300 bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => updateAsset(asset.id, { imageUrl: undefined })}
                        className="text-[10.5px] text-rose-600 hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* 3. Interactive Design Lock Contract Matrix (2.8) */
export function DesignLockMatrixEditor({
  lockItems,
  defaultAuthor,
  onChange,
}: {
  lockItems: FoundationLockItem[];
  defaultAuthor: string;
  onChange: (next: FoundationLockItem[]) => void;
}) {
  const handleAddItem = () => {
    const now = new Date().toISOString();
    onChange([
      ...lockItems,
      {
        id: generateId('lck'),
        element: '',
        status: 'REVIEW',
        category: 'General',
        rationale: '',
        authorizedBy: defaultAuthor || '',
        updatedAt: now,
      },
    ]);
  };

  const updateItem = (id: string, patch: Partial<FoundationLockItem>) => {
    const now = new Date().toISOString();
    onChange(
      lockItems.map((item) =>
        item.id === id ? { ...item, ...patch, updatedAt: now } : item
      )
    );
  };

  const removeItem = (id: string) => {
    onChange(lockItems.filter((item) => item.id !== id));
  };

  const lockedCount = lockItems.filter(
    (i) => i.status === 'LOCKED' || i.status === 'APPROVED'
  ).length;
  const changeCount = lockItems.filter(
    (i) => i.status === 'CHANGE' || i.status === 'EXPERIMENTAL'
  ).length;

  return (
    <div className="space-y-3">
      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[11px] text-slate-700">
          <Lock className="w-3.5 h-3.5 text-slate-900 shrink-0" />
          <span className="font-mono-tabular">
            <strong>Lock Cycle:</strong> LOCKED → CHANGE → EXPERIMENTAL → REVIEW → APPROVED → LOCKED
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-[10.5px] font-mono-tabular">
          <span className="px-2 py-0.5 rounded bg-slate-900 text-white">
            {lockedCount} Protected
          </span>
          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200">
            {changeCount} Active Scope
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-800">
          Design Element Lock Contract Table
        </span>
        <button
          type="button"
          onClick={handleAddItem}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-semibold hover:bg-slate-800 cursor-pointer"
        >
          <Plus className="w-3 h-3" />
          Add Lock Element
        </button>
      </div>

      {lockItems.length === 0 ? (
        <div className="p-4 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 text-center text-[11px] text-slate-500">
          No locked or scoped elements added yet. Add elements to explicitly control what is protected vs. open to change.
        </div>
      ) : (
        <div className="space-y-2">
          {lockItems.map((item) => {
            const meta = DESIGN_LOCK_STATUS_META[item.status];
            return (
              <div
                key={item.id}
                className="p-2.5 rounded-lg border border-slate-200 bg-white space-y-2"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={item.element}
                    onChange={(e) => updateItem(item.id, { element: e.target.value })}
                    placeholder="Design element (e.g., Overall silhouette, Aluminum buckle...)"
                    className="flex-1 min-w-[160px] px-2.5 py-1 rounded border border-slate-300 text-xs font-semibold text-slate-900"
                  />
                  <select
                    value={item.status}
                    onChange={(e) =>
                      updateItem(item.id, {
                        status: e.target.value as DesignLockStatus,
                      })
                    }
                    title={meta?.meaning}
                    className={`px-2 py-1 rounded border text-[11px] font-mono-tabular font-bold cursor-pointer ${
                      meta?.badgeClass || 'bg-slate-100 text-slate-700 border-slate-300'
                    }`}
                  >
                    {LOCK_STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st} className="bg-white text-slate-900">
                        {st}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={item.rationale}
                    onChange={(e) => updateItem(item.id, { rationale: e.target.value })}
                    placeholder="Rationale / authorization condition..."
                    className="sm:col-span-2 px-2.5 py-1 rounded border border-slate-200 bg-slate-50 text-[11px]"
                  />
                  <input
                    type="text"
                    value={item.authorizedBy || ''}
                    onChange={(e) => updateItem(item.id, { authorizedBy: e.target.value })}
                    placeholder="Authorized by"
                    className="px-2.5 py-1 rounded border border-slate-200 bg-slate-50 text-[11px]"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* 4. Contextual Foundation AI Panel (2.13) */
export function FoundationAiPanel({
  foundation,
  activeSectionKey,
  busyAction,
  error,
  result,
  onRunAction,
  onApplyPatch,
  onAssignWorkflowPreset,
  onAppendDraftRequirements,
  onClear,
}: {
  foundation: FoundationRecord;
  activeSectionKey: FoundationSectionKey;
  busyAction: FoundationAiAction | null;
  error: string | null;
  result: FoundationAiResult | null;
  onRunAction: (action: FoundationAiAction, userPrompt: string) => void;
  onApplyPatch: (patch: FoundationAiPatch) => void;
  onAssignWorkflowPreset: (presetId: string) => void;
  onAppendDraftRequirements: (reqs: string[]) => void;
  onClear: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [userPrompt, setUserPrompt] = useState('');
  const [appliedKeys, setAppliedKeys] = useState<Record<string, boolean>>({});

  const protectedItems = (foundation.sections?.designLock?.lockItems || []).filter(
    (l) => l.status === 'LOCKED' || l.status === 'APPROVED'
  );

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-4 py-2.5 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-2 text-xs font-bold text-slate-900 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-slate-700" />
          <span>AI Design Assistant (11 Actions)</span>
          <span className="px-2 py-0.5 rounded bg-slate-200/80 text-[10px] font-medium text-slate-700">
            Respects {protectedItems.length} Locked Element{protectedItems.length === 1 ? '' : 's'}
          </span>
          {open ? (
            <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
          )}
        </button>
        {result && (
          <button
            type="button"
            onClick={onClear}
            className="text-[11px] font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            Clear Result
          </button>
        )}
      </div>

      {(open || result || error || busyAction) && (
        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {FOUNDATION_AI_ACTIONS.map((act) => {
              const isBusy = busyAction === act.id;
              return (
                <button
                  key={act.id}
                  type="button"
                  disabled={Boolean(busyAction)}
                  title={act.hint}
                  onClick={() => onRunAction(act.id, userPrompt)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-900 hover:text-white hover:border-slate-900 disabled:opacity-50 text-[11px] font-medium text-slate-800 transition-colors cursor-pointer"
                >
                  {isBusy && <RefreshCw className="w-3 h-3 animate-spin" />}
                  {act.label}
                </button>
              );
            })}
          </div>

          <input
            type="text"
            value={userPrompt}
            onChange={(e) => setUserPrompt(e.target.value)}
            placeholder={`Optional context or question for AI (active section: ${activeSectionKey})...`}
            className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-900"
          />

          {error && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {result && (
            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[10.5px] font-mono-tabular uppercase font-bold text-slate-500">
                    AI Analysis · {result.action.replace(/_/g, ' ')}
                  </div>
                  <div className="font-semibold text-slate-900 mt-0.5">{result.summary}</div>
                </div>
              </div>

              {result.lockConflicts.length > 0 && (
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-950 space-y-1">
                  <div className="font-bold flex items-center gap-1.5 text-[11px]">
                    <Lock className="w-3.5 h-3.5" />
                    Design Lock Contract Protection Alert
                  </div>
                  <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                    {result.lockConflicts.map((c, idx) => (
                      <li key={idx}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.rationale && (
                <p className="text-slate-700 leading-relaxed">{result.rationale}</p>
              )}

              {result.findings.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[11px] font-bold text-slate-700">Findings &amp; Observations</div>
                  <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-700">
                    {result.findings.map((f, idx) => (
                      <li key={idx}>{f}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.warnings.length > 0 && (
                <div className="space-y-1 text-rose-800">
                  <div className="text-[11px] font-bold">Readiness Warnings</div>
                  <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                    {result.warnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.suggestedWorkflowIds.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-slate-700">
                    Suggested Workflows (assign to Section {activeSectionKey})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {result.suggestedWorkflowIds.map((wfId) => {
                      const preset = FOUNDATION_WORKFLOW_LIBRARY.find((p) => p.id === wfId);
                      return (
                        <button
                          key={wfId}
                          type="button"
                          onClick={() => onAssignWorkflowPreset(wfId)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-slate-300 hover:border-slate-900 text-[11px] font-medium text-slate-800 cursor-pointer"
                        >
                          <GitBranch className="w-3 h-3" />
                          Assign {preset ? preset.name : wfId}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {result.suggestedPatches.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-slate-700">
                    Suggested Field Updates
                  </div>
                  <div className="space-y-1.5">
                    {result.suggestedPatches.map((patch, idx) => {
                      const patchKey = `${patch.sectionKey}.${patch.field}.${idx}`;
                      const isLockedBlocked =
                        patch.requiresLockOverride ||
                        (patch.sectionKey === 'designLock' &&
                          patch.field === 'lockedSummary' &&
                          protectedItems.length > 0);
                      const isApplied = appliedKeys[patchKey];
                      return (
                        <div
                          key={patchKey}
                          className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono-tabular text-[10.5px] font-bold text-slate-700">
                              {patch.sectionKey}.{patch.field}
                            </span>
                            {isLockedBlocked ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-semibold">
                                <Lock className="w-2.5 h-2.5" />
                                Protected by Lock
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={isApplied}
                                onClick={() => {
                                  onApplyPatch(patch);
                                  setAppliedKeys((prev) => ({
                                    ...prev,
                                    [patchKey]: true,
                                  }));
                                }}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 text-white text-[10.5px] font-semibold hover:bg-slate-800 disabled:bg-emerald-700 cursor-pointer"
                              >
                                {isApplied ? (
                                  <>
                                    <Check className="w-3 h-3" />
                                    Applied
                                  </>
                                ) : (
                                  'Apply Update'
                                )}
                              </button>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500">{patch.reason}</div>
                          <div className="text-[11px] text-slate-800 bg-slate-50 p-1.5 rounded border border-slate-100 whitespace-pre-wrap">
                            {patch.value}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {result.suggestedDraftRequirements.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-700">
                      AI-Drafted Requirements (Review Before Locking)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onAppendDraftRequirements(result.suggestedDraftRequirements)
                      }
                      className="px-2 py-0.5 rounded bg-white border border-slate-300 hover:border-slate-900 text-[10.5px] font-semibold cursor-pointer"
                    >
                      Save to Decision Notes
                    </button>
                  </div>
                  <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-700">
                    {result.suggestedDraftRequirements.map((req, idx) => (
                      <li key={idx}>{req}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.nextStep && (
                <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-950 flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-[11px] block">Recommended Next Step</strong>
                    <span className="text-[11px]">{result.nextStep}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
