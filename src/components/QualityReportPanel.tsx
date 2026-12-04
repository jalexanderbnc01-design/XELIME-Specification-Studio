import { AlertTriangle, CheckCircle2, Info, Sparkles } from 'lucide-react';
import { SpecificationQualityReport } from '../types/spec';
import { SPEC_DISCIPLINE_PROFILES } from '../data/specProfiles';

interface QualityReportPanelProps {
  report: SpecificationQualityReport;
  onRunAiReview?: () => void;
  aiLoading?: boolean;
}

export function QualityReportPanel({
  report,
  onRunAiReview,
  aiLoading = false,
}: QualityReportPanelProps) {
  const profileMeta = SPEC_DISCIPLINE_PROFILES[report.disciplineProfile];
  const scoreTone =
    report.totalScore >= 85
      ? 'text-emerald-700'
      : report.totalScore >= 65
        ? 'text-amber-700'
        : 'text-rose-700';

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-medium text-slate-500">
              Documentation Completeness Review · {profileMeta.label}
            </div>
            <div className="flex items-baseline gap-2">
              <span className={`text-3xl font-bold font-mono-tabular ${scoreTone}`}>
                {report.totalScore}
              </span>
              <span className="text-sm font-mono-tabular text-slate-400">/ {report.maxScore}</span>
            </div>
          </div>

          {onRunAiReview && (
            <button
              type="button"
              disabled={aiLoading}
              onClick={onRunAiReview}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer disabled:opacity-50 shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {aiLoading ? 'Reviewing...' : 'AI Specification Review'}
            </button>
          )}
        </div>

        <div className="rounded-md bg-slate-50 border border-slate-200 px-3 py-2.5 flex items-start gap-2 text-[11px] text-slate-600 leading-relaxed">
          <Info className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
          <span>{report.disclaimer}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
          {report.categories.map((cat) => {
            const pct = cat.maxScore > 0 ? Math.round((cat.score / cat.maxScore) * 100) : 0;
            return (
              <div key={cat.key} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-800">
                    {cat.label} ({cat.weightPercent}%)
                  </span>
                  <span className="font-mono-tabular font-semibold text-slate-900">
                    {cat.score}/{cat.maxScore}
                  </span>
                </div>
                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      pct >= 85 ? 'bg-emerald-600' : pct >= 65 ? 'bg-amber-500' : 'bg-rose-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        {report.categories.map((cat) => (
          <div key={`detail-${cat.key}`} className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div>
                <h4 className="text-xs font-semibold text-slate-900">{cat.label}</h4>
                <div className="text-[11px] text-slate-400">{cat.component}</div>
              </div>
              <span className="text-xs font-mono-tabular font-semibold text-slate-800">
                {cat.score} / {cat.maxScore}
              </span>
            </div>

            {cat.deductions.map((ded, idx) => (
              <div key={idx} className="flex items-start gap-2.5 text-xs bg-amber-50/60 border border-amber-200/80 rounded-md p-2.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <div className="font-medium text-slate-900">
                    {ded.reason}{' '}
                    <span className="font-mono-tabular text-amber-800">(-{ded.pointsDeducted} pts)</span>
                  </div>
                  <div className="text-slate-600">{ded.recommendation}</div>
                </div>
              </div>
            ))}

            {cat.checksPassed.map((pass, idx) => (
              <div key={idx} className="flex items-start gap-2 text-xs text-slate-600">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>{pass}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
