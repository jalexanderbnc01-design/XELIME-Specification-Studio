import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowRightLeft,
  ArrowUp,
  Check,
  CheckSquare,
  Code2,
  Copy,
  Database,
  Eye,
  Lock,
  Plus,
  ShieldAlert,
  Square,
  Trash2,
} from 'lucide-react';
import { KnowledgeBlock, KnowledgeColumn } from '../../types/spec';
import { toSafeHttpUrl, isSafeDataImageUrl } from '../../utils/urlSafety';
import { generateId } from '../../data/defaultSpecData';
import { KNOWLEDGE_BLOCK_LIBRARY } from '../../services/foundryKnowledgeService';

interface KnowledgeBlockRendererProps {
  block: KnowledgeBlock;
  columnId: string;
  columns: KnowledgeColumn[];
  index: number;
  totalInColumn: number;
  readOnly?: boolean;
  isSelectedForExport?: boolean;
  onToggleSelectForExport?: (blockId: string) => void;
  onChange: (updated: KnowledgeBlock) => void;
  onMoveVertical: (dir: -1 | 1) => void;
  onMoveToColumn: (targetColumnId: string) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onSyncToProjectDb?: (block: KnowledgeBlock) => void;
}

export const KnowledgeBlockRenderer: React.FC<KnowledgeBlockRendererProps> = ({
  block,
  columnId,
  columns,
  index,
  totalInColumn,
  readOnly = false,
  isSelectedForExport = false,
  onToggleSelectForExport,
  onChange,
  onMoveVertical,
  onMoveToColumn,
  onDuplicate,
  onDelete,
  onSyncToProjectDb,
}) => {
  const [htmlViewMode, setHtmlViewMode] = useState<'live' | 'code'>('live');
  const [showMoveMenu, setShowMoveMenu] = useState(false);

  const meta = KNOWLEDGE_BLOCK_LIBRARY.find((m) => m.type === block.type);
  const typeLabel = meta?.label || block.type;
  const otherColumns = columns.filter((c) => c.id !== columnId);

  const updateField = <K extends keyof KnowledgeBlock>(key: K, value: KnowledgeBlock[K]) => {
    onChange({ ...block, [key]: value });
  };

  const renderSvgChart = () => {
    if (block.chartKind === 'system_diagram' || block.chartKind === 'mind_map') {
      const nodes = block.diagramNodes || [];
      const edges = block.diagramEdges || [];
      const cols = Math.max(1, Math.min(3, nodes.length));
      const positions = new Map<string, { x: number; y: number }>();
      nodes.forEach((n, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        positions.set(n.id, { x: 90 + col * 175, y: 46 + row * 78 });
      });
      const svgHeight = Math.max(150, (Math.ceil(nodes.length / cols) || 1) * 82 + 24);

      return (
        <div className="rounded border border-slate-200 bg-slate-50 p-2 overflow-x-auto">
          <svg width={Math.max(460, cols * 185)} height={svgHeight} className="block mx-auto">
            {edges.map((edge, idx) => {
              const from = positions.get(edge.from);
              const to = positions.get(edge.to);
              if (!from || !to) return null;
              const mx = (from.x + to.x) / 2;
              const my = (from.y + to.y) / 2;
              return (
                <g key={idx}>
                  <line
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    stroke="#94a3b8"
                    strokeWidth={1.5}
                    strokeDasharray={block.chartKind === 'mind_map' ? '4 2' : undefined}
                  />
                  {edge.label && (
                    <text x={mx} y={my - 4} textAnchor="middle" fontSize="9" fill="#475569">
                      {edge.label}
                    </text>
                  )}
                </g>
              );
            })}
            {nodes.map((node) => {
              const pos = positions.get(node.id);
              if (!pos) return null;
              return (
                <g key={node.id} transform={`translate(${pos.x - 68}, ${pos.y - 22})`}>
                  <rect
                    width={136}
                    height={44}
                    rx={6}
                    fill="#ffffff"
                    stroke="#cbd5e1"
                    strokeWidth={1.25}
                  />
                  <text
                    x={68}
                    y={19}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="600"
                    fill="#0f172a"
                  >
                    {node.label.slice(0, 20)}
                  </text>
                  {node.kind && (
                    <text x={68} y={33} textAnchor="middle" fontSize="9" fill="#64748b">
                      {node.kind}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      );
    }

    const labels = block.chartLabels || [];
    const values = block.chartValues || [];
    const maxVal = Math.max(1, ...values);

    return (
      <div className="rounded border border-slate-200 bg-slate-50 p-3">
        <div className="space-y-2">
          {labels.map((lbl, idx) => {
            const val = values[idx] ?? 0;
            const pct = Math.max(4, Math.min(100, Math.round((val / maxVal) * 100)));
            return (
              <div key={idx} className="grid grid-cols-[110px_1fr_64px] items-center gap-2 text-xs">
                <span className="truncate text-slate-700 font-medium">{lbl}</span>
                <div className="h-2.5 bg-slate-200 rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-slate-800 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="text-right font-mono-tabular text-slate-700">
                  {val} {block.chartUnit || ''}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderSimulationOutput = () => {
    const p = block.simParams || {
      powerWatts: 18,
      ambientTempC: 25,
      surfaceAreaCm2: 190,
      airflowFactor: 12,
    };
    const power = p.powerWatts ?? 18;
    const ambient = p.ambientTempC ?? 25;
    const area = Math.max(10, p.surfaceAreaCm2 ?? 190);
    const airflow = Math.max(1, p.airflowFactor ?? 12);

    const deltaT = Number(((power * 1000) / (area * airflow * 0.42)).toFixed(1));
    const steadyTemp = Number((ambient + deltaT).toFixed(1));
    const marginTo75 = Number((75 - steadyTemp).toFixed(1));

    return (
      <div className="space-y-2.5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { key: 'powerWatts', label: 'Load (W)', min: 1, max: 120, val: power },
            { key: 'ambientTempC', label: 'Ambient (°C)', min: -20, max: 60, val: ambient },
            { key: 'surfaceAreaCm2', label: 'Area (cm²)', min: 40, max: 800, val: area },
            { key: 'airflowFactor', label: 'Convection h', min: 4, max: 45, val: airflow },
          ].map((ctrl) => (
            <label key={ctrl.key} className="block rounded border border-slate-200 bg-slate-50 p-2">
              <div className="flex justify-between text-[11px] text-slate-600 mb-1">
                <span>{ctrl.label}</span>
                <span className="font-mono-tabular font-semibold text-slate-900">{ctrl.val}</span>
              </div>
              <input
                type="range"
                min={ctrl.min}
                max={ctrl.max}
                value={ctrl.val}
                disabled={readOnly}
                onChange={(e) =>
                  updateField('simParams', {
                    ...p,
                    [ctrl.key]: Number(e.target.value),
                  })
                }
                className="w-full accent-slate-800"
              />
            </label>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2 rounded border border-slate-200 bg-white p-2.5 text-xs">
          <div>
            <div className="text-[11px] text-slate-500">Thermal Rise</div>
            <div className="font-mono-tabular font-semibold text-slate-900">+{deltaT} °C</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">Steady Surface Temp</div>
            <div className="font-mono-tabular font-semibold text-slate-900">{steadyTemp} °C</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">Margin to 75 °C Limit</div>
            <div
              className={`font-mono-tabular font-semibold ${
                marginTo75 >= 10 ? 'text-emerald-700' : marginTo75 >= 0 ? 'text-amber-700' : 'text-red-700'
              }`}
            >
              {marginTo75 >= 0 ? `+${marginTo75} °C` : `${marginTo75} °C`}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderTableGrid = (isMaterialComparison = false) => {
    const headers = block.headers || ['Col 1', 'Col 2'];
    const rows = block.rows || [];

    return (
      <div className="space-y-2 overflow-x-auto">
        <table className="w-full border-collapse text-xs border border-slate-200">
          <thead>
            <tr className="bg-slate-50">
              {headers.map((h, hIdx) => (
                <th key={hIdx} className="border border-slate-200 p-1.5 text-left font-semibold text-slate-700">
                  {readOnly ? (
                    h
                  ) : (
                    <input
                      value={h}
                      onChange={(e) => {
                        const next = [...headers];
                        next[hIdx] = e.target.value;
                        updateField('headers', next);
                      }}
                      className="w-full bg-transparent text-xs font-semibold text-slate-800 focus:outline-none"
                    />
                  )}
                </th>
              ))}
              {!readOnly && <th className="border border-slate-200 w-7" />}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rIdx) => (
              <tr key={rIdx} className="hover:bg-slate-50/70">
                {headers.map((_, cIdx) => (
                  <td key={cIdx} className="border border-slate-200 p-1.5 align-top">
                    {readOnly ? (
                      <span className="text-slate-800">{row[cIdx] || ''}</span>
                    ) : (
                      <input
                        value={row[cIdx] || ''}
                        onChange={(e) => {
                          const nextRows = rows.map((r, ri) =>
                            ri === rIdx
                              ? headers.map((__, ci) => (ci === cIdx ? e.target.value : r[ci] || ''))
                              : r
                          );
                          updateField('rows', nextRows);
                        }}
                        className="w-full bg-transparent text-xs text-slate-800 focus:outline-none"
                      />
                    )}
                  </td>
                ))}
                {!readOnly && (
                  <td className="border border-slate-200 p-1 text-center">
                    <button
                      type="button"
                      onClick={() => updateField('rows', rows.filter((_, i) => i !== rIdx))}
                      className="text-slate-400 hover:text-red-600"
                      title="Delete row"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {!readOnly && (
          <div className="flex items-center gap-2 text-[11px]">
            <button
              type="button"
              onClick={() => updateField('rows', [...rows, headers.map(() => '')])}
              className="px-2 py-1 rounded border border-slate-200 text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              + Add Row
            </button>
            <button
              type="button"
              onClick={() => {
                const colLabel = isMaterialComparison ? 'Property' : `Column ${headers.length + 1}`;
                updateField('headers', [...headers, colLabel]);
                updateField('rows', rows.map((r) => [...r, '']));
              }}
              className="px-2 py-1 rounded border border-slate-200 text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              + Add Column
            </button>
          </div>
        )}
      </div>
    );
  };

  const renderBody = () => {
    switch (block.type) {
      case 'text':
        return (
          <div className="space-y-1.5">
            {!readOnly ? (
              <>
                <div className="flex items-center gap-2">
                  <select
                    value={block.headingLevel ?? 2}
                    onChange={(e) =>
                      updateField('headingLevel', Number(e.target.value) as 0 | 1 | 2 | 3)
                    }
                    className="text-[11px] border border-slate-200 rounded px-1.5 py-0.5 bg-slate-50 text-slate-700"
                  >
                    <option value={0}>Body</option>
                    <option value={1}>H1</option>
                    <option value={2}>H2</option>
                    <option value={3}>H3</option>
                  </select>
                  <input
                    value={block.title || ''}
                    onChange={(e) => updateField('title', e.target.value)}
                    placeholder="Section heading..."
                    className="flex-1 text-sm font-semibold text-slate-900 bg-transparent border-b border-transparent focus:border-slate-300 focus:outline-none"
                  />
                </div>
                <textarea
                  value={block.text || ''}
                  onChange={(e) => updateField('text', e.target.value)}
                  rows={3}
                  placeholder="Write technical notes or documentation..."
                  className="w-full text-xs leading-relaxed text-slate-700 bg-slate-50/50 border border-slate-200 rounded p-2 focus:outline-none focus:border-blue-500"
                />
              </>
            ) : (
              <div>
                {block.title && (
                  <h4
                    className={
                      block.headingLevel === 1
                        ? 'text-base font-bold text-slate-900 mb-1'
                        : block.headingLevel === 3
                          ? 'text-xs font-semibold text-slate-900 mb-1'
                          : 'text-sm font-semibold text-slate-900 mb-1'
                    }
                  >
                    {block.title}
                  </h4>
                )}
                <p className="text-xs leading-relaxed text-slate-700 whitespace-pre-wrap">{block.text}</p>
              </div>
            )}
          </div>
        );

      case 'table':
        return renderTableGrid(false);

      case 'material_comparison':
        return renderTableGrid(true);

      case 'image': {
        const safeUrl = isSafeDataImageUrl(block.url) ? block.url! : toSafeHttpUrl(block.url);
        return (
          <div className="space-y-2">
            {!readOnly && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  value={block.url || ''}
                  onChange={(e) => updateField('url', e.target.value)}
                  placeholder="https://... or data:image/... URL"
                  className="text-xs border border-slate-200 rounded px-2 py-1 text-slate-800"
                />
                <input
                  value={block.sketchRole || ''}
                  onChange={(e) => updateField('sketchRole', e.target.value)}
                  placeholder="Role (e.g. Concept Form Study)"
                  className="text-xs border border-slate-200 rounded px-2 py-1 text-slate-800"
                />
              </div>
            )}
            {safeUrl ? (
              <img
                src={safeUrl}
                alt={block.alt || block.title || 'Concept image'}
                className="max-h-56 w-full object-contain rounded border border-slate-200 bg-slate-50"
              />
            ) : (
              <div className="h-24 rounded border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-xs text-slate-500">
                No valid image URL attached yet
              </div>
            )}
            <input
              value={block.caption || ''}
              disabled={readOnly}
              onChange={(e) => updateField('caption', e.target.value)}
              placeholder="Image caption..."
              className="w-full text-[11px] text-slate-600 bg-transparent focus:outline-none"
            />
          </div>
        );
      }

      case 'drawing':
        return (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <label className="block">
              <span className="text-[10px] text-slate-500 uppercase">Drawing No.</span>
              <input
                value={block.drawingNumber || ''}
                disabled={readOnly}
                onChange={(e) => updateField('drawingNumber', e.target.value)}
                className="mt-0.5 w-full font-mono-tabular border border-slate-200 rounded px-2 py-1"
              />
            </label>
            <label className="block">
              <span className="text-[10px] text-slate-500 uppercase">Scale</span>
              <input
                value={block.scale || ''}
                disabled={readOnly}
                onChange={(e) => updateField('scale', e.target.value)}
                className="mt-0.5 w-full font-mono-tabular border border-slate-200 rounded px-2 py-1"
              />
            </label>
            <label className="block">
              <span className="text-[10px] text-slate-500 uppercase">Projection</span>
              <select
                value={block.projection || 'Third Angle'}
                disabled={readOnly}
                onChange={(e) =>
                  updateField('projection', e.target.value as KnowledgeBlock['projection'])
                }
                className="mt-0.5 w-full border border-slate-200 rounded px-2 py-1 bg-white"
              >
                <option value="Third Angle">Third Angle</option>
                <option value="First Angle">First Angle</option>
                <option value="Isometric">Isometric</option>
                <option value="Schematic">Schematic</option>
              </select>
            </label>
            <label className="block">
              <span className="text-[10px] text-slate-500 uppercase">Sheet Ref</span>
              <input
                value={block.sheetRef || ''}
                disabled={readOnly}
                onChange={(e) => updateField('sheetRef', e.target.value)}
                className="mt-0.5 w-full border border-slate-200 rounded px-2 py-1"
              />
            </label>
            <textarea
              value={block.text || ''}
              disabled={readOnly}
              onChange={(e) => updateField('text', e.target.value)}
              rows={2}
              placeholder="Datum callouts, GD&T notes..."
              className="col-span-2 sm:col-span-4 border border-slate-200 rounded p-2 text-xs bg-slate-50"
            />
          </div>
        );

      case 'cad_ref':
        return (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
            <label className="block">
              <span className="text-[10px] text-slate-500 uppercase">Part Number</span>
              <input
                value={block.partNumber || ''}
                disabled={readOnly}
                onChange={(e) => updateField('partNumber', e.target.value)}
                className="mt-0.5 w-full font-mono-tabular border border-slate-200 rounded px-2 py-1"
              />
            </label>
            <label className="block">
              <span className="text-[10px] text-slate-500 uppercase">CAD Format</span>
              <input
                value={block.cadFormat || ''}
                disabled={readOnly}
                onChange={(e) => updateField('cadFormat', e.target.value)}
                className="mt-0.5 w-full border border-slate-200 rounded px-2 py-1"
              />
            </label>
            <label className="block">
              <span className="text-[10px] text-slate-500 uppercase">Revision</span>
              <input
                value={block.revision || ''}
                disabled={readOnly}
                onChange={(e) => updateField('revision', e.target.value)}
                className="mt-0.5 w-full font-mono-tabular border border-slate-200 rounded px-2 py-1"
              />
            </label>
            <label className="block col-span-2">
              <span className="text-[10px] text-slate-500 uppercase">Bounding Envelope</span>
              <input
                value={block.envelopeDims || ''}
                disabled={readOnly}
                onChange={(e) => updateField('envelopeDims', e.target.value)}
                className="mt-0.5 w-full font-mono-tabular border border-slate-200 rounded px-2 py-1"
              />
            </label>
            <label className="block">
              <span className="text-[10px] text-slate-500 uppercase">Mass Est.</span>
              <input
                value={block.massEstimate || ''}
                disabled={readOnly}
                onChange={(e) => updateField('massEstimate', e.target.value)}
                className="mt-0.5 w-full font-mono-tabular border border-slate-200 rounded px-2 py-1"
              />
            </label>
          </div>
        );

      case 'equation':
        return (
          <div className="space-y-2 text-xs">
            <input
              value={block.expression || ''}
              disabled={readOnly}
              onChange={(e) => updateField('expression', e.target.value)}
              placeholder="Symbolic equation..."
              className="w-full font-mono-tabular text-xs font-semibold bg-slate-900 text-slate-100 rounded px-2.5 py-2"
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                value={block.variables || ''}
                disabled={readOnly}
                onChange={(e) => updateField('variables', e.target.value)}
                placeholder="Variables & inputs..."
                className="sm:col-span-2 border border-slate-200 rounded px-2 py-1"
              />
              <div className="flex gap-1">
                <input
                  value={block.computedResult || ''}
                  disabled={readOnly}
                  onChange={(e) => updateField('computedResult', e.target.value)}
                  placeholder="Result"
                  className="w-1/2 font-mono-tabular border border-slate-200 rounded px-2 py-1"
                />
                <input
                  value={block.resultUnit || ''}
                  disabled={readOnly}
                  onChange={(e) => updateField('resultUnit', e.target.value)}
                  placeholder="Unit"
                  className="w-1/2 font-mono-tabular border border-slate-200 rounded px-2 py-1"
                />
              </div>
            </div>
          </div>
        );

      case 'chart':
        return (
          <div className="space-y-2">
            {!readOnly && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <select
                  value={block.chartKind || 'bar'}
                  onChange={(e) =>
                    updateField('chartKind', e.target.value as KnowledgeBlock['chartKind'])
                  }
                  className="border border-slate-200 rounded px-2 py-1 bg-white"
                >
                  <option value="bar">Bar Chart</option>
                  <option value="line">Trend Series</option>
                  <option value="radar">Radar Profile</option>
                  <option value="system_diagram">System Diagram</option>
                  <option value="mind_map">Mind Map</option>
                </select>
                {(block.chartKind !== 'system_diagram' && block.chartKind !== 'mind_map') && (
                  <>
                    <input
                      value={(block.chartLabels || []).join(', ')}
                      onChange={(e) =>
                        updateField(
                          'chartLabels',
                          e.target.value.split(',').map((s) => s.trim())
                        )
                      }
                      placeholder="Labels (comma-separated)"
                      className="flex-1 border border-slate-200 rounded px-2 py-1"
                    />
                    <input
                      value={(block.chartValues || []).join(', ')}
                      onChange={(e) =>
                        updateField(
                          'chartValues',
                          e.target.value.split(',').map((s) => Number(s.trim()) || 0)
                        )
                      }
                      placeholder="Values (comma-separated)"
                      className="w-40 font-mono-tabular border border-slate-200 rounded px-2 py-1"
                    />
                    <input
                      value={block.chartUnit || ''}
                      onChange={(e) => updateField('chartUnit', e.target.value)}
                      placeholder="Unit"
                      className="w-16 border border-slate-200 rounded px-2 py-1"
                    />
                  </>
                )}
              </div>
            )}
            {renderSvgChart()}
          </div>
        );

      case 'component_spec':
        return (
          <div className="space-y-2 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <input
                value={block.componentCode || ''}
                disabled={readOnly}
                onChange={(e) => updateField('componentCode', e.target.value)}
                placeholder="Code"
                className="font-mono-tabular border border-slate-200 rounded px-2 py-1"
              />
              <input
                value={block.subsystem || ''}
                disabled={readOnly}
                onChange={(e) => updateField('subsystem', e.target.value)}
                placeholder="Subsystem"
                className="border border-slate-200 rounded px-2 py-1"
              />
              <input
                value={block.materialName || ''}
                disabled={readOnly}
                onChange={(e) => updateField('materialName', e.target.value)}
                placeholder="Material"
                className="border border-slate-200 rounded px-2 py-1"
              />
              <select
                value={block.componentStatus || 'Concept'}
                disabled={readOnly}
                onChange={(e) =>
                  updateField('componentStatus', e.target.value as KnowledgeBlock['componentStatus'])
                }
                className="border border-slate-200 rounded px-2 py-1 bg-white"
              >
                <option value="Concept">Concept</option>
                <option value="Prototype">Prototype</option>
                <option value="Production">Production</option>
                <option value="Obsolete">Obsolete</option>
              </select>
            </div>
            <input
              value={block.dimensions || ''}
              disabled={readOnly}
              onChange={(e) => updateField('dimensions', e.target.value)}
              placeholder="Dimensions / tolerances"
              className="w-full font-mono-tabular border border-slate-200 rounded px-2 py-1"
            />
            <textarea
              value={block.text || ''}
              disabled={readOnly}
              onChange={(e) => updateField('text', e.target.value)}
              rows={2}
              className="w-full border border-slate-200 rounded p-2 bg-slate-50"
            />
          </div>
        );

      case 'requirement':
        return (
          <div className="space-y-2 text-xs">
            <div className="grid grid-cols-3 gap-2">
              <input
                value={block.reqId || ''}
                disabled={readOnly}
                onChange={(e) => updateField('reqId', e.target.value)}
                placeholder="REQ-ID"
                className="font-mono-tabular font-semibold border border-slate-200 rounded px-2 py-1"
              />
              <select
                value={block.priority || 'Mandatory'}
                disabled={readOnly}
                onChange={(e) =>
                  updateField('priority', e.target.value as KnowledgeBlock['priority'])
                }
                className="border border-slate-200 rounded px-2 py-1 bg-white"
              >
                <option value="Mandatory">Mandatory</option>
                <option value="Recommended">Recommended</option>
                <option value="Optional">Optional</option>
              </select>
              <select
                value={block.verificationMethod || 'Test'}
                disabled={readOnly}
                onChange={(e) =>
                  updateField(
                    'verificationMethod',
                    e.target.value as KnowledgeBlock['verificationMethod']
                  )
                }
                className="border border-slate-200 rounded px-2 py-1 bg-white"
              >
                <option value="Test">Test</option>
                <option value="Inspection">Inspection</option>
                <option value="Analysis">Analysis</option>
                <option value="Demonstration">Demonstration</option>
              </select>
            </div>
            <textarea
              value={block.statement || ''}
              disabled={readOnly}
              onChange={(e) => updateField('statement', e.target.value)}
              rows={2}
              placeholder="The system shall..."
              className="w-full border border-slate-200 rounded p-2 bg-slate-50"
            />
          </div>
        );

      case 'design_lock':
        return (
          <div className="space-y-2 text-xs bg-slate-50 border border-slate-200 rounded p-2.5">
            <div className="flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-slate-700 shrink-0" />
              <input
                value={block.lockElement || ''}
                disabled={readOnly}
                onChange={(e) => updateField('lockElement', e.target.value)}
                placeholder="Locked element or interface..."
                className="flex-1 font-semibold border border-slate-200 bg-white rounded px-2 py-1"
              />
              <select
                value={block.lockStatus || 'LOCKED'}
                disabled={readOnly}
                onChange={(e) =>
                  updateField('lockStatus', e.target.value as KnowledgeBlock['lockStatus'])
                }
                className="border border-slate-200 rounded px-2 py-1 bg-white font-mono-tabular"
              >
                <option value="LOCKED">LOCKED</option>
                <option value="APPROVED">APPROVED</option>
                <option value="CHANGE">CHANGE</option>
                <option value="EXPERIMENTAL">EXPERIMENTAL</option>
              </select>
            </div>
            <textarea
              value={block.lockRationale || ''}
              disabled={readOnly}
              onChange={(e) => updateField('lockRationale', e.target.value)}
              rows={2}
              placeholder="Lock rationale and approval authority..."
              className="w-full border border-slate-200 bg-white rounded p-2"
            />
          </div>
        );

      case 'verification_checklist': {
        const items = block.checklistItems || [];
        return (
          <div className="space-y-1.5 text-xs">
            {items.map((item) => (
              <div key={item.id} className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={readOnly}
                  onClick={() =>
                    updateField(
                      'checklistItems',
                      items.map((x) => (x.id === item.id ? { ...x, checked: !x.checked } : x))
                    )
                  }
                  className="text-slate-700 shrink-0"
                >
                  {item.checked ? (
                    <CheckSquare className="w-4 h-4 text-emerald-700" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400" />
                  )}
                </button>
                <input
                  value={item.text}
                  disabled={readOnly}
                  onChange={(e) =>
                    updateField(
                      'checklistItems',
                      items.map((x) => (x.id === item.id ? { ...x, text: e.target.value } : x))
                    )
                  }
                  className={`flex-1 bg-transparent border-b border-transparent focus:border-slate-300 focus:outline-none ${
                    item.checked ? 'line-through text-slate-400' : 'text-slate-800'
                  }`}
                />
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() =>
                      updateField(
                        'checklistItems',
                        items.filter((x) => x.id !== item.id)
                      )
                    }
                    className="text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
            {!readOnly && (
              <button
                type="button"
                onClick={() =>
                  updateField('checklistItems', [
                    ...items,
                    { id: generateId('chk'), text: 'New verification step', checked: false, method: 'Inspection' },
                  ])
                }
                className="inline-flex items-center gap-1 text-[11px] text-slate-600 hover:text-slate-900 pt-1"
              >
                <Plus className="w-3 h-3" /> Add Check
              </button>
            )}
          </div>
        );
      }

      case 'design_decision':
        return (
          <div className="space-y-2 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                value={block.decisionId || ''}
                disabled={readOnly}
                onChange={(e) => updateField('decisionId', e.target.value)}
                placeholder="DEC-ID"
                className="font-mono-tabular border border-slate-200 rounded px-2 py-1"
              />
              <input
                value={block.selectedOption || ''}
                disabled={readOnly}
                onChange={(e) => updateField('selectedOption', e.target.value)}
                placeholder="Selected Option"
                className="sm:col-span-2 font-semibold border border-slate-200 rounded px-2 py-1"
              />
            </div>
            <textarea
              value={block.problem || ''}
              disabled={readOnly}
              onChange={(e) => updateField('problem', e.target.value)}
              rows={2}
              placeholder="Problem & trade-off context..."
              className="w-full border border-slate-200 rounded p-2 bg-slate-50"
            />
            <textarea
              value={block.reasoning || ''}
              disabled={readOnly}
              onChange={(e) => updateField('reasoning', e.target.value)}
              rows={2}
              placeholder="Decision reasoning..."
              className="w-full border border-slate-200 rounded p-2"
            />
          </div>
        );

      case 'prototype_record':
        return (
          <div className="space-y-2 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <input
                value={block.prototypeCode || ''}
                disabled={readOnly}
                onChange={(e) => updateField('prototypeCode', e.target.value)}
                placeholder="PRT Code"
                className="font-mono-tabular border border-slate-200 rounded px-2 py-1"
              />
              <input
                value={block.prototypeVersion || ''}
                disabled={readOnly}
                onChange={(e) => updateField('prototypeVersion', e.target.value)}
                placeholder="Version"
                className="font-mono-tabular border border-slate-200 rounded px-2 py-1"
              />
              <select
                value={block.buildStage || 'Engineering Prototype'}
                disabled={readOnly}
                onChange={(e) =>
                  updateField('buildStage', e.target.value as KnowledgeBlock['buildStage'])
                }
                className="border border-slate-200 rounded px-2 py-1 bg-white"
              >
                <option value="Concept Mockup">Concept Mockup</option>
                <option value="Engineering Prototype">Engineering Prototype</option>
                <option value="Pre-Production">Pre-Production</option>
                <option value="Validation Unit">Validation Unit</option>
              </select>
              <select
                value={block.prototypeStatus || 'Testing'}
                disabled={readOnly}
                onChange={(e) =>
                  updateField('prototypeStatus', e.target.value as KnowledgeBlock['prototypeStatus'])
                }
                className="border border-slate-200 rounded px-2 py-1 bg-white"
              >
                <option value="Planned">Planned</option>
                <option value="In Build">In Build</option>
                <option value="Testing">Testing</option>
                <option value="Evaluated">Evaluated</option>
                <option value="Archived">Archived</option>
              </select>
            </div>
            <input
              value={block.materialsUsed || ''}
              disabled={readOnly}
              onChange={(e) => updateField('materialsUsed', e.target.value)}
              placeholder="Materials used..."
              className="w-full border border-slate-200 rounded px-2 py-1"
            />
            <textarea
              value={block.observations || ''}
              disabled={readOnly}
              onChange={(e) => updateField('observations', e.target.value)}
              rows={2}
              placeholder="Bench test observations..."
              className="w-full border border-slate-200 rounded p-2 bg-slate-50"
            />
          </div>
        );

      case 'simulation':
        return renderSimulationOutput();

      case 'research_reference':
        return (
          <div className="space-y-1.5 text-xs">
            <input
              value={block.citation || ''}
              disabled={readOnly}
              onChange={(e) => updateField('citation', e.target.value)}
              placeholder="Citation / Standard / Paper..."
              className="w-full font-semibold border border-slate-200 rounded px-2 py-1"
            />
            <textarea
              value={block.excerpt || ''}
              disabled={readOnly}
              onChange={(e) => updateField('excerpt', e.target.value)}
              rows={2}
              placeholder="Key excerpt..."
              className="w-full border border-slate-200 rounded p-2 bg-slate-50 italic"
            />
            <input
              value={block.relevance || ''}
              disabled={readOnly}
              onChange={(e) => updateField('relevance', e.target.value)}
              placeholder="Relevance to design..."
              className="w-full border border-slate-200 rounded px-2 py-1"
            />
          </div>
        );

      case 'html_prototype':
        return (
          <div className="space-y-2">
            {Array.isArray(block.slides) && block.slides.length > 0 && (
              <div className="space-y-2">
                {block.slides.map((slide, sIdx) => (
                  <div key={sIdx} className="border border-slate-200 rounded bg-slate-50 p-2.5 text-xs">
                    <div className="font-semibold text-slate-900 mb-1">
                      Slide {sIdx + 1}: {slide.title}
                    </div>
                    <ul className="list-disc pl-4 space-y-0.5 text-slate-700">
                      {slide.bullets.map((b, bi) => (
                        <li key={bi}>{b}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
            <div className="flex items-center justify-between border border-slate-200 rounded-t bg-slate-50 px-2.5 py-1 text-[11px]">
              <span className="font-mono-tabular text-slate-600 uppercase">Sandboxed Preview</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setHtmlViewMode('live')}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded ${
                    htmlViewMode === 'live' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <Eye className="w-3 h-3" /> Live
                </button>
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => setHtmlViewMode('code')}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded ${
                      htmlViewMode === 'code' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <Code2 className="w-3 h-3" /> HTML
                  </button>
                )}
              </div>
            </div>
            {htmlViewMode === 'live' ? (
              <iframe
                title={block.title || 'Embedded HTML Prototype'}
                sandbox="allow-scripts"
                srcDoc={`<!doctype html><html><body style="margin:0;padding:4px;font-family:Inter,system-ui,sans-serif;">${
                  block.htmlContent || ''
                }</body></html>`}
                className="w-full h-44 border border-t-0 border-slate-200 rounded-b bg-white"
              />
            ) : (
              <textarea
                value={block.htmlContent || ''}
                onChange={(e) => updateField('htmlContent', e.target.value)}
                rows={7}
                className="w-full font-mono text-[11px] border border-t-0 border-slate-200 rounded-b p-2 bg-slate-950 text-slate-100"
              />
            )}
          </div>
        );

      default:
        return null;
    }
  };

  const canSyncToDb =
    onSyncToProjectDb &&
    (block.type === 'component_spec' ||
      block.type === 'design_decision' ||
      block.type === 'prototype_record');

  return (
    <div className="group rounded-md border border-slate-200 bg-white hover:border-slate-300 transition-colors">
      {/* Compact Header Row */}
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 border-b border-slate-100 bg-slate-50/70">
        <div className="flex items-center gap-2 min-w-0">
          {onToggleSelectForExport && (
            <input
              type="checkbox"
              checked={isSelectedForExport}
              onChange={() => onToggleSelectForExport(block.id)}
              title="Select block for Specification conversion"
              className="rounded border-slate-300 text-slate-900"
            />
          )}
          <span className="text-[10px] font-mono-tabular font-semibold uppercase tracking-wider text-slate-500 whitespace-nowrap">
            {typeLabel}
          </span>
          {!readOnly && block.type !== 'text' && (
            <input
              value={block.title || ''}
              onChange={(e) => updateField('title', e.target.value)}
              placeholder="Block title..."
              className="text-xs font-semibold text-slate-900 bg-transparent border-b border-transparent focus:border-slate-300 focus:outline-none min-w-0 truncate"
            />
          )}
          {readOnly && block.title && block.type !== 'text' && (
            <span className="text-xs font-semibold text-slate-900 truncate">{block.title}</span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {block.proposed && (
            <span
              className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-700 mr-1"
              title={block.proposedReason || 'AI-proposed item pending confirmation'}
            >
              <ShieldAlert className="w-3 h-3" />
              <span>AI Proposed</span>
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => updateField('proposed', false)}
                  className="ml-0.5 text-emerald-700 hover:underline font-semibold"
                  title="Confirm and accept value"
                >
                  <Check className="w-3 h-3" />
                </button>
              )}
            </span>
          )}

          {!readOnly && canSyncToDb && (
            <button
              type="button"
              onClick={() => onSyncToProjectDb!(block)}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-medium text-blue-700 hover:bg-blue-50 rounded whitespace-nowrap"
              title="Save record to Phase 3 Unified Project Database"
            >
              <Database className="w-3 h-3" />
              <span>Sync DB</span>
            </button>
          )}

          {!readOnly && (
            <div className="flex items-center gap-0.5 opacity-80 group-hover:opacity-100">
              <button
                type="button"
                disabled={index === 0}
                onClick={() => onMoveVertical(-1)}
                className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30"
                title="Move up"
              >
                <ArrowUp className="w-3 h-3" />
              </button>
              <button
                type="button"
                disabled={index >= totalInColumn - 1}
                onClick={() => onMoveVertical(1)}
                className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30"
                title="Move down"
              >
                <ArrowDown className="w-3 h-3" />
              </button>
              {otherColumns.length > 0 && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowMoveMenu((v) => !v)}
                    className="p-1 text-slate-500 hover:text-slate-900"
                    title="Move to another column"
                  >
                    <ArrowRightLeft className="w-3 h-3" />
                  </button>
                  {showMoveMenu && (
                    <div className="absolute right-0 top-6 z-20 w-44 rounded border border-slate-200 bg-white shadow-md py-1 text-xs">
                      <div className="px-2.5 py-1 text-[10px] font-semibold uppercase text-slate-400">
                        Move to column
                      </div>
                      {otherColumns.map((col) => (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() => {
                            onMoveToColumn(col.id);
                            setShowMoveMenu(false);
                          }}
                          className="w-full text-left px-2.5 py-1 hover:bg-slate-50 text-slate-700 truncate"
                        >
                          {col.title}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
              <button
                type="button"
                onClick={onDuplicate}
                className="p-1 text-slate-500 hover:text-slate-900"
                title="Duplicate block"
              >
                <Copy className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={onDelete}
                className="p-1 text-slate-400 hover:text-red-600"
                title="Remove block"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Block Body */}
      <div className="p-3">{renderBody()}</div>
    </div>
  );
};
