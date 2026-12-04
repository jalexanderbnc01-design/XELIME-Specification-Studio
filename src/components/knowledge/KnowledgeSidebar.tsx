import React, { useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Copy,
  FilePlus,
  FileText,
  FolderOpen,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { DesignProject, KnowledgePage, KnowledgeSourceItem } from '../../types/spec';

interface KnowledgeSidebarProps {
  projects: DesignProject[];
  selectedProjectId: string;
  onSelectProjectId: (projectId: string) => void;
  pages: KnowledgePage[];
  activePageId: string;
  onSelectPage: (pageId: string) => void;
  onCreatePage: (parentPageId?: string | null) => void;
  onDuplicatePage: (pageId: string) => void;
  onDeletePage: (pageId: string) => void;
  sources: KnowledgeSourceItem[];
  onOpenResearchMode: () => void;
}

export const KnowledgeSidebar: React.FC<KnowledgeSidebarProps> = ({
  projects,
  selectedProjectId,
  onSelectProjectId,
  pages,
  activePageId,
  onSelectPage,
  onCreatePage,
  onDuplicatePage,
  onDeletePage,
  sources,
  onOpenResearchMode,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const filteredPages = pages.filter((p) => {
    const matchesProject = !selectedProjectId || p.projectId === selectedProjectId;
    const matchesQuery =
      !searchQuery.trim() ||
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.pageCode.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesProject && matchesQuery;
  });

  const projectSources = sources.filter(
    (s) => !selectedProjectId || s.projectId === selectedProjectId
  );

  const rootPages = filteredPages.filter(
    (p) => !p.parentPageId || !filteredPages.some((parent) => parent.id === p.parentPageId)
  );

  const getChildren = (parentId: string) =>
    filteredPages.filter((p) => p.parentPageId === parentId);

  const toggleExpand = (id: string) =>
    setExpandedIds((prev) => ({ ...prev, [id]: prev[id] === false }));

  const renderPageNode = (page: KnowledgePage, depth = 0) => {
    const children = getChildren(page.id);
    const isExpanded = expandedIds[page.id] !== false;
    const isActive = page.id === activePageId;

    return (
      <div key={page.id}>
        <div
          className={`group flex items-center justify-between gap-1 px-2 py-1.5 rounded text-xs cursor-pointer transition-colors ${
            isActive
              ? 'bg-slate-900 text-white font-medium'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
          style={{ paddingLeft: `${8 + depth * 14}px` }}
          onClick={() => onSelectPage(page.id)}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            {children.length > 0 ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleExpand(page.id);
                }}
                className="shrink-0 opacity-75 hover:opacity-100"
              >
                {isExpanded ? (
                  <ChevronDown className="w-3.5 h-3.5" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5" />
                )}
              </button>
            ) : (
              <FileText className="w-3.5 h-3.5 shrink-0 opacity-70" />
            )}
            <span className="truncate">{page.title}</span>
          </div>

          <div
            className={`flex items-center gap-0.5 shrink-0 ${
              isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => onCreatePage(page.id)}
              className="p-0.5 rounded hover:bg-white/20"
              title="Add subpage"
            >
              <Plus className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => onDuplicatePage(page.id)}
              className="p-0.5 rounded hover:bg-white/20"
              title="Duplicate page"
            >
              <Copy className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => onDeletePage(page.id)}
              className="p-0.5 rounded hover:bg-red-500/20"
              title="Delete page"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>
        {children.length > 0 && isExpanded && (
          <div className="mt-0.5 space-y-0.5">
            {children.map((child) => renderPageNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <aside className="w-64 shrink-0 border-r border-slate-200 bg-white flex flex-col h-full overflow-hidden">
      {/* Project Filter */}
      <div className="p-3 border-b border-slate-200 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Page Navigator
          </span>
          <button
            type="button"
            onClick={() => onCreatePage(null)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-900 text-white text-[11px] font-medium hover:bg-slate-800 whitespace-nowrap"
          >
            <FilePlus className="w-3 h-3" />
            <span>New Page</span>
          </button>
        </div>

        <select
          value={selectedProjectId}
          onChange={(e) => onSelectProjectId(e.target.value)}
          className="w-full text-xs border border-slate-200 rounded px-2 py-1.5 bg-slate-50 text-slate-800"
        >
          <option value="">All Projects ({pages.length})</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.projectId} · {p.projectName}
            </option>
          ))}
        </select>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter pages..."
            className="w-full pl-8 pr-2 py-1.5 text-xs border border-slate-200 rounded bg-white text-slate-800 focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Page Tree */}
      <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
        {rootPages.length === 0 ? (
          <div className="px-2 py-6 text-center text-xs text-slate-500 space-y-2">
            <p>No pages in this project yet.</p>
            <button
              type="button"
              onClick={() => onCreatePage(null)}
              className="text-blue-600 hover:underline font-medium"
            >
              Create first knowledge page
            </button>
          </div>
        ) : (
          rootPages.map((page) => renderPageNode(page, 0))
        )}
      </div>

      {/* Knowledge Base Compact Summary */}
      <div className="border-t border-slate-200 p-3 bg-slate-50/70 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Knowledge Base</span>
          </div>
          <span className="font-mono-tabular text-[11px] text-slate-500">
            {projectSources.length}
          </span>
        </div>
        <div className="max-h-28 overflow-y-auto space-y-1">
          {projectSources.slice(0, 5).map((src) => (
            <div
              key={src.id}
              className="flex items-center justify-between gap-1.5 text-[11px] text-slate-700 px-1.5 py-1 rounded bg-white border border-slate-200"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <FolderOpen className="w-3 h-3 text-slate-400 shrink-0" />
                <span className="truncate">{src.name}</span>
              </div>
              <span className="font-mono-tabular text-[10px] text-slate-400 uppercase shrink-0">
                {src.format}
              </span>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={onOpenResearchMode}
          className="w-full py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded hover:bg-slate-100 whitespace-nowrap"
        >
          Manage Research Sources
        </button>
      </div>
    </aside>
  );
};
