import React, { useMemo, useRef, useState } from 'react';
import {
  Minus,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useStudio } from '../store/StudioContext';
import {
  STICKY_NOTE_THEMES,
} from '../data/stickyNotesData';
import { StickyNoteItem, StickyNoteThemeId } from '../types/spec';
import { StickyNoteBannerSvg } from './StickyNoteBanners';
import { isSafeDataImageUrl } from '../utils/urlSafety';

interface TornNoteItem {
  id: string;
  noteId: string;
  x: number;
  y: number;
}

function TornNoteCard({
  torn,
  note,
  onMove,
  onChangeTheme,
  onChangeBody,
  onDockBack,
}: {
  torn: TornNoteItem;
  note: StickyNoteItem;
  onMove: (x: number, y: number) => void;
  onChangeTheme: (theme: StickyNoteThemeId) => void;
  onChangeBody: (text: string) => void;
  onDockBack: () => void;
}) {
  const [isDragging, setIsDragging] = useState(false);
  const dragOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const theme = STICKY_NOTE_THEMES[note.theme] || STICKY_NOTE_THEMES.yellow;

  return (
    <div
      style={{ left: `${torn.x}px`, top: `${torn.y}px` }}
      className="fixed z-[9997] w-[300px] min-h-[240px] bg-[#2e3035] border border-white/15 rounded-[10px] shadow-[0_22px_54px_rgba(0,0,0,0.72)] flex flex-col overflow-hidden text-gray-100 group"
    >
      <div
        style={{ backgroundColor: theme.accent }}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button')) return;
          setIsDragging(true);
          dragOffsetRef.current = { x: e.clientX - torn.x, y: e.clientY - torn.y };
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!isDragging) return;
          const nx = Math.max(8, Math.min(window.innerWidth - 310, e.clientX - dragOffsetRef.current.x));
          const ny = Math.max(8, Math.min(window.innerHeight - 250, e.clientY - dragOffsetRef.current.y));
          onMove(nx, ny);
        }}
        onPointerUp={(e) => {
          if (!isDragging) return;
          setIsDragging(false);
          try {
            (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
          } catch {
            // ignore
          }
        }}
        className="h-3 hover:h-6 w-full cursor-grab active:cursor-grabbing select-none flex items-center justify-end px-2 transition-all duration-150 shrink-0"
      >
        <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1.5 bg-black/45 px-2 py-0.5 rounded-full transition-opacity">
          {Object.values(STICKY_NOTE_THEMES).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onChangeTheme(t.id)}
              title={t.name}
              style={{ backgroundColor: t.accent }}
              className={`w-2.5 h-2.5 rounded-full border border-black/40 cursor-pointer ${
                note.theme === t.id ? 'ring-1 ring-white' : ''
              }`}
            />
          ))}
          <button
            type="button"
            onClick={onDockBack}
            title="Dock back"
            className="text-white hover:text-red-300 text-xs ml-1 px-0.5 cursor-pointer leading-none"
          >
            ×
          </button>
        </div>
      </div>

      <div className="p-3.5 flex-1 flex flex-col">
        <h3 className="text-xs font-semibold text-white/85 mb-1.5 truncate">{note.title || 'Design Note'}</h3>
        <textarea
          value={note.body}
          onChange={(e) => onChangeBody(e.target.value)}
          placeholder="Take a technical note..."
          className="flex-1 w-full bg-transparent text-[13px] leading-relaxed text-gray-100 placeholder-white/40 outline-none resize-none font-sans"
        />
      </div>
    </div>
  );
}

export function StickyNotesPopup() {
  const {
    stickyNotes,
    stickyCategories,
    addStickyNote,
    updateStickyNote,
    deleteStickyNote,
    addStickyCategory,
    clearStickyNotes,
    isStickyNotesOpen,
    isStickyNotesMinimized,
    closeStickyNotes,
    minimizeStickyNotes,
    restoreStickyNotes,
  } = useStudio();

  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerTitle, setComposerTitle] = useState('');
  const [composerBody, setComposerBody] = useState('');
  const [composerCategory, setComposerCategory] = useState<string>('Specs');
  const [composerTheme, setComposerTheme] = useState<StickyNoteThemeId>('yellow');
  const [composerBanner, setComposerBanner] = useState<string>('none');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);
  const [tornNotes, setTornNotes] = useState<TornNoteItem[]>([]);

  const [pos, setPos] = useState<{ x: number; y: number }>(() => ({
    x: typeof window !== 'undefined' ? Math.max(20, window.innerWidth - 410) : 820,
    y: 72,
  }));
  const [draggingWin, setDraggingWin] = useState(false);
  const winDragOffset = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stickyNotes
      .filter((n) => activeCategory === 'All' || n.category === activeCategory)
      .filter((n) =>
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.body.toLowerCase().includes(q) ||
        n.category.toLowerCase().includes(q)
      )
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [stickyNotes, activeCategory, searchQuery]);

  const activeDetailNote = useMemo(
    () => stickyNotes.find((n) => n.id === selectedNoteId) || null,
    [stickyNotes, selectedNoteId]
  );

  const handleCreateNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!composerTitle.trim() && !composerBody.trim()) return;
    const created = addStickyNote({
      title: composerTitle.trim() || 'Technical Note',
      body: composerBody.trim(),
      category: composerCategory,
      theme: composerTheme,
      bannerType: composerBanner !== 'none' ? composerBanner : undefined,
    });
    setComposerTitle('');
    setComposerBody('');
    setComposerBanner('none');
    setComposerOpen(false);
    setSelectedNoteId(created.id);
  };

  return (
    <>
      {/* Floating Torn Notes */}
      {tornNotes.map((t) => {
        const note = stickyNotes.find((n) => n.id === t.noteId);
        if (!note) return null;
        return (
          <TornNoteCard
            key={t.id}
            torn={t}
            note={note}
            onMove={(x, y) =>
              setTornNotes((prev) => prev.map((item) => (item.id === t.id ? { ...item, x, y } : item)))
            }
            onChangeTheme={(theme) => updateStickyNote(note.id, { theme })}
            onChangeBody={(body) => updateStickyNote(note.id, { body })}
            onDockBack={() => setTornNotes((prev) => prev.filter((item) => item.id !== t.id))}
          />
        );
      })}

      {/* Minimized Pill */}
      {isStickyNotesOpen && isStickyNotesMinimized && (
        <button
          type="button"
          onClick={restoreStickyNotes}
          className="fixed bottom-4 right-5 z-[9998] px-3.5 py-2 rounded-full bg-[#2b2b2b] text-white border border-white/15 shadow-xl text-xs font-semibold flex items-center gap-2 hover:bg-[#363636] cursor-pointer"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-[#fde293]" />
          <span>Design Notes ({stickyNotes.length})</span>
        </button>
      )}

      {/* Main Sticky Notes Window */}
      {isStickyNotesOpen && !isStickyNotesMinimized && (
        <section
          aria-label="Design Sticky Notes"
          style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
          className="fixed z-[9998] w-[370px] max-w-[94vw] h-[540px] max-h-[82vh] bg-[#242529] text-white border border-white/15 rounded-xl shadow-[0_24px_60px_rgba(0,0,0,0.55)] flex flex-col overflow-hidden"
        >
          {/* Draggable Title Bar */}
          <div
            onPointerDown={(e) => {
              if ((e.target as HTMLElement).closest('button')) return;
              setDraggingWin(true);
              winDragOffset.current = { x: e.clientX - pos.x, y: e.clientY - pos.y };
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (!draggingWin) return;
              const nx = Math.max(8, Math.min(window.innerWidth - 380, e.clientX - winDragOffset.current.x));
              const ny = Math.max(8, Math.min(window.innerHeight - 200, e.clientY - winDragOffset.current.y));
              setPos({ x: nx, y: ny });
            }}
            onPointerUp={(e) => {
              if (!draggingWin) return;
              setDraggingWin(false);
              try {
                (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
              } catch {
                // ignore
              }
            }}
            className="px-3.5 py-2.5 bg-[#1d1e22] border-b border-white/10 flex items-center justify-between cursor-grab active:cursor-grabbing select-none shrink-0"
          >
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#fde293]" />
              <span className="text-xs font-semibold tracking-tight">Design Notes</span>
              <span className="text-[11px] text-white/50 font-mono">Alt+S</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setComposerOpen((o) => !o);
                  setSelectedNoteId(null);
                }}
                title="New Note"
                className="p-1.5 rounded hover:bg-white/10 text-white/85 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={minimizeStickyNotes}
                title="Minimize"
                className="p-1.5 rounded hover:bg-white/10 text-white/75 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={closeStickyNotes}
                title="Close"
                className="p-1.5 rounded hover:bg-white/10 text-white/75 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {activeDetailNote ? (
            <div className="flex-1 flex flex-col overflow-hidden bg-[#202124]">
              <div className="px-3.5 py-2 border-b border-white/10 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setSelectedNoteId(null)}
                  className="text-xs text-white/80 hover:text-white cursor-pointer"
                >
                  ← Back to notes
                </button>
                <div className="flex items-center gap-1.5">
                  {Object.values(STICKY_NOTE_THEMES).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => updateStickyNote(activeDetailNote.id, { theme: t.id })}
                      style={{ backgroundColor: t.accent }}
                      title={t.name}
                      className={`w-3.5 h-3.5 rounded-full cursor-pointer ${
                        activeDetailNote.theme === t.id ? 'ring-2 ring-white' : ''
                      }`}
                    />
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setTornNotes((prev) => [
                        ...prev.filter((t) => t.noteId !== activeDetailNote.id),
                        {
                          id: `torn-${activeDetailNote.id}`,
                          noteId: activeDetailNote.id,
                          x: Math.max(24, pos.x - 320),
                          y: pos.y + 20,
                        },
                      ]);
                    }}
                    className="ml-1 px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[10.5px] cursor-pointer"
                  >
                    Pop out
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteStickyNote(activeDetailNote.id);
                      setSelectedNoteId(null);
                    }}
                    title="Delete note"
                    className="p-1 text-white/70 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div
                style={{
                  backgroundColor:
                    (STICKY_NOTE_THEMES[activeDetailNote.theme] || STICKY_NOTE_THEMES.yellow).bg,
                }}
                className="flex-1 m-3 rounded-lg overflow-hidden flex flex-col"
              >
                <div
                  style={{
                    backgroundColor:
                      (STICKY_NOTE_THEMES[activeDetailNote.theme] || STICKY_NOTE_THEMES.yellow).accent,
                  }}
                  className="h-1 w-full"
                />
                <div className="p-3.5 flex-1 flex flex-col gap-2 overflow-y-auto">
                  <div className="flex items-center justify-between text-[11px] text-white/75">
                    <select
                      value={activeDetailNote.category}
                      onChange={(e) =>
                        updateStickyNote(activeDetailNote.id, { category: e.target.value })
                      }
                      className="bg-black/25 border border-white/15 rounded px-2 py-0.5 text-white text-[11px]"
                    >
                      {stickyCategories.map((c) => (
                        <option key={c} value={c} className="bg-[#242529]">
                          {c}
                        </option>
                      ))}
                    </select>
                    <span>{activeDetailNote.date}</span>
                  </div>
                  <input
                    type="text"
                    value={activeDetailNote.title}
                    onChange={(e) =>
                      updateStickyNote(activeDetailNote.id, { title: e.target.value })
                    }
                    placeholder="Note title..."
                    className="bg-transparent text-sm font-bold text-white outline-none placeholder-white/40"
                  />
                  <textarea
                    value={activeDetailNote.body}
                    onChange={(e) =>
                      updateStickyNote(activeDetailNote.id, { body: e.target.value })
                    }
                    placeholder="Write technical notes, dimensions, or reminders..."
                    className="flex-1 bg-transparent text-xs leading-relaxed text-white/95 outline-none resize-none placeholder-white/40"
                  />
                </div>
              </div>
            </div>
          ) : composerOpen ? (
            <form onSubmit={handleCreateNote} className="flex-1 overflow-y-auto p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">New Technical Note</span>
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="text-xs text-white/60 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
              </div>
              <input
                type="text"
                value={composerTitle}
                onChange={(e) => setComposerTitle(e.target.value)}
                placeholder="Note title (e.g., Zipper Pull Tolerance)"
                className="w-full px-3 py-2 rounded-md bg-white/10 border border-white/15 text-xs text-white placeholder-white/40 outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={composerCategory}
                  onChange={(e) => setComposerCategory(e.target.value)}
                  className="px-2.5 py-1.5 rounded-md bg-[#1d1e22] border border-white/15 text-xs text-white"
                >
                  {stickyCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={composerBanner}
                  onChange={(e) => setComposerBanner(e.target.value)}
                  className="px-2.5 py-1.5 rounded-md bg-[#1d1e22] border border-white/15 text-xs text-white"
                >
                  <option value="none">No Banner</option>
                  <option value="banner-screenshot">Frame Banner</option>
                  <option value="banner-source">Link Banner</option>
                  <option value="banner-shortcut">Shortcut Banner</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-white/70">Color:</span>
                {Object.values(STICKY_NOTE_THEMES).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setComposerTheme(t.id)}
                    style={{ backgroundColor: t.accent }}
                    className={`w-4 h-4 rounded-full cursor-pointer ${
                      composerTheme === t.id ? 'ring-2 ring-white' : ''
                    }`}
                  />
                ))}
              </div>
              <textarea
                rows={6}
                value={composerBody}
                onChange={(e) => setComposerBody(e.target.value)}
                placeholder="Notes, material callouts, tolerances, or verification reminders..."
                className="w-full px-3 py-2 rounded-md bg-white/10 border border-white/15 text-xs text-white placeholder-white/40 outline-none resize-none"
              />
              <button
                type="submit"
                className="w-full py-2 rounded-md bg-white text-slate-900 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
              >
                Save Note
              </button>
            </form>
          ) : (
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Search & Categories */}
              <div className="p-3 space-y-2 border-b border-white/10 shrink-0">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-white/45 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search notes..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-md bg-white/10 border border-white/10 text-xs text-white placeholder-white/40 outline-none"
                  />
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
                  {['All', ...stickyCategories].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveCategory(cat)}
                      className={`px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                        activeCategory === cat
                          ? 'bg-white text-slate-900'
                          : 'bg-white/10 text-white/80 hover:bg-white/15'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                  {addingCategory ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        addStickyCategory(newCategoryName);
                        setNewCategoryName('');
                        setAddingCategory(false);
                      }}
                      className="inline-flex items-center gap-1"
                    >
                      <input
                        type="text"
                        autoFocus
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        onBlur={() => setAddingCategory(false)}
                        placeholder="Tag..."
                        className="w-20 px-1.5 py-0.5 rounded bg-white/15 text-[11px] text-white outline-none"
                      />
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setAddingCategory(true)}
                      className="px-2 py-1 rounded text-[11px] bg-white/5 hover:bg-white/15 text-white/60 cursor-pointer"
                    >
                      + Tag
                    </button>
                  )}
                </div>
              </div>

              {/* List */}
              <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
                {filteredNotes.length === 0 ? (
                  <div className="text-center py-10 space-y-2">
                    <p className="text-xs text-white/55">No design notes yet.</p>
                    <button
                      type="button"
                      onClick={() => setComposerOpen(true)}
                      className="px-3 py-1.5 rounded bg-white text-slate-900 text-xs font-semibold cursor-pointer"
                    >
                      + Add Note
                    </button>
                  </div>
                ) : (
                  filteredNotes.map((note) => {
                    const theme = STICKY_NOTE_THEMES[note.theme] || STICKY_NOTE_THEMES.yellow;
                    return (
                      <article
                        key={note.id}
                        onClick={() => setSelectedNoteId(note.id)}
                        style={{ backgroundColor: theme.bg }}
                        className="rounded-lg overflow-hidden cursor-pointer hover:brightness-105 transition shadow"
                      >
                        <div style={{ backgroundColor: theme.accent }} className="h-1 w-full" />
                        <div className="p-3 space-y-1.5">
                          <div className="flex items-center justify-between text-[11px] text-white/75">
                            <span>{note.category}</span>
                            <span>{note.date}</span>
                          </div>
                          {isSafeDataImageUrl(note.customImage) ? (
                            <img
                              src={note.customImage!}
                              alt={note.title}
                              className="w-full h-24 object-cover rounded"
                            />
                          ) : note.bannerType && note.bannerType !== 'none' ? (
                            <div className="rounded overflow-hidden">
                              <StickyNoteBannerSvg type={note.bannerType} />
                            </div>
                          ) : null}
                          <h3 className="text-xs font-bold text-white truncate">
                            {note.title || 'Untitled Note'}
                          </h3>
                          <p className="text-[11.5px] text-white/80 line-clamp-2">{note.body}</p>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>

              {stickyNotes.length > 0 && (
                <div className="px-3 py-2 border-t border-white/10 flex justify-end shrink-0">
                  <button
                    type="button"
                    onClick={clearStickyNotes}
                    className="text-[11px] text-white/50 hover:text-rose-300 cursor-pointer"
                  >
                    Clear all notes
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </>
  );
}
