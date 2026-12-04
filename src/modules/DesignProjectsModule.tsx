import React, { useState } from 'react';
import {
  FilePlus2,
  FolderKanban,
  Plus,
  Trash2,
  Layers,
  FileText,
  Boxes,
  Cpu,
  GitBranch,
  Database,
  Download,
  Upload,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useStudio } from '../store/StudioContext';
import { SPEC_DISCIPLINE_LIST, SPEC_DISCIPLINE_PROFILES } from '../data/specProfiles';
import {
  DesignProject,
  MeasurementSystem,
  ProjectStatus,
  SpecDisciplineId,
  DesignDecisionRecord,
  ProjectAssetItem,
  ProjectComponentItem,
  ProjectMaterialItem,
  ProjectRelationshipItem,
} from '../types/spec';
import { analyzeChangeImpact } from '../services/relationshipEngine';

export function DesignProjectsModule() {
  const {
    projects,
    addProject,
    updateProject,
    deleteProject,
    createSpecification,
    createDesignBrief,
    createFoundation,
    setActiveModule,
    specifications,
    decisions,
    addDecision,
    updateDecision,
    deleteDecision,
    assets,
    addAsset,
    deleteAsset,
    components,
    addComponent,
    deleteComponent,
    materials,
    addMaterial,
    deleteMaterial,
    relationships,
    addRelationship,
    deleteRelationship,
  } = useStudio();

  const [selectedId, setSelectedId] = useState<string>(() => projects[0]?.id || '');
  const activeProject: DesignProject | undefined =
    projects.find((p) => p.id === selectedId) || projects[0];

  const [activeTab, setActiveTab] = useState<
    'details' | 'decisions' | 'assets' | 'components' | 'relationships' | 'datamanager'
  >('details');

  // Local form states for sub-tabs
  const [newDecTitle, setNewDecTitle] = useState('');
  const [newDecProblem, setNewDecProblem] = useState('');
  const [newDecOption, setNewDecOption] = useState('');

  const [newAssetName, setNewAssetName] = useState('');
  const [newAssetCat, setNewAssetCat] = useState<ProjectAssetItem['category']>('CAD');
  const [newAssetUrl, setNewAssetUrl] = useState('');

  const [newCompName, setNewCompName] = useState('');
  const [newCompSubsys, setNewCompSubsys] = useState('Main Assembly');

  const [newMatName, setNewMatName] = useState('');
  const [newMatGrade, setNewMatGrade] = useState('');

  const [importJsonText, setImportJsonText] = useState('');
  const [importStatusMessage, setImportStatusMessage] = useState<string | null>(null);

  const handleCreateProject = () => {
    const created = addProject({ projectName: 'New Design Project' });
    setSelectedId(created.id);
  };

  const handleCreateUltratechSample = () => {
    const created = addProject({
      projectId: 'XEL-PRJ-0001',
      projectName: 'Ultratech Backpack',
      organization: 'XELIME',
      department: 'Industrial Design',
      designVersion: 'V01',
      designClassification: 'Consumer Product',
      measurementSystem: 'Metric',
      disciplineProfile: 'industrial_design',
      status: 'Draft',
      summary:
        'Weather-resistant 24L technical backpack engineered for modular daily gear carriage.',
    });
    setSelectedId(created.id);
  };

  const projDecisions = decisions.filter(
    (d) => !activeProject || d.projectId === activeProject.id || !d.projectId
  );
  const projAssets = assets.filter(
    (a) => !activeProject || a.projectId === activeProject.id || !a.projectId
  );
  const projComponents = components.filter(
    (c) => !activeProject || c.projectId === activeProject.id || !c.projectId
  );
  const projMaterials = materials.filter(
    (m) => !activeProject || m.projectId === activeProject.id || !m.projectId
  );
  const projRelationships = relationships.filter(
    (r) => !activeProject || r.projectId === activeProject.id || !r.projectId
  );

  const changeImpact = activeProject
    ? analyzeChangeImpact({
        changedEntityId: activeProject.id,
        changedEntityType: 'foundation',
        changedEntityName: activeProject.projectName,
        components: projComponents,
        materials: projMaterials,
        specifications: specifications.filter((s) => s.linkedProjectId === activeProject.id),
        foundations: [],
        decisions: projDecisions,
        relationships: projRelationships,
      })
    : null;

  const handleExportProjectJson = () => {
    if (!activeProject) return;
    const bundle = {
      project: activeProject,
      decisions: projDecisions,
      assets: projAssets,
      components: projComponents,
      materials: projMaterials,
      relationships: projRelationships,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeProject.projectId}_${activeProject.projectName.toLowerCase().replace(/\s+/g, '_')}_bundle.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportProjectJson = () => {
    try {
      const parsed = JSON.parse(importJsonText);
      if (parsed.project && parsed.project.projectName) {
        addProject({
          ...parsed.project,
          id: undefined,
          projectId: `XEL-PRJ-${String(projects.length + 1).padStart(4, '0')}`,
        });
        setImportStatusMessage('Project package successfully imported into registry.');
        setImportJsonText('');
      } else {
        setImportStatusMessage('Error: Invalid project JSON structure.');
      }
    } catch {
      setImportStatusMessage('Error parsing JSON string.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="font-ui text-xl font-bold text-slate-900 tracking-tight">
            Design Projects &amp; Unified Database
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Centralized project registry connecting specifications, foundations, decisions, assets, components, materials, and relationship graphs.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCreateUltratechSample}
            className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            + Ultratech Backpack Sample
          </button>
          <button
            type="button"
            onClick={handleCreateProject}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New Design Project
          </button>
        </div>
      </div>

      {projects.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <FolderKanban className="w-8 h-8 text-slate-400 mx-auto" />
          <h2 className="text-sm font-semibold text-slate-900">No design projects yet</h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Create a project to store its Project ID, Design Version, Classification, and Measurement System, then generate linked specifications and design briefs.
          </p>
          <div className="flex justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={handleCreateProject}
              className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
            >
              Create Project
            </button>
            <button
              type="button"
              onClick={handleCreateUltratechSample}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Load Ultratech Backpack Example
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Project List */}
          <div className="lg:col-span-4 space-y-2.5">
            {projects.map((p) => {
              const linkedSpecsCount = specifications.filter((s) => s.linkedProjectId === p.id).length;
              const isSelected = activeProject?.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-white border-slate-900 shadow-xs'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular text-[11px] font-semibold text-slate-500">
                      {p.projectId} · {p.designVersion}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-[10.5px] font-medium text-slate-700">
                      {p.status}
                    </span>
                  </div>
                  <div className="font-semibold text-sm text-slate-900 mt-1 truncate">
                    {p.projectName}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
                    <span>{SPEC_DISCIPLINE_PROFILES[p.disciplineProfile]?.label || p.disciplineProfile}</span>
                    <span>{linkedSpecsCount} spec{linkedSpecsCount === 1 ? '' : 's'}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Project Inspector & Database Sub-tabs */}
          {activeProject && (
            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="text-[11px] font-mono-tabular text-slate-500">
                    {activeProject.projectId} · Created {activeProject.createdAt.slice(0, 10)}
                  </div>
                  <h2 className="text-base font-bold text-slate-900 mt-0.5">
                    {activeProject.projectName}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      createSpecification({
                        projectId: activeProject.id,
                        disciplineProfile: activeProject.disciplineProfile,
                        starterTemplate:
                          activeProject.projectName.toLowerCase().includes('ultratech')
                            ? 'ultratech'
                            : 'discipline',
                      });
                      setActiveModule('specifications');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                  >
                    <FilePlus2 className="w-3.5 h-3.5" />
                    New Spec for Project
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      createFoundation({
                        projectId: activeProject.id,
                        title: `${activeProject.projectName} — Design Foundation`,
                        sampleUltratech: activeProject.projectName
                          .toLowerCase()
                          .includes('ultratech'),
                      });
                      setActiveModule('foundation');
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    + Foundation
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteProject(activeProject.id)}
                    title="Delete project"
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Sub-tab navigation */}
              <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('details')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    activeTab === 'details'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <FolderKanban className="w-3.5 h-3.5 inline mr-1" />
                  Identity &amp; Details
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('decisions')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    activeTab === 'decisions'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 inline mr-1" />
                  Decisions ({projDecisions.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('assets')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    activeTab === 'assets'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5 inline mr-1" />
                  Asset Library ({projAssets.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('components')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    activeTab === 'components'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Boxes className="w-3.5 h-3.5 inline mr-1" />
                  Components &amp; Materials
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('relationships')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    activeTab === 'relationships'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <GitBranch className="w-3.5 h-3.5 inline mr-1" />
                  Relationship Graph
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('datamanager')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    activeTab === 'datamanager'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Database className="w-3.5 h-3.5 inline mr-1" />
                  Data Manager
                </button>
              </div>

              {/* TAB 1: DETAILS */}
              {activeTab === 'details' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Project Name</label>
                      <input
                        type="text"
                        value={activeProject.projectName}
                        onChange={(e) =>
                          updateProject(activeProject.id, { projectName: e.target.value })
                        }
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Project ID</label>
                      <input
                        type="text"
                        value={activeProject.projectId}
                        onChange={(e) =>
                          updateProject(activeProject.id, { projectId: e.target.value })
                        }
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Design Version</label>
                      <input
                        type="text"
                        value={activeProject.designVersion}
                        onChange={(e) =>
                          updateProject(activeProject.id, { designVersion: e.target.value })
                        }
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm font-mono-tabular"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Organization</label>
                      <input
                        type="text"
                        value={activeProject.organization}
                        onChange={(e) =>
                          updateProject(activeProject.id, { organization: e.target.value })
                        }
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Designer</label>
                      <input
                        type="text"
                        value={activeProject.designer}
                        onChange={(e) =>
                          updateProject(activeProject.id, { designer: e.target.value })
                        }
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
                      <input
                        type="text"
                        value={activeProject.department}
                        onChange={(e) =>
                          updateProject(activeProject.id, { department: e.target.value })
                        }
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Discipline Profile</label>
                      <select
                        value={activeProject.disciplineProfile}
                        onChange={(e) =>
                          updateProject(activeProject.id, {
                            disciplineProfile: e.target.value as SpecDisciplineId,
                          })
                        }
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white"
                      >
                        {SPEC_DISCIPLINE_LIST.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Classification</label>
                      <input
                        type="text"
                        value={activeProject.designClassification}
                        onChange={(e) =>
                          updateProject(activeProject.id, { designClassification: e.target.value })
                        }
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                      <select
                        value={activeProject.status}
                        onChange={(e) =>
                          updateProject(activeProject.id, { status: e.target.value as ProjectStatus })
                        }
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white"
                      >
                        <option value="Draft">Draft</option>
                        <option value="Active">Active</option>
                        <option value="In Review">In Review</option>
                        <option value="Approved">Approved</option>
                        <option value="Archived">Archived</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Project Summary &amp; Architecture Notes
                    </label>
                    <textarea
                      rows={4}
                      value={activeProject.summary}
                      onChange={(e) => updateProject(activeProject.id, { summary: e.target.value })}
                      placeholder="Describe system purpose, primary mechanical/aesthetic goals, and scope..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                </div>
              )}

              {/* TAB 2: DESIGN DECISIONS */}
              {activeTab === 'decisions' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                      Design Decision Registry (XEL-DEC)
                    </h3>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-3">
                    <div className="text-xs font-semibold text-slate-800">Record New Decision</div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        placeholder="Decision Title"
                        value={newDecTitle}
                        onChange={(e) => setNewDecTitle(e.target.value)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Problem / Challenge"
                        value={newDecProblem}
                        onChange={(e) => setNewDecProblem(e.target.value)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Selected Option &amp; Reasoning"
                        value={newDecOption}
                        onChange={(e) => setNewDecOption(e.target.value)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (!newDecTitle.trim()) return;
                        addDecision({
                          projectId: activeProject.id,
                          title: newDecTitle,
                          problem: newDecProblem,
                          selectedOption: newDecOption,
                          reasoning: newDecOption,
                          status: 'Approved',
                        });
                        setNewDecTitle('');
                        setNewDecProblem('');
                        setNewDecOption('');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                    >
                      + Add Decision Record
                    </button>
                  </div>

                  <div className="space-y-2">
                    {projDecisions.length === 0 ? (
                      <div className="text-xs text-slate-500 py-6 text-center">
                        No decisions recorded yet. Track trade-offs and rationale above.
                      </div>
                    ) : (
                      projDecisions.map((dec) => (
                        <div
                          key={dec.id}
                          className="p-3 rounded-lg border border-slate-200 bg-white flex items-start justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono-tabular text-[11px] font-semibold text-slate-500">
                                {dec.decisionId}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 text-[10px] font-medium">
                                {dec.status}
                              </span>
                            </div>
                            <div className="text-xs font-bold text-slate-900">{dec.title}</div>
                            {dec.problem && (
                              <div className="text-[11px] text-slate-600">
                                <span className="font-semibold">Problem:</span> {dec.problem}
                              </div>
                            )}
                            {dec.selectedOption && (
                              <div className="text-[11px] text-slate-700">
                                <span className="font-semibold">Selected:</span> {dec.selectedOption}
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => deleteDecision(dec.id)}
                            className="text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: ASSET LIBRARY */}
              {activeTab === 'assets' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                      Shared Asset Library (XEL-AST)
                    </h3>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-3">
                    <div className="text-xs font-semibold text-slate-800">Register Reference Asset</div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        placeholder="Filename / Title"
                        value={newAssetName}
                        onChange={(e) => setNewAssetName(e.target.value)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                      />
                      <select
                        value={newAssetCat}
                        onChange={(e) => setNewAssetCat(e.target.value as ProjectAssetItem['category'])}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                      >
                        <option value="CAD">CAD</option>
                        <option value="Image">Image</option>
                        <option value="Vector">Vector</option>
                        <option value="3D Model">3D Model</option>
                        <option value="Document">Document</option>
                        <option value="Research Data">Research Data</option>
                      </select>
                      <input
                        type="text"
                        placeholder="URL or Storage Path"
                        value={newAssetUrl}
                        onChange={(e) => setNewAssetUrl(e.target.value)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (!newAssetName.trim()) return;
                        addAsset({
                          projectId: activeProject.id,
                          filename: newAssetName,
                          category: newAssetCat,
                          url: newAssetUrl,
                          revision: 'Rev A',
                        });
                        setNewAssetName('');
                        setNewAssetUrl('');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                    >
                      + Register Asset
                    </button>
                  </div>

                  <div className="space-y-2">
                    {projAssets.length === 0 ? (
                      <div className="text-xs text-slate-500 py-6 text-center">
                        No assets registered for this project yet.
                      </div>
                    ) : (
                      projAssets.map((ast) => (
                        <div
                          key={ast.id}
                          className="p-3 rounded-lg border border-slate-200 bg-white flex items-center justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono-tabular text-[11px] font-semibold text-slate-500">
                                {ast.assetId}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 text-[10px] font-medium">
                                {ast.category}
                              </span>
                              <span className="text-[10px] text-slate-400">{ast.revision}</span>
                            </div>
                            <div className="text-xs font-semibold text-slate-900 mt-0.5">
                              {ast.filename}
                            </div>
                            {ast.url && (
                              <div className="text-[11px] text-blue-600 truncate max-w-md">
                                {ast.url}
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => deleteAsset(ast.id)}
                            className="text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: COMPONENTS & MATERIALS */}
              {activeTab === 'components' && (
                <div className="space-y-6">
                  {/* Components */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                        Components Registry (XEL-CMP)
                      </h3>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="Component Name"
                          value={newCompName}
                          onChange={(e) => setNewCompName(e.target.value)}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                        />
                        <input
                          type="text"
                          placeholder="Subsystem"
                          value={newCompSubsys}
                          onChange={(e) => setNewCompSubsys(e.target.value)}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!newCompName.trim()) return;
                          addComponent({
                            projectId: activeProject.id,
                            name: newCompName,
                            subsystem: newCompSubsys,
                            status: 'Concept',
                          });
                          setNewCompName('');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                      >
                        + Add Component
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      {projComponents.map((comp) => (
                        <div
                          key={comp.id}
                          className="p-2.5 rounded-lg border border-slate-200 bg-white flex items-center justify-between text-xs"
                        >
                          <div>
                            <span className="font-mono-tabular font-semibold text-slate-500 mr-2">
                              {comp.componentId}
                            </span>
                            <span className="font-bold text-slate-900">{comp.name}</span>
                            <span className="text-slate-500 ml-2">({comp.subsystem})</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => deleteComponent(comp.id)}
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Materials */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                        Materials Registry (XEL-MAT)
                      </h3>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="Material Name (e.g. Recycled Nylon Cordura)"
                          value={newMatName}
                          onChange={(e) => setNewMatName(e.target.value)}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                        />
                        <input
                          type="text"
                          placeholder="Grade / Standard (e.g. 1000D PU Backed)"
                          value={newMatGrade}
                          onChange={(e) => setNewMatGrade(e.target.value)}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!newMatName.trim()) return;
                          addMaterial({
                            projectId: activeProject.id,
                            name: newMatName,
                            gradeOrStandard: newMatGrade,
                          });
                          setNewMatName('');
                          setNewMatGrade('');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                      >
                        + Add Material
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      {projMaterials.map((mat) => (
                        <div
                          key={mat.id}
                          className="p-2.5 rounded-lg border border-slate-200 bg-white flex items-center justify-between text-xs"
                        >
                          <div>
                            <span className="font-mono-tabular font-semibold text-slate-500 mr-2">
                              {mat.materialId}
                            </span>
                            <span className="font-bold text-slate-900">{mat.name}</span>
                            {mat.gradeOrStandard && (
                              <span className="text-slate-500 ml-2">[{mat.gradeOrStandard}]</span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => deleteMaterial(mat.id)}
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: RELATIONSHIP GRAPH & CHANGE IMPACT */}
              {activeTab === 'relationships' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                      Relationship Graph &amp; Change Impact Analysis
                    </h3>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                      <Cpu className="w-4 h-4 text-slate-700" />
                      Impact Analysis for Project: {activeProject.projectName}
                    </div>
                    {changeImpact && changeImpact.affectedEntities.length > 0 ? (
                      <div className="space-y-2">
                        {changeImpact.affectedEntities.map((eff, i) => (
                          <div
                            key={i}
                            className="p-2.5 rounded-lg border border-amber-200 bg-amber-50/60 text-xs space-y-1"
                          >
                            <div className="flex items-center justify-between font-semibold text-amber-900">
                              <span>
                                {eff.type.toUpperCase()}: {eff.name}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-amber-200 text-amber-900 text-[10px]">
                                {eff.relationship}
                              </span>
                            </div>
                            <div className="text-amber-800 text-[11px]">{eff.requiredAction}</div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-xs text-slate-600 py-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        No cascading impact conflicts detected across connected specs or components.
                      </div>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                      Connected Relationships ({projRelationships.length})
                    </div>
                    {projRelationships.length === 0 ? (
                      <div className="text-xs text-slate-500 py-4 text-center">
                        No explicit relationships registered.
                      </div>
                    ) : (
                      projRelationships.map((rel) => (
                        <div
                          key={rel.id}
                          className="p-2.5 rounded-lg border border-slate-200 bg-white flex items-center justify-between text-xs"
                        >
                          <div className="font-mono-tabular">
                            <span className="font-semibold text-slate-500 mr-2">{rel.relationshipId}</span>
                            <span className="text-slate-800">
                              {rel.sourceType} → <strong className="text-slate-900">{rel.relationshipType}</strong> → {rel.targetType}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => deleteRelationship(rel.id)}
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* TAB 6: DATA MANAGER */}
              {activeTab === 'datamanager' && (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                      Project Data Management &amp; Backup
                    </h3>
                    <p className="text-xs text-slate-500">
                      Export this project and all linked records into a structured JSON bundle, or restore from a previous backup.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={handleExportProjectJson}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      Export Project JSON Package
                    </button>
                  </div>

                  <div className="border-t border-slate-200 pt-4 space-y-3">
                    <div className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                      Import Project Package
                    </div>
                    <textarea
                      rows={4}
                      placeholder="Paste project JSON package bundle string here..."
                      value={importJsonText}
                      onChange={(e) => setImportJsonText(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono-tabular"
                    />
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={handleImportProjectJson}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Import Project
                      </button>
                      {importStatusMessage && (
                        <span className="text-xs font-medium text-emerald-700">
                          {importStatusMessage}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
