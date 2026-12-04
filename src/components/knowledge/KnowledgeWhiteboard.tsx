import React, { useRef, useState } from 'react';
import {
  Grid,
  LayoutGrid,
  Link2,
  Magnet,
  Plus,
  StickyNote,
  Trash2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Square,
  Box,
} from 'lucide-react';
import {
  FoundationRecord,
  KnowledgePage,
  KnowledgeWhiteboardState,
  ProjectComponentItem,
  SpecificationDocument,
  WhiteboardEdge,
  WhiteboardNode,
} from '../../types/spec';
import { generateId } from '../../data/defaultSpecData';

interface KnowledgeWhiteboardProps {
  board: KnowledgeWhiteboardState;
  page: KnowledgePage;
  foundations: FoundationRecord[];
  specifications: SpecificationDocument[];
  components: ProjectComponentItem[];
  onSaveBoard: (updated: KnowledgeWhiteboardState) => void;
}

export const KnowledgeWhiteboard: React.FC<KnowledgeWhiteboardProps> = ({
  board,
  page,
  foundations,
  specifications,
  components,
  onSaveBoard,
}) => {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [gridEnabled, setGridEnabled] = useState(true);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [connectFromId, setConnectFromId] = useState<string | null>(null);

  const dragRef = useRef<{
    kind: 'node' | 'pan' | null;
    nodeId?: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ kind: null, startX: 0, startY: 0, origX: 0, origY: 0 });

  const selectedNode = board.nodes.find((n) => n.id === selectedNodeId) || null;

  const snap = (val: number) => (snapEnabled ? Math.round(val / 20) * 20 : val);

  const addNode = (partial: Partial<WhiteboardNode>) => {
    const idx = board.nodes.length;
    const node: WhiteboardNode = {
      id: generateId('wn'),
      type: partial.type || 'card',
      title: partial.title || 'New Concept Card',
      content: partial.content || 'Double-click or edit in inspector...',
      x: snap(80 + (idx % 4) * 260),
      y: snap(80 + Math.floor(idx / 4) * 160),
      width: partial.width || 230,
      height: partial.height || 120,
      color: partial.color || (partial.type === 'sticky' ? '#fef9c3' : '#ffffff'),
      zIndex: idx + 1,
      ...partial,
    };
    onSaveBoard({ ...board, nodes: [...board.nodes, node] });
    setSelectedNodeId(node.id);
  };

  const updateNode = (id: string, patch: Partial<WhiteboardNode>) => {
    onSaveBoard({
      ...board,
      nodes: board.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)),
    });
  };

  const deleteNode = (id: string) => {
    onSaveBoard({
      ...board,
      nodes: board.nodes.filter((n) => n.id !== id),
      edges: board.edges.filter((e) => e.fromId !== id && e.toId !== id),
    });
    if (selectedNodeId === id) setSelectedNodeId(null);
  };

  const autoLayoutGrid = () => {
    const arranged = board.nodes.map((n, idx) => ({
      ...n,
      x: 60 + (idx % 3) * 270,
      y: 60 + Math.floor(idx / 3) * 170,
    }));
    onSaveBoard({ ...board, nodes: arranged });
  };

  const handleMouseDownCanvas = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    setSelectedNodeId(null);
    setConnectFromId(null);
    dragRef.current = {
      kind: 'pan',
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const handleMouseDownNode = (e: React.MouseEvent, node: WhiteboardNode) => {
    e.stopPropagation();
    if (connectFromId && connectFromId !== node.id) {
      const edge: WhiteboardEdge = {
        id: generateId('we'),
        fromId: connectFromId,
        toId: node.id,
        label: 'relates to',
        style: 'solid',
      };
      onSaveBoard({ ...board, edges: [...board.edges, edge] });
      setConnectFromId(null);
      return;
    }
    setSelectedNodeId(node.id);
    dragRef.current = {
      kind: 'node',
      nodeId: node.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: node.x,
      origY: node.y,
    };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragRef.current.kind) return;
    const dx = (e.clientX - dragRef.current.startX) / zoom;
    const dy = (e.clientY - dragRef.current.startY) / zoom;
    if (dragRef.current.kind === 'pan') {
      setPan({
        x: dragRef.current.origX + (e.clientX - dragRef.current.startX),
        y: dragRef.current.origY + (e.clientY - dragRef.current.startY),
      });
    } else if (dragRef.current.kind === 'node' && dragRef.current.nodeId) {
      updateNode(dragRef.current.nodeId, {
        x: snap(dragRef.current.origX + dx),
        y: snap(dragRef.current.origY + dy),
      });
    }
  };

  const handleMouseUp = () => {
    dragRef.current.kind = null;
  };

  const pinPageBlocksToBoard = () => {
    const blocks = page.columns.flatMap((c) => c.blocks).slice(0, 6);
    const baseIdx = board.nodes.length;
    const newNodes: WhiteboardNode[] = blocks.map((b, idx) => ({
      id: generateId('wn'),
      type: 'card',
      title: b.title || b.type.toUpperCase(),
      content: (b.text || b.statement || b.expression || b.selectedOption || '').slice(0, 140),
      x: snap(80 + ((baseIdx + idx) % 3) * 265),
      y: snap(80 + Math.floor((baseIdx + idx) / 3) * 155),
      width: 235,
      height: 118,
      color: '#ffffff',
      zIndex: baseIdx + idx + 1,
    }));
    onSaveBoard({ ...board, nodes: [...board.nodes, ...newNodes] });
  };

  return (
    <div className="flex flex-col h-full bg-slate-100 overflow-hidden">
      {/* Whiteboard Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-white border-b border-slate-200 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => addNode({ type: 'card', title: 'Design Concept' })}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-slate-900 text-white font-medium hover:bg-slate-800 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" /> Concept Card
          </button>
          <button
            type="button"
            onClick={() => addNode({ type: 'sticky', title: 'Sticky Note', color: '#fef9c3' })}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 whitespace-nowrap"
          >
            <StickyNote className="w-3.5 h-3.5" /> Sticky
          </button>
          <button
            type="button"
            onClick={() =>
              addNode({
                type: 'frame',
                title: 'Subsystem Boundary',
                width: 340,
                height: 220,
                color: '#f8fafc',
              })
            }
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 whitespace-nowrap"
          >
            <Square className="w-3.5 h-3.5" /> Frame
          </button>
          <button
            type="button"
            onClick={pinPageBlocksToBoard}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 whitespace-nowrap"
          >
            <Box className="w-3.5 h-3.5" /> Pin Page Blocks
          </button>
          <button
            type="button"
            disabled={!selectedNodeId}
            onClick={() => setConnectFromId(selectedNodeId)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded border whitespace-nowrap ${
              connectFromId
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-slate-200 bg-white text-slate-700 disabled:opacity-40'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            {connectFromId ? 'Click Target Node' : 'Connect'}
          </button>

          {/* Pin DB Entity */}
          {(foundations.length > 0 || specifications.length > 0 || components.length > 0) && (
            <select
              value=""
              onChange={(e) => {
                const [kind, id] = e.target.value.split('::');
                if (!id) return;
                if (kind === 'foundation') {
                  const f = foundations.find((x) => x.id === id);
                  if (f) {
                    addNode({
                      type: 'db_entity',
                      title: `Foundation: ${f.title}`,
                      content: f.sections?.identity.purpose || f.designIntent,
                      linkedEntityType: 'foundation',
                      linkedEntityId: f.id,
                      color: '#eff6ff',
                    });
                  }
                } else if (kind === 'spec') {
                  const s = specifications.find((x) => x.id === id);
                  if (s) {
                    addNode({
                      type: 'db_entity',
                      title: `Spec: ${s.name}`,
                      content: `${s.identity.documentId} · Rev ${s.identity.documentRevision}`,
                      linkedEntityType: 'specification',
                      linkedEntityId: s.id,
                      color: '#f0fdf4',
                    });
                  }
                } else if (kind === 'component') {
                  const c = components.find((x) => x.id === id);
                  if (c) {
                    addNode({
                      type: 'db_entity',
                      title: `Component: ${c.name}`,
                      content: `${c.componentId} · ${c.subsystem} · ${c.status}`,
                      linkedEntityType: 'component',
                      linkedEntityId: c.id,
                      color: '#f8fafc',
                    });
                  }
                }
              }}
              className="border border-slate-200 rounded px-2 py-1.5 bg-slate-50 text-slate-700"
            >
              <option value="">+ Pin Project DB Record</option>
              {foundations.map((f) => (
                <option key={f.id} value={`foundation::${f.id}`}>
                  Foundation: {f.title}
                </option>
              ))}
              {specifications.map((s) => (
                <option key={s.id} value={`spec::${s.id}`}>
                  Spec: {s.name}
                </option>
              ))}
              {components.map((c) => (
                <option key={c.id} value={`component::${c.id}`}>
                  Component: {c.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Canvas Controls (Grid, Snap, Auto-Layout, Zoom) */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setGridEnabled((v) => !v)}
            className={`p-1.5 rounded border ${
              gridEnabled ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'
            }`}
            title="Toggle Grid"
          >
            <Grid className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setSnapEnabled((v) => !v)}
            className={`p-1.5 rounded border ${
              snapEnabled ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'
            }`}
            title="Toggle Snap to 20px"
          >
            <Magnet className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={autoLayoutGrid}
            className="p-1.5 rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            title="Auto-arrange nodes"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono-tabular text-[11px] text-slate-600 px-1.5">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.4, Number((z - 0.15).toFixed(2))))}
            className="p-1.5 rounded border border-slate-200 bg-white text-slate-700"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
            className="p-1.5 rounded border border-slate-200 bg-white text-slate-700"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            className="p-1.5 rounded border border-slate-200 bg-white text-slate-700"
            title="Reset viewport"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Canvas + Selected Node Inspector */}
      <div className="flex-1 flex overflow-hidden">
        <div
          className="relative flex-1 overflow-hidden cursor-grab active:cursor-grabbing"
          style={{
            backgroundImage: gridEnabled
              ? 'radial-gradient(#cbd5e1 1px, transparent 1px)'
              : undefined,
            backgroundSize: `${20 * zoom}px ${20 * zoom}px`,
            backgroundPosition: `${pan.x}px ${pan.y}px`,
          }}
          onMouseDown={handleMouseDownCanvas}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
        >
          <div
            className="absolute inset-0 origin-top-left"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            }}
          >
            {/* Connectors SVG Layer */}
            <svg className="absolute inset-0 w-[3000px] h-[2000px] pointer-events-none">
              {board.edges.map((edge) => {
                const from = board.nodes.find((n) => n.id === edge.fromId);
                const to = board.nodes.find((n) => n.id === edge.toId);
                if (!from || !to) return null;
                const x1 = from.x + from.width / 2;
                const y1 = from.y + from.height / 2;
                const x2 = to.x + to.width / 2;
                const y2 = to.y + to.height / 2;
                return (
                  <g key={edge.id}>
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke="#64748b"
                      strokeWidth={1.75}
                    />
                    {edge.label && (
                      <text
                        x={(x1 + x2) / 2}
                        y={(y1 + y2) / 2 - 6}
                        textAnchor="middle"
                        fontSize="11"
                        fill="#475569"
                      >
                        {edge.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Nodes */}
            {board.nodes.map((node) => {
              const isSelected = node.id === selectedNodeId;
              return (
                <div
                  key={node.id}
                  onMouseDown={(e) => handleMouseDownNode(e, node)}
                  style={{
                    left: node.x,
                    top: node.y,
                    width: node.width,
                    height: node.height,
                    backgroundColor: node.color,
                    zIndex: node.type === 'frame' ? 1 : node.zIndex + 2,
                  }}
                  className={`absolute rounded-md border p-3 shadow-xs select-none flex flex-col ${
                    isSelected
                      ? 'border-blue-600 ring-2 ring-blue-500/20'
                      : node.type === 'frame'
                        ? 'border-dashed border-slate-400'
                        : 'border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-[10px] font-mono-tabular uppercase text-slate-500">
                      {node.linkedEntityType || node.type}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteNode(node.id);
                      }}
                      className="text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="text-xs font-semibold text-slate-900 truncate mb-1">
                    {node.title}
                  </div>
                  <div className="text-[11px] text-slate-700 overflow-hidden leading-snug">
                    {node.content}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Node Quick Editor */}
        {selectedNode && (
          <div className="w-64 border-l border-slate-200 bg-white p-3 space-y-2.5 text-xs">
            <div className="font-semibold text-slate-900">Edit Whiteboard Node</div>
            <label className="block">
              <span className="text-[10px] uppercase text-slate-500">Title</span>
              <input
                value={selectedNode.title}
                onChange={(e) => updateNode(selectedNode.id, { title: e.target.value })}
                className="mt-1 w-full border border-slate-200 rounded px-2 py-1"
              />
            </label>
            <label className="block">
              <span className="text-[10px] uppercase text-slate-500">Notes / Content</span>
              <textarea
                value={selectedNode.content}
                onChange={(e) => updateNode(selectedNode.id, { content: e.target.value })}
                rows={4}
                className="mt-1 w-full border border-slate-200 rounded p-2"
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="text-[10px] uppercase text-slate-500">Width</span>
                <input
                  type="number"
                  value={selectedNode.width}
                  onChange={(e) =>
                    updateNode(selectedNode.id, { width: Math.max(140, Number(e.target.value) || 200) })
                  }
                  className="mt-1 w-full font-mono-tabular border border-slate-200 rounded px-2 py-1"
                />
              </label>
              <label className="block">
                <span className="text-[10px] uppercase text-slate-500">Height</span>
                <input
                  type="number"
                  value={selectedNode.height}
                  onChange={(e) =>
                    updateNode(selectedNode.id, { height: Math.max(80, Number(e.target.value) || 120) })
                  }
                  className="mt-1 w-full font-mono-tabular border border-slate-200 rounded px-2 py-1"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={() => deleteNode(selectedNode.id)}
              className="w-full py-1.5 rounded border border-red-200 text-red-700 hover:bg-red-50 font-medium"
            >
              Delete Node
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
