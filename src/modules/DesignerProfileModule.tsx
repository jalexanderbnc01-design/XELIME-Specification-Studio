import React, { useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { useStudio } from '../store/StudioContext';
import { SPEC_DISCIPLINE_LIST } from '../data/specProfiles';
import { MeasurementSystem, SpecDisciplineId } from '../types/spec';

export function DesignerProfileModule() {
  const { profile, updateProfile } = useStudio();
  const [newStandard, setNewStandard] = useState('');
  const [savedToast, setSavedToast] = useState(false);

  const handleField = <K extends keyof typeof profile>(key: K, val: (typeof profile)[K]) => {
    updateProfile({ [key]: val });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1200);
  };

  const handleAddStandard = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newStandard.trim();
    if (!trimmed) return;
    if (!profile.standardsFamiliarity.includes(trimmed)) {
      handleField('standardsFamiliarity', [...profile.standardsFamiliarity, trimmed]);
    }
    setNewStandard('');
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="font-ui text-xl font-bold text-slate-900 tracking-tight">
            Designer Profile
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Default designer, organization, unit system, and classification identity applied to new specifications and briefs.
          </p>
        </div>
        {savedToast && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
            <Check className="w-3.5 h-3.5" />
            Saved
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Designer &amp; Organization Identity
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Organization</label>
              <input
                type="text"
                value={profile.organization}
                onChange={(e) => handleField('organization', e.target.value)}
                placeholder="XELIME"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Designer Name</label>
              <input
                type="text"
                value={profile.designerName}
                onChange={(e) => handleField('designerName', e.target.value)}
                placeholder="Full name"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Role / Title</label>
              <input
                type="text"
                value={profile.roleTitle}
                onChange={(e) => handleField('roleTitle', e.target.value)}
                placeholder="Lead Industrial Designer"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
              <input
                type="text"
                value={profile.department}
                onChange={(e) => handleField('department', e.target.value)}
                placeholder="Industrial Design"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={profile.email}
                onChange={(e) => handleField('email', e.target.value)}
                placeholder="designer@xelime.com"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
              <input
                type="text"
                value={profile.phone}
                onChange={(e) => handleField('phone', e.target.value)}
                placeholder="+1 (555) 000-0000"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Studio Location</label>
              <input
                type="text"
                value={profile.location}
                onChange={(e) => handleField('location', e.target.value)}
                placeholder="City, State / Country"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Website / Portfolio</label>
              <input
                type="url"
                value={profile.website}
                onChange={(e) => handleField('website', e.target.value)}
                placeholder="https://xelime.design"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Technical Practice Summary
            </label>
            <textarea
              rows={3}
              value={profile.bio}
              onChange={(e) => handleField('bio', e.target.value)}
              placeholder="Materials, manufacturing processes, CAD/CAM workflows, or regulatory focus..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
            />
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900">Specification Defaults</h2>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Default Measurement System
              </label>
              <select
                value={profile.defaultMeasurementSystem}
                onChange={(e) =>
                  handleField('defaultMeasurementSystem', e.target.value as MeasurementSystem)
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="Metric">Metric (mm, g, °C, N)</option>
                <option value="Imperial">Imperial (in, lb, °F, lbf)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Default Specification Profile
              </label>
              <select
                value={profile.defaultDiscipline}
                onChange={(e) =>
                  handleField('defaultDiscipline', e.target.value as SpecDisciplineId)
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                {SPEC_DISCIPLINE_LIST.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Default Design Classification
              </label>
              <input
                type="text"
                value={profile.defaultClassification}
                onChange={(e) => handleField('defaultClassification', e.target.value)}
                placeholder="Consumer Product"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">Referenced Standards</h2>
            <form onSubmit={handleAddStandard} className="flex gap-2">
              <input
                type="text"
                value={newStandard}
                onChange={(e) => setNewStandard(e.target.value)}
                placeholder="e.g., ISO 2768-m, ASTM D4169"
                className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </form>
            <div className="flex flex-wrap gap-1.5">
              {profile.standardsFamiliarity.map((std) => (
                <span
                  key={std}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100 border border-slate-200 text-xs text-slate-800"
                >
                  <span>{std}</span>
                  <button
                    type="button"
                    onClick={() =>
                      handleField(
                        'standardsFamiliarity',
                        profile.standardsFamiliarity.filter((s) => s !== std)
                      )
                    }
                    className="text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              {profile.standardsFamiliarity.length === 0 && (
                <p className="text-xs text-slate-400">No standards saved yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
