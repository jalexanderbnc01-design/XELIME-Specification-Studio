import React, { useRef, useState } from 'react';
import {
  Copy,
  Download,
  FileText,
  FolderUp,
  History,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useStudio } from '../store/StudioContext';
import {
  exportDesignBriefToDocx,
  exportDesignBriefToPdf,
  exportFoundationToDocx,
  exportFoundationToMarkdown,
  exportFoundationToPdf,
  exportSpecificationToDocx,
  exportSpecificationToJson,
  exportSpecificationToPdf,
} from '../services/specExport';
import { createSpecificationDocument, generateId } from '../data/defaultSpecData';
import { SpecificationDocument } from '../types/spec';

export function DocumentsModule() {
  const {
    specifications,
    designBriefs,
    foundations,
    snapshots,
    driveConnected,
    driveExportSettings,
    updateDriveExportSettings,
    connectGoogleDrive,
    createSpecification,
    importSpecification,
    duplicateSpecification,
    deleteSpecification,
    duplicateDesignBrief,
    deleteDesignBrief,
    duplicateFoundation,
    deleteFoundation,
    setActiveFoundationId,
    restoreSnapshot,
    deleteSnapshot,
    exportSpecToDrive,
    exportBriefToDrive,
    setActiveSpecId,
    setActiveBriefId,
    setActiveModule,
  } = useStudio();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importBusy, setImportBusy] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportBusy(true);
    setImportMessage(null);
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('aiEnabled', 'true');
      const res = await fetch('/api/spec/import-document', {
        method: 'POST',
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Import failed.');

      if (data.kind === 'json' && data.specification) {
        importSpecification(data.specification as SpecificationDocument);
        setImportMessage(`Imported specification JSON "${file.name}".`);
        setActiveModule('specifications');
      } else {
        const parsed = data.parsed || data;
        const doc = createSpecificationDocument({
          name: parsed.title || file.name.replace(/\.(pdf|docx|txt|md)$/i, ''),
          starterContent: false,
        });
        doc.part1.abstract = parsed.abstract || '';
        const mapLines = (arr?: string[]) =>
          (Array.isArray(arr) ? arr : [])
            .filter((t) => typeof t === 'string' && t.trim())
            .map((t) => ({
              id: generateId('blk'),
              type: 'paragraph' as const,
              text: t,
              proposed: true,
              proposedReason: 'Imported from external document — verify details.',
            }));

        doc.part3.sections = doc.part3.sections.map((sec) => {
          const blocks =
            sec.key === 'scope'
              ? mapLines(parsed.scope || parsed.scopeParagraphs)
              : sec.key === 'applicable_documents'
                ? mapLines(parsed.applicableDocuments)
                : sec.key === 'requirements'
                  ? mapLines(parsed.requirements || parsed.requirementParagraphs)
                  : sec.key === 'verification'
                    ? mapLines(parsed.verification)
                    : sec.key === 'packaging'
                      ? mapLines(parsed.packaging)
                      : mapLines(parsed.notes || parsed.notesParagraphs);
          return {
            ...sec,
            subsections: [
              {
                id: generateId('sub'),
                title: 'Imported Content',
                blocks:
                  blocks.length > 0
                    ? blocks
                    : [{ id: generateId('blk'), type: 'paragraph', text: '' }],
                children: [],
              },
            ],
          };
        });
        importSpecification(doc);
        setImportMessage(`Imported "${file.name}" into Specifications Studio.`);
        setActiveModule('specifications');
      }
    } catch (err) {
      setImportMessage(err instanceof Error ? err.message : 'Document import failed.');
    } finally {
      setImportBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="font-ui text-xl font-bold text-slate-900 tracking-tight">
            Technical Documents
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage specifications, design briefs, revision snapshots, file imports, and Google Drive synchronization.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.pdf,.docx,.txt,.md"
            onChange={(e) => void handleImportFile(e)}
            className="hidden"
          />
          <button
            type="button"
            disabled={importBusy}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            {importBusy ? 'Importing...' : 'Import JSON / PDF / DOCX'}
          </button>
          <button
            type="button"
            onClick={() => {
              createSpecification({ starterTemplate: 'discipline' });
              setActiveModule('specifications');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New Specification
          </button>
        </div>
      </div>

      {importMessage && (
        <div className="p-3 rounded-lg bg-slate-100 border border-slate-200 text-xs text-slate-800">
          {importMessage}
        </div>
      )}

      {/* Google Drive Sync Settings */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-0.5">
          <div className="text-xs font-semibold text-slate-900">
            Google Drive Sync (Folder: XELIME Specification Studio)
          </div>
          <div className="text-[11px] text-slate-500">
            {driveConnected
              ? 'Connected for this session. Exported DOCX, PDF, and Google Docs are saved to your Drive.'
              : 'Connect your Google Drive account to export technical documents directly.'}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={driveExportSettings.defaultFormat}
            onChange={(e) =>
              updateDriveExportSettings({
                defaultFormat: e.target.value as 'google_doc' | 'docx' | 'pdf',
              })
            }
            className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
          >
            <option value="pdf">Drive Format: PDF</option>
            <option value="docx">Drive Format: DOCX</option>
            <option value="google_doc">Drive Format: Google Doc</option>
          </select>
          <button
            type="button"
            onClick={() => void connectGoogleDrive()}
            className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
          >
            {driveConnected ? 'Reconnect Drive' : 'Connect Google Drive'}
          </button>
        </div>
      </div>

      {/* Specifications Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">
          Technical Specifications ({specifications.length})
        </h2>
        {specifications.length === 0 ? (
          <p className="text-xs text-slate-500">No specifications created yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {specifications.map((spec) => (
              <div
                key={spec.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSpecId(spec.id);
                      setActiveModule('specifications');
                    }}
                    className="text-sm font-semibold text-slate-900 hover:underline text-left cursor-pointer"
                  >
                    {spec.name}
                  </button>
                  <div className="text-[11px] text-slate-500 font-mono-tabular">
                    {spec.identity.documentId} · Rev {spec.identity.documentRevision} · {spec.identity.status} · Updated {spec.updatedAt.slice(0, 10)}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void exportSpecificationToDocx(spec)}
                    className="px-2.5 py-1 rounded border border-slate-300 text-xs font-medium hover:bg-slate-50 cursor-pointer"
                  >
                    DOCX
                  </button>
                  <button
                    type="button"
                    onClick={() => exportSpecificationToPdf(spec)}
                    className="px-2.5 py-1 rounded border border-slate-300 text-xs font-medium hover:bg-slate-50 cursor-pointer"
                  >
                    PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => exportSpecificationToJson(spec)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 text-xs font-medium hover:bg-slate-50 cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => void exportSpecToDrive(spec.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 text-xs font-medium hover:bg-slate-50 cursor-pointer"
                  >
                    <FolderUp className="w-3 h-3 text-emerald-700" />
                    Drive
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicateSpecification(spec.id)}
                    title="Duplicate"
                    className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteSpecification(spec.id)}
                    title="Delete"
                    className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Design Briefs Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">
          Design Briefs ({designBriefs.length})
        </h2>
        {designBriefs.length === 0 ? (
          <p className="text-xs text-slate-500">No design briefs created yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {designBriefs.map((brief) => (
              <div
                key={brief.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveBriefId(brief.id);
                      setActiveModule('specifications');
                    }}
                    className="text-sm font-semibold text-slate-900 hover:underline text-left cursor-pointer"
                  >
                    {brief.title}
                  </button>
                  <div className="text-[11px] text-slate-500 font-mono-tabular">
                    {brief.documentId} · Rev {brief.revision} · Updated {brief.updatedAt.slice(0, 10)}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void exportDesignBriefToDocx(brief)}
                    className="px-2.5 py-1 rounded border border-slate-300 text-xs font-medium hover:bg-slate-50 cursor-pointer"
                  >
                    DOCX
                  </button>
                  <button
                    type="button"
                    onClick={() => exportDesignBriefToPdf(brief)}
                    className="px-2.5 py-1 rounded border border-slate-300 text-xs font-medium hover:bg-slate-50 cursor-pointer"
                  >
                    PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => void exportBriefToDrive(brief.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 text-xs font-medium hover:bg-slate-50 cursor-pointer"
                  >
                    <FolderUp className="w-3 h-3 text-emerald-700" />
                    Drive
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicateDesignBrief(brief.id)}
                    className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteDesignBrief(brief.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Design Foundations Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">
          Design Foundation Documents ({foundations.length})
        </h2>
        {foundations.length === 0 ? (
          <p className="text-xs text-slate-500">No foundation documents created yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {foundations.map((fnd) => (
              <div
                key={fnd.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveFoundationId(fnd.id);
                      setActiveModule('foundation');
                    }}
                    className="text-sm font-semibold text-slate-900 hover:underline text-left cursor-pointer"
                  >
                    {fnd.sections?.identity.designName || fnd.title}
                  </button>
                  <div className="text-[11px] text-slate-500 font-mono-tabular">
                    {fnd.documentId || 'XEL-DFD'} · Rev {fnd.revision || 'A'} · {fnd.maturityLevel || 'D1'} · Updated {fnd.updatedAt.slice(0, 10)}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => exportFoundationToMarkdown(fnd)}
                    className="px-2.5 py-1 rounded border border-slate-300 text-xs font-medium hover:bg-slate-50 cursor-pointer"
                  >
                    MD
                  </button>
                  <button
                    type="button"
                    onClick={() => void exportFoundationToDocx(fnd)}
                    className="px-2.5 py-1 rounded border border-slate-300 text-xs font-medium hover:bg-slate-50 cursor-pointer"
                  >
                    DOCX
                  </button>
                  <button
                    type="button"
                    onClick={() => exportFoundationToPdf(fnd)}
                    className="px-2.5 py-1 rounded border border-slate-300 text-xs font-medium hover:bg-slate-50 cursor-pointer"
                  >
                    PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicateFoundation(fnd.id)}
                    title="Duplicate"
                    className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteFoundation(fnd.id)}
                    title="Delete"
                    className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Revision Snapshots */}
      {snapshots.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-slate-700" />
            <h2 className="text-sm font-semibold text-slate-900">
              Revision Snapshots ({snapshots.length})
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {snapshots.map((snap) => (
              <div key={snap.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-semibold text-slate-900">{snap.label}</span>
                  <span className="text-slate-500 ml-2 font-mono-tabular">
                    {snap.createdAt.slice(0, 16).replace('T', ' ')}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => restoreSnapshot(snap.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-50 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Restore
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteSnapshot(snap.id)}
                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
