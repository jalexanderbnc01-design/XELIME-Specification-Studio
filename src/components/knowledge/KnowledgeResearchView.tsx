import React, { useRef, useState } from 'react';
import {
  FileText,
  FolderOpen,
  Link2,
  Loader2,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { KnowledgeBlock, KnowledgePage, KnowledgeSourceItem } from '../../types/spec';
import { createDefaultKnowledgeBlock } from '../../services/foundryKnowledgeService';

interface KnowledgeResearchViewProps {
  projectId: string;
  page: KnowledgePage;
  sources: KnowledgeSourceItem[];
  onAddSource: (options: {
    projectId: string;
    name: string;
    folderName?: string;
    sourceType?: KnowledgeSourceItem['sourceType'];
    rawText: string;
    mimeType?: string;
    url?: string;
    fileSize?: number;
    tags?: string[];
  }) => KnowledgeSourceItem;
  onDeleteSource: (id: string) => void;
  onToggleAttachToPage: (sourceId: string) => void;
  onInsertCitationBlock: (block: KnowledgeBlock) => void;
}

const DEFAULT_FOLDERS = [
  'All Sources',
  'Standards & Regulations',
  'Material Datasheets',
  'User Research',
  'General Research',
];

export const KnowledgeResearchView: React.FC<KnowledgeResearchViewProps> = ({
  projectId,
  page,
  sources,
  onAddSource,
  onDeleteSource,
  onToggleAttachToPage,
  onInsertCitationBlock,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [activeFolder, setActiveFolder] = useState('All Sources');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSourceId, setSelectedSourceId] = useState<string>('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Quick Clip / Note form
  const [clipTitle, setClipTitle] = useState('');
  const [clipFolder, setClipFolder] = useState('General Research');
  const [clipUrl, setClipUrl] = useState('');
  const [clipText, setClipText] = useState('');

  const projectSources = sources.filter((s) => !projectId || s.projectId === projectId);
  const folders = Array.from(
    new Set([...DEFAULT_FOLDERS, ...projectSources.map((s) => s.folderName)])
  );

  const visibleSources = projectSources.filter((s) => {
    const matchesFolder = activeFolder === 'All Sources' || s.folderName === activeFolder;
    const matchesQuery =
      !searchQuery.trim() ||
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.sourceCode.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFolder && matchesQuery;
  });

  const selectedSource =
    visibleSources.find((s) => s.id === selectedSourceId) || visibleSources[0] || null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const lower = file.name.toLowerCase();
      let rawText = '';
      if (lower.endsWith('.pdf') || lower.endsWith('.docx')) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('rawOnly', 'true');
        const res = await fetch('/api/spec/import-document', {
          method: 'POST',
          body: formData,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not extract document text.');
        rawText =
          data.rawText ||
          [
            data.abstract,
            ...(data.scopeParagraphs || []),
            ...(data.requirementParagraphs || []),
            ...(data.notesParagraphs || []),
          ]
            .filter(Boolean)
            .join('\n\n');
      } else {
        rawText = await file.text();
      }

      if (!rawText.trim()) {
        throw new Error('Uploaded file contained no readable text.');
      }

      const created = onAddSource({
        projectId: projectId || page.projectId,
        name: file.name,
        folderName: activeFolder === 'All Sources' ? 'General Research' : activeFolder,
        sourceType: 'file',
        rawText,
        mimeType: file.type,
        fileSize: file.size,
      });
      setSelectedSourceId(created.id);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Source upload failed.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddResearchClip = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clipTitle.trim() || !clipText.trim()) return;
    const created = onAddSource({
      projectId: projectId || page.projectId,
      name: clipTitle.trim(),
      folderName: clipFolder,
      sourceType: clipUrl.trim() ? 'url' : 'research_clip',
      rawText: clipText.trim(),
      url: clipUrl.trim(),
    });
    setSelectedSourceId(created.id);
    setClipTitle('');
    setClipUrl('');
    setClipText('');
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 overflow-hidden">
      {/* Header & Folder Cards (Adapted from FOUNDRY Knowledge Base) */}
      <div className="bg-white border-b border-slate-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Knowledge Base & Research Hub
            </h3>
            <p className="text-xs text-slate-500">
              Upload engineering standards, datasheets, and research clips. Chunks are indexed for RAG grounding.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,.csv,.html,.pdf,.docx"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
            >
              {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
              <span>Upload Source (PDF/DOCX/TXT/CSV/MD)</span>
            </button>
          </div>
        </div>

        {uploadError && (
          <div className="p-2 rounded border border-red-200 bg-red-50 text-xs text-red-700">
            {uploadError}
          </div>
        )}

        {/* Folder Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {folders.slice(0, 5).map((folder) => {
            const count =
              folder === 'All Sources'
                ? projectSources.length
                : projectSources.filter((s) => s.folderName === folder).length;
            const active = activeFolder === folder;
            return (
              <button
                key={folder}
                type="button"
                onClick={() => setActiveFolder(folder)}
                className={`p-2.5 rounded border text-left transition-colors ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-slate-50 hover:bg-white text-slate-800'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <FolderOpen className="w-3.5 h-3.5 opacity-75" />
                  <span className="font-mono-tabular text-[11px] opacity-80">{count}</span>
                </div>
                <div className="text-xs font-medium truncate">{folder}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split: Source List + Chunk Inspector & Quick Research Clip */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] overflow-hidden">
        {/* Left: Searchable Source Table */}
        <div className="flex flex-col border-r border-slate-200 bg-white overflow-hidden">
          <div className="p-3 border-b border-slate-200">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Knowledge Base sources..."
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded bg-slate-50 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {visibleSources.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No sources match this filter. Upload a document or add a research clip on the right.
              </div>
            ) : (
              visibleSources.map((src) => {
                const attached = page.sourceIds.includes(src.id);
                const isSelected = selectedSource?.id === src.id;
                return (
                  <div
                    key={src.id}
                    onClick={() => setSelectedSourceId(src.id)}
                    className={`p-3 cursor-pointer flex items-start justify-between gap-3 ${
                      isSelected ? 'bg-slate-50' : 'hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="text-xs font-semibold text-slate-900 truncate">
                          {src.name}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono-tabular text-slate-500">
                        {src.sourceCode} · {src.folderName} · {src.format.toUpperCase()} ·{' '}
                        {src.chunks.length} chunks
                      </div>
                      <p className="text-xs text-slate-600 line-clamp-2">{src.summary}</p>
                    </div>

                    <div
                      className="flex flex-col items-end gap-1.5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleAttachToPage(src.id)}
                        className={`px-2 py-1 rounded text-[11px] font-medium border whitespace-nowrap ${
                          attached
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {attached ? 'Linked to Page' : 'Link to Page'}
                      </button>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            onInsertCitationBlock(
                              createDefaultKnowledgeBlock('research_reference', {
                                title: src.name,
                                citation: `${src.sourceCode} — ${src.name}`,
                                excerpt: src.summary,
                                relevance: `From Knowledge Base (${src.folderName})`,
                                sourceRefId: src.id,
                                sourceUrl: src.url || '',
                              })
                            )
                          }
                          className="text-[11px] text-blue-600 hover:underline font-medium whitespace-nowrap"
                        >
                          + Cite in Page
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSource(src.id)}
                          className="p-1 text-slate-400 hover:text-red-600"
                          title="Delete source"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Add Research Clip + Inspect Extracted Chunks */}
        <div className="flex flex-col overflow-y-auto p-4 space-y-4">
          <form
            onSubmit={handleAddResearchClip}
            className="rounded-md border border-slate-200 bg-white p-3 space-y-2.5 text-xs"
          >
            <div className="font-semibold text-slate-900 flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5" /> Add Research Clip or Standard Excerpt
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={clipTitle}
                onChange={(e) => setClipTitle(e.target.value)}
                placeholder="Source title (e.g. ASTM B209 Al 6061)"
                className="border border-slate-200 rounded px-2 py-1.5"
              />
              <select
                value={clipFolder}
                onChange={(e) => setClipFolder(e.target.value)}
                className="border border-slate-200 rounded px-2 py-1.5 bg-slate-50"
              >
                {DEFAULT_FOLDERS.filter((f) => f !== 'All Sources').map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
            <div className="relative">
              <Link2 className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input
                value={clipUrl}
                onChange={(e) => setClipUrl(e.target.value)}
                placeholder="Optional reference URL (https://...)"
                className="w-full pl-8 pr-2 py-1.5 border border-slate-200 rounded"
              />
            </div>
            <textarea
              value={clipText}
              onChange={(e) => setClipText(e.target.value)}
              rows={3}
              placeholder="Paste technical excerpt, material properties, test limits, or field notes..."
              className="w-full border border-slate-200 rounded p-2 bg-slate-50"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded bg-slate-900 text-white font-medium hover:bg-slate-800"
            >
              Save & Index Chunks
            </button>
          </form>

          {selectedSource && (
            <div className="rounded-md border border-slate-200 bg-white p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-900">
                  Indexed RAG Chunks ({selectedSource.chunks.length})
                </span>
                <span className="font-mono-tabular text-[11px] text-slate-500">
                  {selectedSource.sourceCode}
                </span>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {selectedSource.chunks.map((ch) => (
                  <div
                    key={ch.chunkIndex}
                    className="p-2 rounded border border-slate-200 bg-slate-50 space-y-1"
                  >
                    <div className="flex justify-between text-[10px] font-mono-tabular text-slate-500">
                      <span>
                        Chunk #{ch.chunkIndex + 1} · {ch.metadata.sectionHeading || 'Excerpt'}
                      </span>
                      <span>~{ch.tokenCount} tok</span>
                    </div>
                    <p className="text-[11px] text-slate-700 leading-relaxed whitespace-pre-wrap">
                      {ch.content}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
