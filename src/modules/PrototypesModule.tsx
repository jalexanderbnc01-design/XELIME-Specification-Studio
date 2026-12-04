import { Layers, Plus, Trash2 } from 'lucide-react';
import { useStudio } from '../store/StudioContext';
import { PrototypeRecord } from '../types/spec';

export function PrototypesModule() {
  const { projects, prototypes, addPrototype, updatePrototype, deletePrototype } = useStudio();

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="font-ui text-xl font-bold text-slate-900 tracking-tight">
            Prototype Records
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track physical mockups, engineering prototypes, materials tested, and build observations.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            addPrototype({
              projectId: projects[0]?.id || '',
              name: 'Prototype Build',
            })
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Log Prototype
        </button>
      </div>

      {prototypes.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <Layers className="w-8 h-8 text-slate-400 mx-auto" />
          <h2 className="text-sm font-semibold text-slate-900">No prototype records yet</h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Log engineering builds, validation units, and material trial observations linked to your Design Projects.
          </p>
          <button
            type="button"
            onClick={() =>
              addPrototype({
                projectId: projects[0]?.id || '',
                name: 'Engineering Prototype 01',
              })
            }
            className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
          >
            Add First Prototype
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {prototypes.map((prt) => (
            <div key={prt.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <input
                    type="text"
                    value={prt.prototypeCode}
                    onChange={(e) =>
                      updatePrototype(prt.id, { prototypeCode: e.target.value })
                    }
                    className="w-28 px-2 py-1 rounded border border-slate-200 text-xs font-mono-tabular font-semibold"
                  />
                  <input
                    type="text"
                    value={prt.name}
                    onChange={(e) => updatePrototype(prt.id, { name: e.target.value })}
                    className="flex-1 px-2 py-1 rounded border border-slate-200 text-sm font-semibold text-slate-900"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => deletePrototype(prt.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <select
                  value={prt.projectId}
                  onChange={(e) => updatePrototype(prt.id, { projectId: e.target.value })}
                  className="px-2 py-1.5 rounded border border-slate-300 text-xs bg-white"
                >
                  <option value="">No project</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.projectId}
                    </option>
                  ))}
                </select>
                <select
                  value={prt.buildStage}
                  onChange={(e) =>
                    updatePrototype(prt.id, {
                      buildStage: e.target.value as PrototypeRecord['buildStage'],
                    })
                  }
                  className="px-2 py-1.5 rounded border border-slate-300 text-xs bg-white"
                >
                  <option value="Concept Mockup">Concept Mockup</option>
                  <option value="Engineering Prototype">Engineering Prototype</option>
                  <option value="Pre-Production">Pre-Production</option>
                  <option value="Validation Unit">Validation Unit</option>
                </select>
                <select
                  value={prt.status}
                  onChange={(e) =>
                    updatePrototype(prt.id, {
                      status: e.target.value as PrototypeRecord['status'],
                    })
                  }
                  className="px-2 py-1.5 rounded border border-slate-300 text-xs bg-white"
                >
                  <option value="Planned">Planned</option>
                  <option value="In Build">In Build</option>
                  <option value="Testing">Testing</option>
                  <option value="Evaluated">Evaluated</option>
                  <option value="Archived">Archived</option>
                </select>
              </div>

              <input
                type="text"
                value={prt.materialsUsed}
                onChange={(e) => updatePrototype(prt.id, { materialsUsed: e.target.value })}
                placeholder="Materials & hardware used in build..."
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
              />
              <textarea
                rows={3}
                value={prt.observations}
                onChange={(e) => updatePrototype(prt.id, { observations: e.target.value })}
                placeholder="Fit, tolerance, thermal, or ergonomic observations..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
