import React, { useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  Loader2,
  Plus,
  Send,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  DesignDecisionRecord,
  DesignProject,
  FoundationRecord,
  KnowledgeBlock,
  KnowledgePage,
  KnowledgeSourceItem,
  ProjectComponentItem,
  ProjectMaterialItem,
  SpecificationDocument,
} from '../../types/spec';
import { buildAiContextPackage } from '../../services/aiContextEngine';
import { getAiProviderConfig } from '../../services/aiProviderConfig';
import {
  FoundationAiPatch,
  KnowledgeAssistResult,
  runKnowledgeAiAssist,
} from '../../services/specAiService';

interface KnowledgeAiPanelProps {
  page: KnowledgePage;
  project?: DesignProject;
  sources: KnowledgeSourceItem[];
  foundations: FoundationRecord[];
  specifications: SpecificationDocument[];
  decisions: DesignDecisionRecord[];
  components: ProjectComponentItem[];
  materials: ProjectMaterialItem[];
  onInsertBlock: (columnId: string, block: KnowledgeBlock) => void;
  onApplyFoundationPatch: (foundationId: string, patch: FoundationAiPatch) => void;
}

export const KnowledgeAiPanel: React.FC<KnowledgeAiPanelProps> = ({
  page,
  project,
  sources,
  foundations,
  specifications,
  decisions,
  components,
  materials,
  onInsertBlock,
  onApplyFoundationPatch,
}) => {
  const [mode, setMode] = useState<'qa' | 'analyze_gaps' | 'generate_blocks' | 'propose_updates'>(
    'analyze_gaps'
  );
  const [prompt, setPrompt] = useState(
    'Analyze this knowledge page against linked research and Design Locks. Identify missing verification criteria and propose structured technical blocks.'
  );
  const [targetColumnId, setTargetColumnId] = useState(page.columns[0]?.id || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<KnowledgeAssistResult | null>(null);
  const [appliedPatches, setAppliedPatches] = useState<Record<number, boolean>>({});

  const cfg = getAiProviderConfig();
  const linkedFoundation =
    foundations.find((f) => page.linkedRecords.foundationIds.includes(f.id)) ||
    foundations.find((f) => f.projectId === page.projectId);
  const linkedSpec =
    specifications.find((s) => page.linkedRecords.specificationIds.includes(s.id)) ||
    specifications.find((s) => s.linkedProjectId === page.projectId);

  const projectSources = sources.filter(
    (s) => !page.projectId || s.projectId === page.projectId
  );

  const contextPackage = project
    ? buildAiContextPackage({
        project,
        foundation: linkedFoundation,
        specification: linkedSpec,
        decisions,
        assets: [],
      })
    : null;

  const handleRun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    setLoading(true);
    setError(null);
    setAppliedPatches({});
    try {
      const res = await runKnowledgeAiAssist({
        prompt,
        mode,
        page,
        sources: projectSources,
        project,
        foundation: linkedFoundation,
        spec: linkedSpec,
        decisions: decisions.filter((d) => !page.projectId || d.projectId === page.projectId),
        components: components.filter((c) => !page.projectId || c.projectId === page.projectId),
        materials: materials.filter((m) => !page.projectId || m.projectId === page.projectId),
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Knowledge AI Assistant failed.');
    } finally {
      setLoading(false);
    }
  };

  const resolvedTargetCol =
    page.columns.find((c) => c.id === targetColumnId)?.id || page.columns[0]?.id || '';

  return (
    <div className="h-full overflow-y-auto bg-slate-50 p-5">
      <div className="max-w-4xl mx-auto space-y-4">
        {/* Header reusing Phase 4 Contextual AI metadata */}
        <div className="bg-white border border-slate-200 rounded-md p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Bot className="w-4 h-4 text-slate-700" />
              <span>Contextual Design Knowledge Assistant</span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Grounded in active page ({page.pageCode}), {projectSources.length} Knowledge Base
              sources, and Phase 4 Design Lock validation.
            </p>
          </div>
          <div className="text-[11px] font-mono-tabular text-slate-600 text-right">
            <div>Provider: {cfg.provider.toUpperCase()}</div>
            {contextPackage && <div>Est. Context: ~{contextPackage.estimatedTokenCount} tok</div>}
          </div>
        </div>

        {/* Prompt Maker Controls */}
        <form
          onSubmit={handleRun}
          className="bg-white border border-slate-200 rounded-md p-4 space-y-3 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'analyze_gaps', label: 'Identify Missing Info' },
                  { id: 'generate_blocks', label: 'Generate Technical Blocks' },
                  { id: 'propose_updates', label: 'Propose Foundation Updates' },
                  { id: 'qa', label: 'Research & Q&A' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`px-2.5 py-1.5 rounded border font-medium whitespace-nowrap ${
                    mode === m.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-slate-500">Target column</span>
              <select
                value={resolvedTargetCol}
                onChange={(e) => setTargetColumnId(e.target.value)}
                className="border border-slate-200 rounded px-2 py-1 bg-slate-50"
              >
                {page.columns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={3}
            placeholder="Ask a design question, request gap analysis, or describe technical blocks to generate..."
            className="w-full border border-slate-200 rounded p-2.5 bg-slate-50 text-slate-900 focus:outline-none focus:border-blue-500"
          />

          <div className="flex items-center justify-between">
            <span className="text-[11px] text-slate-500">
              AI-introduced measurements are marked as Proposed and respect LOCKED/APPROVED items.
            </span>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-slate-900 text-white font-medium hover:bg-slate-800 disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              <span>Run Contextual Analysis</span>
            </button>
          </div>
        </form>

        {error && (
          <div className="p-3 rounded border border-red-200 bg-red-50 text-xs text-red-700">
            {error}
          </div>
        )}

        {result && (
          <div className="space-y-4">
            {/* Main Answer */}
            <div className="bg-white border border-slate-200 rounded-md p-4 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                <Sparkles className="w-3.5 h-3.5" /> Analysis & Response
              </div>
              <p className="text-xs leading-relaxed text-slate-700 whitespace-pre-wrap">
                {result.answer}
              </p>
            </div>

            {/* Design Lock Conflicts */}
            {result.lockConflicts.length > 0 && (
              <div className="p-3 rounded-md border border-amber-300 bg-amber-50 text-xs text-amber-900 space-y-1">
                <div className="font-semibold flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4" /> Design Lock Boundary Warnings
                </div>
                {result.lockConflicts.map((c, idx) => (
                  <div key={idx}>• {c}</div>
                ))}
              </div>
            )}

            {/* Missing Info Gaps */}
            {result.missingInfoGaps.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-md p-4 space-y-2 text-xs">
                <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> Identified Documentation Gaps
                </div>
                <ul className="list-disc pl-4 space-y-1 text-slate-700">
                  {result.missingInfoGaps.map((g, idx) => (
                    <li key={idx}>{g}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Generated Blocks */}
            {result.generatedBlocks.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-md p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900">
                    Proposed Technical Blocks ({result.generatedBlocks.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      result.generatedBlocks.forEach((b) => onInsertBlock(resolvedTargetCol, b))
                    }
                    className="text-blue-600 hover:underline font-medium"
                  >
                    Insert All into Column
                  </button>
                </div>
                <div className="space-y-2">
                  {result.generatedBlocks.map((blk) => (
                    <div
                      key={blk.id}
                      className="flex items-start justify-between gap-3 p-2.5 rounded border border-slate-200 bg-slate-50"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900">{blk.title || blk.type}</div>
                        <div className="text-[11px] text-slate-600 mt-0.5">
                          {blk.statement || blk.text || blk.expression || `${blk.type} block`}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onInsertBlock(resolvedTargetCol, blk)}
                        className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-900 text-white text-[11px] font-medium"
                      >
                        <Plus className="w-3 h-3" /> Insert
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Proposed Foundation Updates */}
            {result.suggestedFoundationPatches.length > 0 && linkedFoundation && (
              <div className="bg-white border border-slate-200 rounded-md p-4 space-y-2 text-xs">
                <div className="font-semibold text-slate-900">
                  Proposed Foundation Record Updates ({linkedFoundation.title})
                </div>
                {result.suggestedFoundationPatches.map((patch, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded border border-slate-200 bg-slate-50 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-tabular font-semibold text-slate-800">
                        {patch.sectionKey}.{patch.field}
                      </span>
                      {patch.requiresLockOverride && (
                        <span className="text-amber-700 font-semibold">
                          Blocked by Design Lock
                        </span>
                      )}
                    </div>
                    <p className="text-slate-700">{patch.value}</p>
                    <p className="text-[11px] text-slate-500">{patch.reason}</p>
                    <button
                      type="button"
                      disabled={Boolean(appliedPatches[idx]) || patch.requiresLockOverride}
                      onClick={() => {
                        onApplyFoundationPatch(linkedFoundation.id, patch);
                        setAppliedPatches((prev) => ({ ...prev, [idx]: true }));
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-900 text-white text-[11px] font-medium disabled:opacity-40"
                    >
                      {appliedPatches[idx] ? (
                        <>
                          <Check className="w-3 h-3" /> Applied
                        </>
                      ) : (
                        'Approve & Apply Update'
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
