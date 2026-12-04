import React from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  MeasurementSystem,
  SpecBlock,
  SpecBlockType,
} from '../types/spec';
import { generateId } from '../data/defaultSpecData';

export const BLOCK_TYPE_LABELS: Array<{ type: SpecBlockType; label: string }> = [
  { type: 'paragraph', label: 'Paragraph' },
  { type: 'heading', label: 'Heading' },
  { type: 'requirement', label: 'Requirement' },
  { type: 'table', label: 'Table' },
  { type: 'image', label: 'Image' },
  { type: 'drawing', label: 'Drawing' },
  { type: 'dimension', label: 'Dimension' },
  { type: 'material', label: 'Material' },
  { type: 'formula', label: 'Formula' },
  { type: 'note', label: 'Note' },
  { type: 'checklist', label: 'Checklist' },
  { type: 'page_break', label: 'Page Break' },
];

export function createDefaultBlock(
  type: SpecBlockType,
  measurementSystem: MeasurementSystem = 'Metric'
): SpecBlock {
  const id = generateId('blk');
  switch (type) {
    case 'heading':
      return { id, type: 'heading', level: 2, text: 'Technical Heading' };
    case 'paragraph':
      return { id, type: 'paragraph', text: '' };
    case 'requirement':
      return {
        id,
        type: 'requirement',
        reqId: `REQ-${Math.floor(100 + Math.random() * 900)}`,
        title: 'Functional Requirement',
        statement: '',
        priority: 'Mandatory',
        verificationMethod: 'Test',
      };
    case 'table':
      return {
        id,
        type: 'table',
        caption: 'Specification Matrix',
        headers: ['Parameter', 'Target Value', 'Verification Method'],
        rows: [['', '', '']],
      };
    case 'image':
      return {
        id,
        type: 'image',
        caption: 'Reference Figure',
        url: '',
        alt: 'Technical figure',
      };
    case 'drawing':
      return {
        id,
        type: 'drawing',
        drawingNumber: 'DWG-001',
        title: 'Assembly General Arrangement',
        scale: '1:1',
        projection: 'Third Angle',
        sheetRef: 'Sheet 1',
        notes: '',
      };
    case 'dimension':
      return {
        id,
        type: 'dimension',
        parameter: 'Overall Length',
        nominal: '',
        tolerance: measurementSystem === 'Metric' ? '± 0.5' : '± 0.02',
        unit: measurementSystem === 'Metric' ? 'mm' : 'in',
        measurementSystem,
        notes: '',
      };
    case 'material':
      return {
        id,
        type: 'material',
        materialName: '',
        specificationGrade: '',
        finish: '',
        properties: '',
        supplierOrStandard: '',
      };
    case 'formula':
      return {
        id,
        type: 'formula',
        label: 'Engineering Calculation',
        expression: '',
        variables: '',
        resultUnit: '',
      };
    case 'note':
      return { id, type: 'note', noteKind: 'General', text: '' };
    case 'checklist':
      return {
        id,
        type: 'checklist',
        title: 'Verification Checklist',
        items: [{ id: generateId('chk'), text: '', checked: false }],
      };
    case 'page_break':
      return { id, type: 'page_break', label: 'Manual Page Break' };
  }
}

interface SpecBlockEditorProps {
  block: SpecBlock;
  index: number;
  total: number;
  onChange: (next: SpecBlock) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onMove: (dir: -1 | 1) => void;
}

export function SpecBlockEditor({
  block,
  index,
  total,
  onChange,
  onDuplicate,
  onDelete,
  onMove,
}: SpecBlockEditorProps) {
  const typeLabel =
    BLOCK_TYPE_LABELS.find((b) => b.type === block.type)?.label || block.type;

  const handleImageFile = (
    e: React.ChangeEvent<HTMLInputElement>,
    applyUrl: (dataUrl: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 750_000) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        applyUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      className={`rounded-lg border p-3 space-y-2.5 transition-colors ${
        block.proposed
          ? 'bg-amber-50/50 border-amber-300'
          : 'bg-white border-slate-200'
      }`}
    >
      {/* Block Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10.5px] font-mono-tabular font-semibold text-slate-700 uppercase">
            {typeLabel}
          </span>
          {block.proposed && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 border border-amber-300 text-[10.5px] font-semibold text-amber-900">
              <AlertTriangle className="w-3 h-3" />
              AI Proposed — Confirm before release
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {block.proposed && (
            <>
              <button
                type="button"
                onClick={() => onChange({ ...block, proposed: false, proposedReason: undefined })}
                title="Confirm AI-proposed values"
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-[10.5px] font-semibold cursor-pointer"
              >
                <Check className="w-3 h-3" />
                Confirm
              </button>
              <button
                type="button"
                onClick={onDelete}
                title="Reject and remove proposed block"
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white border border-rose-300 text-rose-700 hover:bg-rose-50 text-[10.5px] font-semibold cursor-pointer"
              >
                <X className="w-3 h-3" />
                Reject
              </button>
            </>
          )}
          <button
            type="button"
            disabled={index === 0}
            onClick={() => onMove(-1)}
            title="Move up"
            className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={index >= total - 1}
            onClick={() => onMove(1)}
            title="Move down"
            className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onDuplicate}
            title="Duplicate block"
            className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            title="Delete block"
            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Block Fields by Type */}
      {block.type === 'heading' && (
        <div className="flex items-center gap-2">
          <select
            value={block.level}
            onChange={(e) =>
              onChange({ ...block, level: Number(e.target.value) as 1 | 2 | 3 })
            }
            className="px-2 py-1.5 rounded border border-slate-300 text-xs bg-white"
          >
            <option value={1}>H1</option>
            <option value={2}>H2</option>
            <option value={3}>H3</option>
          </select>
          <input
            type="text"
            value={block.text}
            onChange={(e) => onChange({ ...block, text: e.target.value })}
            placeholder="Heading text..."
            className="flex-1 px-2.5 py-1.5 rounded border border-slate-300 text-xs font-semibold text-slate-900"
          />
        </div>
      )}

      {block.type === 'paragraph' && (
        <textarea
          rows={3}
          value={block.text}
          onChange={(e) => onChange({ ...block, text: e.target.value })}
          placeholder="Write technical prose, operational context, or descriptive specification text..."
          className="w-full px-2.5 py-2 rounded border border-slate-300 text-xs text-slate-800 leading-relaxed focus:outline-none focus:border-slate-900"
        />
      )}

      {block.type === 'requirement' && (
        <div className="space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input
              type="text"
              value={block.reqId}
              onChange={(e) => onChange({ ...block, reqId: e.target.value })}
              placeholder="REQ-3.1-01"
              className="px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono-tabular"
            />
            <input
              type="text"
              value={block.title}
              onChange={(e) => onChange({ ...block, title: e.target.value })}
              placeholder="Requirement title"
              className="sm:col-span-3 px-2.5 py-1.5 rounded border border-slate-300 text-xs font-medium"
            />
          </div>
          <textarea
            rows={2}
            value={block.statement}
            onChange={(e) => onChange({ ...block, statement: e.target.value })}
            placeholder="The system shall..."
            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs text-slate-800"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={block.priority}
              onChange={(e) =>
                onChange({
                  ...block,
                  priority: e.target.value as 'Mandatory' | 'Recommended' | 'Optional',
                })
              }
              className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
            >
              <option value="Mandatory">Mandatory (Shall)</option>
              <option value="Recommended">Recommended (Should)</option>
              <option value="Optional">Optional (May)</option>
            </select>
            <select
              value={block.verificationMethod}
              onChange={(e) =>
                onChange({
                  ...block,
                  verificationMethod: e.target.value as
                    | 'Inspection'
                    | 'Analysis'
                    | 'Demonstration'
                    | 'Test',
                })
              }
              className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
            >
              <option value="Test">Method: Test</option>
              <option value="Inspection">Method: Inspection</option>
              <option value="Analysis">Method: Analysis</option>
              <option value="Demonstration">Method: Demonstration</option>
            </select>
          </div>
        </div>
      )}

      {block.type === 'table' && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={block.caption}
              onChange={(e) => onChange({ ...block, caption: e.target.value })}
              placeholder="Table caption..."
              className="flex-1 px-2.5 py-1.5 rounded border border-slate-300 text-xs font-medium"
            />
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...block,
                  headers: [...block.headers, `Col ${block.headers.length + 1}`],
                  rows: block.rows.map((r) => [...r, '']),
                })
              }
              className="px-2 py-1 rounded border border-slate-300 bg-slate-50 text-[11px] font-medium hover:bg-slate-100 cursor-pointer"
            >
              + Column
            </button>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...block,
                  rows: [...block.rows, block.headers.map(() => '')],
                })
              }
              className="px-2 py-1 rounded border border-slate-300 bg-slate-50 text-[11px] font-medium hover:bg-slate-100 cursor-pointer"
            >
              + Row
            </button>
          </div>
          <div className="overflow-x-auto border border-slate-200 rounded">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50">
                  {block.headers.map((h, cIdx) => (
                    <th key={cIdx} className="border border-slate-200 p-1">
                      <input
                        type="text"
                        value={h}
                        onChange={(e) => {
                          const next = [...block.headers];
                          next[cIdx] = e.target.value;
                          onChange({ ...block, headers: next });
                        }}
                        className="w-full bg-transparent px-1 py-0.5 font-semibold text-slate-900 outline-none"
                      />
                    </th>
                  ))}
                  <th className="w-8 border border-slate-200" />
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, rIdx) => (
                  <tr key={rIdx}>
                    {block.headers.map((_, cIdx) => (
                      <td key={cIdx} className="border border-slate-200 p-1">
                        <input
                          type="text"
                          value={row[cIdx] || ''}
                          onChange={(e) => {
                            const nextRows = block.rows.map((r, ri) =>
                              ri === rIdx
                                ? block.headers.map((__, ci) =>
                                    ci === cIdx ? e.target.value : r[ci] || ''
                                  )
                                : r
                            );
                            onChange({ ...block, rows: nextRows });
                          }}
                          className="w-full bg-transparent px-1 py-0.5 text-slate-700 outline-none"
                        />
                      </td>
                    ))}
                    <td className="border border-slate-200 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            ...block,
                            rows: block.rows.filter((_, idx) => idx !== rIdx),
                          })
                        }
                        className="text-slate-400 hover:text-rose-600 p-0.5 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {block.type === 'image' && (
        <div className="space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={block.caption}
              onChange={(e) => onChange({ ...block, caption: e.target.value })}
              placeholder="Figure caption"
              className="px-2.5 py-1.5 rounded border border-slate-300 text-xs"
            />
            <input
              type="url"
              value={block.url.startsWith('data:') ? '' : block.url}
              onChange={(e) => onChange({ ...block, url: e.target.value })}
              placeholder="Image URL (https://...) or upload below"
              className="px-2.5 py-1.5 rounded border border-slate-300 text-xs"
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <input
              type="file"
              accept="image/*"
              onChange={(e) =>
                handleImageFile(e, (url) => onChange({ ...block, url }))
              }
              className="text-[11px] text-slate-600"
            />
            {block.url && (
              <button
                type="button"
                onClick={() => onChange({ ...block, url: '' })}
                className="text-[11px] text-rose-600 hover:underline cursor-pointer"
              >
                Clear image
              </button>
            )}
          </div>
        </div>
      )}

      {block.type === 'drawing' && (
        <div className="space-y-2">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <input
              type="text"
              value={block.drawingNumber}
              onChange={(e) => onChange({ ...block, drawingNumber: e.target.value })}
              placeholder="Drawing #"
              className="px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono-tabular"
            />
            <input
              type="text"
              value={block.title}
              onChange={(e) => onChange({ ...block, title: e.target.value })}
              placeholder="Drawing Title"
              className="sm:col-span-2 px-2.5 py-1.5 rounded border border-slate-300 text-xs"
            />
            <input
              type="text"
              value={block.scale}
              onChange={(e) => onChange({ ...block, scale: e.target.value })}
              placeholder="Scale (1:1)"
              className="px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono-tabular"
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <select
              value={block.projection}
              onChange={(e) =>
                onChange({
                  ...block,
                  projection: e.target.value as
                    | 'Third Angle'
                    | 'First Angle'
                    | 'Isometric'
                    | 'Schematic',
                })
              }
              className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
            >
              <option value="Third Angle">Third Angle</option>
              <option value="First Angle">First Angle</option>
              <option value="Isometric">Isometric</option>
              <option value="Schematic">Schematic</option>
            </select>
            <input
              type="text"
              value={block.sheetRef}
              onChange={(e) => onChange({ ...block, sheetRef: e.target.value })}
              placeholder="Sheet Ref"
              className="px-2.5 py-1.5 rounded border border-slate-300 text-xs"
            />
            <input
              type="file"
              accept="image/*"
              onChange={(e) =>
                handleImageFile(e, (imageUrl) => onChange({ ...block, imageUrl }))
              }
              className="text-[11px] text-slate-600"
            />
          </div>
          <textarea
            rows={2}
            value={block.notes}
            onChange={(e) => onChange({ ...block, notes: e.target.value })}
            placeholder="Drawing callouts, datum references, and tolerances..."
            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
          />
        </div>
      )}

      {block.type === 'dimension' && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <input
            type="text"
            value={block.parameter}
            onChange={(e) => onChange({ ...block, parameter: e.target.value })}
            placeholder="Parameter (e.g. Width)"
            className="col-span-2 px-2.5 py-1.5 rounded border border-slate-300 text-xs font-medium"
          />
          <input
            type="text"
            value={block.nominal}
            onChange={(e) => onChange({ ...block, nominal: e.target.value })}
            placeholder="Nominal"
            className="px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono-tabular"
          />
          <input
            type="text"
            value={block.tolerance}
            onChange={(e) => onChange({ ...block, tolerance: e.target.value })}
            placeholder="Tolerance (±)"
            className="px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono-tabular"
          />
          <input
            type="text"
            value={block.unit}
            onChange={(e) => onChange({ ...block, unit: e.target.value })}
            placeholder="Unit (mm/in)"
            className="px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono-tabular"
          />
          <input
            type="text"
            value={block.notes || ''}
            onChange={(e) => onChange({ ...block, notes: e.target.value })}
            placeholder="Measurement condition / note"
            className="col-span-2 sm:col-span-4 px-2.5 py-1.5 rounded border border-slate-300 text-xs"
          />
          <select
            value={block.measurementSystem}
            onChange={(e) =>
              onChange({
                ...block,
                measurementSystem: e.target.value as MeasurementSystem,
              })
            }
            className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
          >
            <option value="Metric">Metric</option>
            <option value="Imperial">Imperial</option>
          </select>
        </div>
      )}

      {block.type === 'material' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            type="text"
            value={block.materialName}
            onChange={(e) => onChange({ ...block, materialName: e.target.value })}
            placeholder="Material name (e.g., 6061-T6 Aluminum)"
            className="px-2.5 py-1.5 rounded border border-slate-300 text-xs font-medium"
          />
          <input
            type="text"
            value={block.specificationGrade}
            onChange={(e) => onChange({ ...block, specificationGrade: e.target.value })}
            placeholder="Grade / Spec (e.g., ASTM B209)"
            className="px-2.5 py-1.5 rounded border border-slate-300 text-xs"
          />
          <input
            type="text"
            value={block.finish}
            onChange={(e) => onChange({ ...block, finish: e.target.value })}
            placeholder="Surface finish / Color"
            className="px-2.5 py-1.5 rounded border border-slate-300 text-xs"
          />
          <input
            type="text"
            value={block.supplierOrStandard || ''}
            onChange={(e) => onChange({ ...block, supplierOrStandard: e.target.value })}
            placeholder="Reference standard / Supplier"
            className="px-2.5 py-1.5 rounded border border-slate-300 text-xs"
          />
          <input
            type="text"
            value={block.properties}
            onChange={(e) => onChange({ ...block, properties: e.target.value })}
            placeholder="Key properties (density, hardness, tensile strength...)"
            className="sm:col-span-2 px-2.5 py-1.5 rounded border border-slate-300 text-xs"
          />
        </div>
      )}

      {block.type === 'formula' && (
        <div className="space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={block.label}
              onChange={(e) => onChange({ ...block, label: e.target.value })}
              placeholder="Formula label"
              className="sm:col-span-2 px-2.5 py-1.5 rounded border border-slate-300 text-xs font-medium"
            />
            <input
              type="text"
              value={block.resultUnit}
              onChange={(e) => onChange({ ...block, resultUnit: e.target.value })}
              placeholder="Result unit"
              className="px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono-tabular"
            />
          </div>
          <input
            type="text"
            value={block.expression}
            onChange={(e) => onChange({ ...block, expression: e.target.value })}
            placeholder="Expression (e.g. σ = F / A)"
            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono-tabular"
          />
          <input
            type="text"
            value={block.variables}
            onChange={(e) => onChange({ ...block, variables: e.target.value })}
            placeholder="Variable definitions"
            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
          />
        </div>
      )}

      {block.type === 'note' && (
        <div className="space-y-2">
          <select
            value={block.noteKind}
            onChange={(e) =>
              onChange({
                ...block,
                noteKind: e.target.value as
                  | 'General'
                  | 'Caution'
                  | 'Warning'
                  | 'Design Rationale',
              })
            }
            className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
          >
            <option value="General">General Note</option>
            <option value="Design Rationale">Design Rationale</option>
            <option value="Caution">Caution</option>
            <option value="Warning">Warning</option>
          </select>
          <textarea
            rows={2}
            value={block.text}
            onChange={(e) => onChange({ ...block, text: e.target.value })}
            placeholder="Note text..."
            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
          />
        </div>
      )}

      {block.type === 'checklist' && (
        <div className="space-y-2">
          <input
            type="text"
            value={block.title}
            onChange={(e) => onChange({ ...block, title: e.target.value })}
            placeholder="Checklist title"
            className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs font-medium"
          />
          <div className="space-y-1.5">
            {block.items.map((item, itemIdx) => (
              <div key={item.id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={(e) =>
                    onChange({
                      ...block,
                      items: block.items.map((it, idx) =>
                        idx === itemIdx ? { ...it, checked: e.target.checked } : it
                      ),
                    })
                  }
                />
                <input
                  type="text"
                  value={item.text}
                  onChange={(e) =>
                    onChange({
                      ...block,
                      items: block.items.map((it, idx) =>
                        idx === itemIdx ? { ...it, text: e.target.value } : it
                      ),
                    })
                  }
                  placeholder="Checklist verification item..."
                  className="flex-1 px-2 py-1 rounded border border-slate-200 text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...block,
                      items: block.items.filter((_, idx) => idx !== itemIdx),
                    })
                  }
                  className="text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...block,
                  items: [
                    ...block.items,
                    { id: generateId('chk'), text: '', checked: false },
                  ],
                })
              }
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
            >
              <Plus className="w-3 h-3" /> Add Item
            </button>
          </div>
        </div>
      )}

      {block.type === 'page_break' && (
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">Forces a new page in preview and export.</span>
          <input
            type="text"
            value={block.label || ''}
            onChange={(e) => onChange({ ...block, label: e.target.value })}
            placeholder="Optional label"
            className="flex-1 px-2 py-1 rounded border border-slate-200 text-xs"
          />
        </div>
      )}
    </div>
  );
}
