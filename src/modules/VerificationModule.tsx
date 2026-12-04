import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ClipboardCheck, Sparkles } from 'lucide-react';
import { useStudio } from '../store/StudioContext';
import {
  collectAllBodyBlocks,
  evaluateSpecificationQuality,
} from '../services/specStandardsEngine';
import { QualityReportPanel } from '../components/QualityReportPanel';
import { runAiSpecificationReview } from '../services/specAiService';
import { generateId } from '../data/defaultSpecData';

export function VerificationModule() {
  const {
    specifications,
    activeSpecification,
    setActiveSpecId,
    reviews,
    saveReview,
    setActiveModule,
  } = useStudio();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedSpec = activeSpecification || specifications[0];

  const qualityReport = useMemo(
    () => (selectedSpec ? evaluateSpecificationQuality(selectedSpec) : null),
    [selectedSpec]
  );

  const specBlocks = useMemo(
    () => (selectedSpec ? collectAllBodyBlocks(selectedSpec) : []),
    [selectedSpec]
  );

  const requirementBlocks = useMemo(
    () => specBlocks.filter((b) => b.type === 'requirement'),
    [specBlocks]
  );

  const proposedBlocks = useMemo(
    () => specBlocks.filter((b) => b.proposed),
    [specBlocks]
  );

  const latestReview = useMemo(
    () => reviews.find((r) => r.specId === selectedSpec?.id) || reviews[0],
    [reviews, selectedSpec]
  );

  const handleRunReview = async () => {
    if (!selectedSpec || !qualityReport) return;
    setBusy(true);
    setError(null);
    try {
      const res = await runAiSpecificationReview({
        specification: selectedSpec,
        qualityReport,
      });
      const now = new Date().toISOString();
      saveReview({
        id: generateId('rev'),
        specId: selectedSpec.id,
        specName: selectedSpec.name,
        projectId: selectedSpec.linkedProjectId,
        completenessScore: qualityReport.totalScore,
        summary: res.summary,
        disclaimer: qualityReport.disclaimer,
        findings: res.findings,
        aiSummary: res.summary,
        createdAt: now,
        updatedAt: now,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Specification review failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="font-ui text-xl font-bold text-slate-900 tracking-tight">
            Specification Review &amp; Verification
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Audit documentation completeness, verify requirement traceability, and confirm AI-proposed technical parameters.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {specifications.length > 0 && (
            <select
              value={selectedSpec?.id || ''}
              onChange={(e) => setActiveSpecId(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium"
            >
              {specifications.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.identity.documentId} — {s.name}
                </option>
              ))}
            </select>
          )}
          {selectedSpec && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleRunReview()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {busy ? 'Auditing...' : 'Run AI Specification Review'}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
          {error}
        </div>
      )}

      {!selectedSpec || !qualityReport ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <ClipboardCheck className="w-8 h-8 text-slate-400 mx-auto" />
          <h2 className="text-sm font-semibold text-slate-900">No Specification Selected</h2>
          <p className="text-xs text-slate-500">
            Create a specification first to inspect its completeness score, verification matrix, and AI review findings.
          </p>
          <button
            type="button"
            onClick={() => setActiveModule('specifications')}
            className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
          >
            Go to Specifications
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-6">
            <QualityReportPanel
              report={qualityReport}
              onRunAiReview={() => void handleRunReview()}
              aiLoading={busy}
            />
          </div>

          <div className="lg:col-span-5 space-y-6">
            {/* Unconfirmed Proposed Values Gate */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  Unconfirmed AI-Proposed Values ({proposedBlocks.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveModule('specifications')}
                  className="text-xs font-medium text-slate-700 underline cursor-pointer"
                >
                  Edit in Builder
                </button>
              </div>
              {proposedBlocks.length === 0 ? (
                <div className="flex items-center gap-2 text-xs text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>All measurements, materials, and requirements are user-confirmed.</span>
                </div>
              ) : (
                <div className="space-y-2">
                  {proposedBlocks.map((b) => (
                    <div
                      key={b.id}
                      className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950"
                    >
                      <div className="font-semibold uppercase text-[10.5px] font-mono-tabular">
                        {b.type} · Pending Confirmation
                      </div>
                      <div className="text-slate-700 mt-0.5">
                        {b.proposedReason || 'Confirm or modify in Specifications editor.'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Requirement Verification Traceability */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Requirement Verification Summary ({requirementBlocks.length})
              </h2>
              {requirementBlocks.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No structured Requirement blocks authored in Section 3.0 yet.
                </p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {requirementBlocks.map((req) => (
                    <div
                      key={req.id}
                      className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs"
                    >
                      <div className="flex items-center justify-between font-semibold text-slate-900">
                        <span className="font-mono-tabular">{req.reqId}</span>
                        <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10.5px]">
                          {req.verificationMethod}
                        </span>
                      </div>
                      <div className="text-slate-700 mt-1">{req.title}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Latest AI Review Findings */}
            {latestReview && (
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <h2 className="text-sm font-semibold text-slate-900">
                  AI Review Findings ({latestReview.findings.length})
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">{latestReview.summary}</p>
                <div className="space-y-2">
                  {latestReview.findings.map((f) => (
                    <div
                      key={f.id}
                      className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-1 text-xs"
                    >
                      <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>{f.title}</span>
                        <span className="ml-auto text-[10px] uppercase font-mono-tabular text-slate-500">
                          {f.severity}
                        </span>
                      </div>
                      <p className="text-slate-600">{f.description}</p>
                      <p className="text-slate-800 font-medium">{f.recommendation}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
