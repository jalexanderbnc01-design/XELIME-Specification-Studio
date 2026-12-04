import React from 'react';
import { Download, FileCheck2, Printer } from 'lucide-react';
import { DesignProject, KnowledgePage, KnowledgeSourceItem } from '../../types/spec';
import { KnowledgeBlockRenderer } from './KnowledgeBlockRenderer';

interface KnowledgeDocumentViewerProps {
  page: KnowledgePage;
  project?: DesignProject;
  sources: KnowledgeSourceItem[];
  onConvertToSpec: () => void;
}

function buildMarkdownFromPage(page: KnowledgePage, project?: DesignProject): string {
  const lines: string[] = [
    `# ${page.title}`,
    `Code: ${page.pageCode} | Status: ${page.status}${project ? ` | Project: ${project.projectName}` : ''}`,
    page.subtitle ? `> ${page.subtitle}` : '',
    '',
  ];

  page.columns.forEach((col) => {
    lines.push(`## ${col.title}`);
    lines.push('');
    col.blocks.forEach((b) => {
      if (b.title) lines.push(`### ${b.title}`);
      if (b.text) lines.push(b.text);
      if (b.statement) lines.push(`- **[${b.reqId || 'REQ'}]** (${b.priority || 'Mandatory'} / ${b.verificationMethod || 'Test'}): ${b.statement}`);
      if (b.expression) lines.push(`\`${b.expression}\` -> **${b.computedResult || ''} ${b.resultUnit || ''}**`);
      if (b.headers && b.rows) {
        lines.push(`| ${b.headers.join(' | ')} |`);
        lines.push(`| ${b.headers.map(() => '---').join(' | ')} |`);
        b.rows.forEach((r) => lines.push(`| ${r.join(' | ')} |`));
      }
      if (b.lockElement) lines.push(`- **DESIGN LOCK (${b.lockStatus})**: ${b.lockElement} — ${b.lockRationale || ''}`);
      lines.push('');
    });
  });

  return lines.filter((l) => l !== undefined).join('\n');
}

export const KnowledgeDocumentViewer: React.FC<KnowledgeDocumentViewerProps> = ({
  page,
  project,
  sources,
  onConvertToSpec,
}) => {
  const linkedSources = sources.filter((s) => page.sourceIds.includes(s.id));

  const handleDownloadMarkdown = () => {
    const md = buildMarkdownFromPage(page, project);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${page.pageCode.toLowerCase()}-${page.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full overflow-y-auto bg-slate-100 p-6">
      <div className="max-w-4xl mx-auto space-y-4">
        {/* Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-md px-4 py-2.5">
          <div className="text-xs text-slate-600">
            Formal Technical Document Preview ·{' '}
            <span className="font-mono-tabular font-semibold text-slate-900">{page.pageCode}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700"
            >
              <Download className="w-3.5 h-3.5" /> Export Markdown
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700"
            >
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
            <button
              type="button"
              onClick={onConvertToSpec}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-900 text-white hover:bg-slate-800 text-xs font-medium"
            >
              <FileCheck2 className="w-3.5 h-3.5" /> Convert to Specification
            </button>
          </div>
        </div>

        {/* Printable Document Sheet */}
        <article className="bg-white border border-slate-200 shadow-xs rounded-md p-8 space-y-6">
          <header className="border-b border-slate-200 pb-4 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono-tabular text-slate-500">
              <span>
                {page.pageCode} {project ? `· ${project.projectId} ${project.projectName}` : ''}
              </span>
              <span>
                STATUS: {page.status.toUpperCase()} · UPDATED {page.updatedAt.slice(0, 10)}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{page.title}</h1>
            {page.subtitle && <p className="text-sm text-slate-600">{page.subtitle}</p>}
          </header>

          <div className="space-y-6">
            {page.columns.map((col, idx) => (
              <section key={col.id} className="space-y-3">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 border-b border-slate-100 pb-1">
                  {idx + 1}.0 {col.title}
                </h2>
                <div className="space-y-3">
                  {col.blocks.map((blk, bIdx) => (
                    <KnowledgeBlockRenderer
                      key={blk.id}
                      block={blk}
                      columnId={col.id}
                      columns={page.columns}
                      index={bIdx}
                      totalInColumn={col.blocks.length}
                      readOnly
                      onChange={() => {}}
                      onMoveVertical={() => {}}
                      onMoveToColumn={() => {}}
                      onDuplicate={() => {}}
                      onDelete={() => {}}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>

          {linkedSources.length > 0 && (
            <footer className="border-t border-slate-200 pt-4 space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Attached Supporting References ({linkedSources.length})
              </h3>
              <ul className="space-y-1 text-xs text-slate-700">
                {linkedSources.map((s) => (
                  <li key={s.id} className="font-mono-tabular">
                    [{s.sourceCode}] {s.name} ({s.format.toUpperCase()})
                  </li>
                ))}
              </ul>
            </footer>
          )}
        </article>
      </div>
    </div>
  );
};
