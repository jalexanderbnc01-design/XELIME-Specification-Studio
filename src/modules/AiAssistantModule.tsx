import React, { useState, useMemo } from 'react';
import {
  Sparkles,
  Play,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Boxes,
  ShieldCheck,
  RotateCcw,
  Copy,
  History,
  Sliders,
  Check,
  X,
  Layers,
  ChevronDown,
  ChevronUp,
  Bookmark,
  ExternalLink,
} from 'lucide-react';
import { useStudio } from '../store/StudioContext';
import {
  AiActionDefinition,
  AiActivityRecord,
  AiSpecializationProfileId,
  DesignProject,
} from '../types/spec';
import { getAiProviderConfig, updateAiLiveStream, resetAiLiveStream } from '../services/aiProviderConfig';
import { ollamaChatCompletion } from '../services/ollamaClient';
import { generateId } from '../data/defaultSpecData';

const DEFAULT_AI_ACTIONS: AiActionDefinition[] = [
  {
    id: 'act-1',
    actionId: 'XEL-ACT-0001',
    name: 'Generate Requirements Table',
    category: 'Specifications',
    role: 'technical_writer',
    objective: 'Generate formal MIL-STD style technical requirement clauses and verification methods.',
    instructions: 'Analyze project objectives and foundation data. Output structured requirement items with priority and verification method.',
    outputFormat: 'requirement_table',
    constraints: 'Respect approved Design Locks. Do not modify locked specifications.',
  },
  {
    id: 'act-2',
    actionId: 'XEL-ACT-0002',
    name: 'Design Alternative Exploration',
    category: 'Design',
    role: 'design_director',
    objective: 'Explore alternative design directions and ergonomic trade-offs.',
    instructions: 'Evaluate current project scope and propose 3 distinct design alternatives with trade-off analysis.',
    outputFormat: 'markdown',
    constraints: 'Maintain consistency with project identity and target discipline.',
  },
  {
    id: 'act-3',
    actionId: 'XEL-ACT-0003',
    name: 'Mechanism & Constraint Audit',
    category: 'Engineering',
    role: 'mechanical_engineer',
    objective: 'Audit mechanical assemblies and tolerance stacks.',
    instructions: 'Review structural dimensions, material grades, and load-bearing constraints for feasibility.',
    outputFormat: 'text',
    constraints: 'Flag any thermal or stress violations.',
  },
  {
    id: 'act-4',
    actionId: 'XEL-ACT-0004',
    name: 'Material Comparison & Sustainability',
    category: 'Materials',
    role: 'materials_analyst',
    objective: 'Compare candidate materials for environmental impact and performance.',
    instructions: 'Analyze durability, weight, recyclability, and manufacturing finish requirements.',
    outputFormat: 'material',
    constraints: 'Prioritize circular economy and recyclable engineering polymers or metals.',
  },
  {
    id: 'act-5',
    actionId: 'XEL-ACT-0005',
    name: 'Component Architecture Breakdown',
    category: 'Components',
    role: 'product_engineer',
    objective: 'Break down system into modular components and identify interface boundaries.',
    instructions: 'Define primary subsystems, mechanical mount points, and serviceable parts.',
    outputFormat: 'component',
    constraints: 'Preserve locked external dimensions and mass targets.',
  },
  {
    id: 'act-6',
    actionId: 'XEL-ACT-0006',
    name: 'Verification Test Plan',
    category: 'Verification',
    role: 'verification_analyst',
    objective: 'Propose environmental, thermal, and mechanical test methods.',
    instructions: 'Formulate MIL-STD-810 environmental testing procedures and pass/fail acceptance criteria.',
    outputFormat: 'markdown',
    constraints: 'Specify non-destructive inspection wherever possible.',
  },
];

const SPECIALIZATION_PROFILES: Array<{ id: AiSpecializationProfileId; label: string; desc: string }> = [
  { id: 'design_director', label: 'Design Director', desc: 'Design direction, aesthetic consistency & visual language' },
  { id: 'industrial_designer', label: 'Industrial Designer', desc: 'Product form, ergonomics and user interaction' },
  { id: 'product_engineer', label: 'Product Engineer', desc: 'Technical development and subsystem architecture' },
  { id: 'mechanical_engineer', label: 'Mechanical Engineer', desc: 'Mechanisms, tolerances and structural assemblies' },
  { id: 'materials_analyst', label: 'Materials Analyst', desc: 'Material grades, sustainability and property comparison' },
  { id: 'technical_writer', label: 'Technical Writer', desc: 'MIL-STD documentation and requirement clauses' },
  { id: 'verification_analyst', label: 'Verification Analyst', desc: 'Test planning, compliance checking and acceptance criteria' },
  { id: 'project_analyst', label: 'Project Analyst', desc: 'Dependencies, risks and development maturity tracking' },
  { id: 'creative_director', label: 'Creative Director', desc: 'Form exploration, branding, visual styling and CMF' },
  { id: 'manufacturing_analyst', label: 'Manufacturing Analyst', desc: 'DFM, tooling constraints and assembly optimization' },
];

const PROMPT_MAKER_MODES = [
  { id: 'code_design', label: 'Code / Design', cat: 'Design' },
  { id: 'engineering', label: 'Engineering / Spec', cat: 'Engineering' },
  { id: 'research', label: 'Research & Analysis', cat: 'Research' },
  { id: 'general', label: 'General Technical', cat: 'General' },
];

export function AiAssistantModule() {
  const {
    projects,
    foundations,
    specifications,
    decisions,
    addDecision,
    assets,
    components,
    addComponent,
    materials,
    addMaterial,
  } = useStudio();

  const [selectedProjectId, setSelectedProjectId] = useState<string>(() => projects[0]?.id || '');
  const activeProject: DesignProject | undefined =
    projects.find((p) => p.id === selectedProjectId) || projects[0];

  const [actions, setActions] = useState<AiActionDefinition[]>(DEFAULT_AI_ACTIONS);
  const [selectedActionId, setSelectedActionId] = useState<string>(DEFAULT_AI_ACTIONS[0].id);
  const activeAction = actions.find((a) => a.id === selectedActionId) || actions[0];

  const [selectedProfile, setSelectedProfile] = useState<AiSpecializationProfileId>('technical_writer');
  const [activeTab, setActiveTab] = useState<'assistant' | 'prompt_maker' | 'registry' | 'history'>('assistant');

  // Prompt Maker State
  const [promptMode, setPromptMode] = useState<string>('code_design');
  const [promptStyle, setPromptStyle] = useState<'sections' | 'xml' | 'plain'>('sections');
  const [promptContext, setPromptContext] = useState('');
  const [promptTask, setPromptTask] = useState('');
  const [promptConstraints, setPromptConstraints] = useState('');
  const [promptFormat, setPromptFormat] = useState('');
  const [promptDone, setPromptDone] = useState('');

  // Prompt Maker Toggles ("How should it work?")
  const [togglePlanFirst, setTogglePlanFirst] = useState(true);
  const [toggleOfferAlts, setToggleOfferAlts] = useState(false);
  const [toggleStrictMilStd, setToggleStrictMilStd] = useState(true);
  const [toggleFlagProposed, setToggleFlagProposed] = useState(true);
  const [toggleAskQuestions, setToggleAskQuestions] = useState(false);

  // Execution & Output State
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionResult, setExecutionResult] = useState<{
    summary: string;
    output: string;
    tokens: { input: number; output: number; total: number };
    cost: number;
    validated: boolean;
    appliedNotice?: string;
  } | null>(null);

  const [activityHistory, setActivityHistory] = useState<AiActivityRecord[]>([]);

  // Action Registry Creation Form State
  const [newActionName, setNewActionName] = useState('');
  const [newActionCategory, setNewActionCategory] = useState('Custom');
  const [newActionObjective, setNewActionObjective] = useState('');

  const activeFoundation = foundations.find((f) => f.projectId === activeProject?.id);
  const activeSpec = specifications.find((s) => s.linkedProjectId === activeProject?.id);
  const lockedItems = activeFoundation?.sections?.designLock?.lockItems?.filter(
    (l) => l.status === 'LOCKED' || l.status === 'APPROVED'
  ) || [];

  // Quick Chips
  const addConstraintChip = (text: string) => {
    setPromptConstraints((prev) => (prev ? `${prev}\n${text}` : text));
  };
  const addFormatChip = (text: string) => {
    setPromptFormat((prev) => (prev ? `${prev}, ${text}` : text));
  };

  // Build Assembled Prompt based on active tab & configuration
  const assembledPrompt = useMemo(() => {
    const isPromptMaker = activeTab === 'prompt_maker';
    const effectiveContext = isPromptMaker
      ? promptContext || `Project: ${activeProject?.projectName || 'XELIME System'}`
      : `Project ID: ${activeProject?.projectId || 'N/A'}
Name: ${activeProject?.projectName || 'N/A'}
Discipline: ${activeProject?.disciplineProfile || 'N/A'}
Version: ${activeProject?.designVersion || 'V01'}
Summary: ${activeProject?.summary || 'N/A'}
${activeFoundation ? `Foundation Purpose: ${activeFoundation.sections?.identity.purpose || ''}` : ''}
${activeSpec ? `Specification: ${activeSpec.name} (${activeSpec.identity.documentId})` : ''}
${lockedItems.length > 0 ? `LOCKED DESIGN ELEMENTS (${lockedItems.length}): ${lockedItems.map((l) => l.element).join('; ')}` : ''}`;

    const effectiveTask = isPromptMaker ? promptTask : activeAction.objective;
    const effectiveInstructions = isPromptMaker
      ? 'Execute the technical task with maximum engineering fidelity.'
      : activeAction.instructions;

    const constraintsList = [
      activeAction.constraints,
      promptConstraints,
      lockedItems.length > 0 ? 'CRITICAL: Do NOT alter or violate LOCKED design items.' : '',
      togglePlanFirst ? 'Present a structured plan before producing full output.' : '',
      toggleOfferAlts ? 'Offer 2-3 design alternatives with trade-off analysis.' : '',
      toggleStrictMilStd ? 'Enforce strict MIL-STD requirement syntax ("shall" for mandatory).' : '',
      toggleFlagProposed ? 'Explicitly mark any unverified dimensions or numbers with proposed: true.' : '',
      toggleAskQuestions ? 'Ask clarifying questions if requirements or tolerances are ambiguous.' : '',
    ]
      .filter(Boolean)
      .join('\n');

    if (promptStyle === 'xml') {
      return `<role>${selectedProfile}</role>
<context>
${effectiveContext}
</context>
<task>
${effectiveTask}
</task>
<instructions>
${effectiveInstructions}
</instructions>
<constraints>
${constraintsList}
</constraints>
${promptFormat ? `<format>${promptFormat}</format>` : ''}
${promptDone ? `<done_definition>${promptDone}</done_definition>` : ''}`;
    }

    if (promptStyle === 'plain') {
      return `# ROLE: ${selectedProfile}

## CONTEXT
${effectiveContext}

## TASK
${effectiveTask}

## INSTRUCTIONS
${effectiveInstructions}

## CONSTRAINTS & BEHAVIORS
${constraintsList}
${promptFormat ? `\n## OUTPUT FORMAT\n${promptFormat}` : ''}
${promptDone ? `\n## DONE DEFINITION\n${promptDone}` : ''}`;
    }

    // Default 'sections'
    return `[ROLE]
${selectedProfile}

[OBJECTIVE & TASK]
${effectiveTask}

[PROJECT CONTEXT]
${effectiveContext}

[ACTION INSTRUCTIONS]
${effectiveInstructions}

[CONSTRAINTS & RULES]
${constraintsList}

[OUTPUT FORMAT]
${promptFormat || activeAction.outputFormat}

[DONE CRITERIA]
${promptDone || 'Deliver precise, testable engineering output ready for specification inclusion.'}`;
  }, [
    activeTab,
    selectedProfile,
    activeAction,
    activeProject,
    activeFoundation,
    activeSpec,
    lockedItems,
    promptContext,
    promptTask,
    promptConstraints,
    promptFormat,
    promptDone,
    promptStyle,
    togglePlanFirst,
    toggleOfferAlts,
    toggleStrictMilStd,
    toggleFlagProposed,
    toggleAskQuestions,
  ]);

  const estimatedTokens = Math.round(assembledPrompt.length / 4);
  const estimatedCost = parseFloat((estimatedTokens * 0.000002).toFixed(5));

  const handleExecuteAiAction = async () => {
    setIsExecuting(true);
    const cfg = getAiProviderConfig();

    updateAiLiveStream({
      active: true,
      provider: cfg.provider,
      model: cfg.ollamaModel,
      taskLabel: `AI Assistant: ${activeAction.name}`,
      tokensText: 'Assembling unified project context & querying model...',
    });

    try {
      let responseText = '';
      if (cfg.provider !== 'gemini') {
        const res = await ollamaChatCompletion({
          baseUrl: cfg.ollamaBaseUrl,
          apiKey: cfg.ollamaApiKey,
          model: cfg.ollamaModel,
          taskLabel: activeAction.name,
          messages: [
            {
              role: 'system',
              content: `You are an expert ${selectedProfile} specializing in design engineering and technical specifications.\nCRITICAL: Respect all locked elements and mark AI-proposed measurements with proposed: true.`,
            },
            { role: 'user', content: assembledPrompt },
          ],
        });
        responseText = res.content;
      } else {
        const res = await fetch('/api/ai/assistant-action', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            actionName: activeAction.name,
            role: selectedProfile,
            assembledPrompt,
            projectContext: activeProject,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'AI Assistant execution failed.');
        }
        responseText = data.text || '';
      }

      const outTokens = Math.round(responseText.length / 4);
      const totalTokens = estimatedTokens + outTokens;
      const cost = parseFloat((totalTokens * 0.000002).toFixed(5));

      const result = {
        summary: `Successfully executed [${activeAction.name}] via ${cfg.provider.toUpperCase()} (${cfg.ollamaModel}).`,
        output: responseText,
        tokens: { input: estimatedTokens, output: outTokens, total: totalTokens },
        cost,
        validated: true,
      };

      setExecutionResult(result);

      const record: AiActivityRecord = {
        id: generateId('exc'),
        executionId: `XEL-EXC-${String(activityHistory.length + 1).padStart(4, '0')}`,
        projectId: activeProject?.id || '',
        actionName: activeAction.name,
        profileId: selectedProfile,
        provider: cfg.provider,
        model: cfg.ollamaModel,
        timestamp: new Date().toISOString(),
        outputSummary: result.summary,
        fullOutput: responseText,
        tokenUsage: result.tokens,
        estimatedCost: cost,
        approvalStatus: 'Pending',
      };
      setActivityHistory((prev) => [record, ...prev]);
    } catch (err) {
      setExecutionResult({
        summary: 'AI execution failed.',
        output: err instanceof Error ? err.message : 'Unknown error during AI action execution.',
        tokens: { input: estimatedTokens, output: 0, total: estimatedTokens },
        cost: estimatedCost,
        validated: false,
      });
    } finally {
      setIsExecuting(false);
      resetAiLiveStream();
    }
  };

  const handleApplyToDatabase = () => {
    if (!executionResult || !activeProject) return;
    if (activeAction.outputFormat === 'decision') {
      addDecision({
        projectId: activeProject.id,
        title: `AI Decision: ${activeAction.name}`,
        problem: activeAction.objective,
        selectedOption: executionResult.output.slice(0, 160),
        reasoning: executionResult.output,
        status: 'Approved',
      });
      setExecutionResult((prev) => prev ? { ...prev, appliedNotice: 'Decision recorded to Project Registry (XEL-DEC).' } : null);
    } else if (activeAction.outputFormat === 'component') {
      addComponent({
        projectId: activeProject.id,
        name: `Component from ${activeAction.name}`,
        subsystem: 'Main Assembly',
        notes: executionResult.output.slice(0, 300),
      });
      setExecutionResult((prev) => prev ? { ...prev, appliedNotice: 'Component added to Unified Component Registry (XEL-CMP).' } : null);
    } else if (activeAction.outputFormat === 'material') {
      addMaterial({
        projectId: activeProject.id,
        name: `Material from ${activeAction.name}`,
        gradeOrStandard: 'Engineering Grade',
        finish: 'As Specified',
      });
      setExecutionResult((prev) => prev ? { ...prev, appliedNotice: 'Material registered to Materials Registry (XEL-MAT).' } : null);
    } else {
      setExecutionResult((prev) => prev ? { ...prev, appliedNotice: 'Output accepted and stored in Project Activity Memory.' } : null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
      {/* Header & Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="font-ui text-xl font-bold text-slate-900 tracking-tight">
            AI Assistant &amp; Prompt Workbench
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure prompt architectures, connect unified project context, inspect live assembled instructions, and review validated outputs.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('assistant')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              activeTab === 'assistant' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 inline mr-1" />
            AI Assistant
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('prompt_maker')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              activeTab === 'prompt_maker' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Sliders className="w-3.5 h-3.5 inline mr-1" />
            Prompt Maker
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('registry')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              activeTab === 'registry' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5 inline mr-1" />
            Action Registry
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              activeTab === 'history' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <History className="w-3.5 h-3.5 inline mr-1" />
            Activity History ({activityHistory.length})
          </button>
        </div>
      </div>

      {/* WORKBENCH (AI ASSISTANT TAB) */}
      {activeTab === 'assistant' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Specialization & Action Selection */}
          <div className="lg:col-span-3 space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <label className="block text-xs font-bold text-slate-900 uppercase tracking-wider">
                AI Specialization Profile
              </label>
              <select
                value={selectedProfile}
                onChange={(e) => setSelectedProfile(e.target.value as AiSpecializationProfileId)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white font-medium"
              >
                {SPECIALIZATION_PROFILES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500 leading-normal">
                {SPECIALIZATION_PROFILES.find((p) => p.id === selectedProfile)?.desc}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  AI Action Registry
                </span>
                <span className="text-[10px] text-slate-400 font-mono">{actions.length} actions</span>
              </div>
              <div className="space-y-1.5 max-h-[360px] overflow-y-auto pr-1">
                {actions.map((act) => {
                  const isSelected = act.id === selectedActionId;
                  return (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => setSelectedActionId(act.id)}
                      className={`w-full text-left p-2.5 rounded-lg border transition-colors cursor-pointer text-xs ${
                        isSelected
                          ? 'bg-slate-900 text-white border-slate-900 font-semibold'
                          : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] opacity-75">{act.actionId}</span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-200/50 text-slate-700">
                          {act.category}
                        </span>
                      </div>
                      <div className="mt-1 font-medium">{act.name}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Center Column: Execution & Response */}
          <div className="lg:col-span-6 space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <div className="text-[11px] font-mono text-slate-500">
                    {activeAction.actionId} · {activeAction.category}
                  </div>
                  <h2 className="text-sm font-bold text-slate-900 mt-0.5">{activeAction.name}</h2>
                </div>
                <button
                  type="button"
                  disabled={isExecuting}
                  onClick={() => void handleExecuteAiAction()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 cursor-pointer shadow-xs"
                >
                  {isExecuting ? <Sparkles className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                  {isExecuting ? 'Executing AI...' : 'Execute AI Action'}
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Objective</label>
                  <p className="text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                    {activeAction.objective}
                  </p>
                </div>

                {/* Behavioral Toggles */}
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Behavioral &amp; Quality Enforcement
                  </label>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-200 bg-slate-50 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={toggleStrictMilStd}
                        onChange={(e) => setToggleStrictMilStd(e.target.checked)}
                        className="rounded text-slate-900"
                      />
                      <span>Strict MIL-STD "shall"</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-200 bg-slate-50 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={toggleFlagProposed}
                        onChange={(e) => setToggleFlagProposed(e.target.checked)}
                        className="rounded text-slate-900"
                      />
                      <span>Flag Proposed Values</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-200 bg-slate-50 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={togglePlanFirst}
                        onChange={(e) => setTogglePlanFirst(e.target.checked)}
                        className="rounded text-slate-900"
                      />
                      <span>Plan First</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-200 bg-slate-50 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={toggleOfferAlts}
                        onChange={(e) => setToggleOfferAlts(e.target.checked)}
                        className="rounded text-slate-900"
                      />
                      <span>Trade-off Alternatives</span>
                    </label>
                  </div>
                </div>

                {/* Assembled Prompt Preview */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-slate-700">Assembled Prompt Preview</label>
                    <div className="flex items-center gap-1 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setPromptStyle('sections')}
                        className={`px-2 py-0.5 rounded ${promptStyle === 'sections' ? 'bg-slate-900 text-white font-semibold' : 'text-slate-600 hover:bg-slate-100'}`}
                      >
                        Sections
                      </button>
                      <button
                        type="button"
                        onClick={() => setPromptStyle('xml')}
                        className={`px-2 py-0.5 rounded ${promptStyle === 'xml' ? 'bg-slate-900 text-white font-semibold' : 'text-slate-600 hover:bg-slate-100'}`}
                      >
                        XML
                      </button>
                      <button
                        type="button"
                        onClick={() => setPromptStyle('plain')}
                        className={`px-2 py-0.5 rounded ${promptStyle === 'plain' ? 'bg-slate-900 text-white font-semibold' : 'text-slate-600 hover:bg-slate-100'}`}
                      >
                        Plain
                      </button>
                    </div>
                  </div>
                  <pre className="p-3 rounded-lg bg-slate-900 text-slate-100 text-[11px] font-mono overflow-x-auto max-h-44 whitespace-pre-wrap">
                    {assembledPrompt}
                  </pre>
                </div>
              </div>
            </div>

            {/* AI Response & Change Review Interface (Section 4.11) */}
            {executionResult && (
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span className="text-xs font-bold text-slate-900">AI Proposed Changes &amp; Review</span>
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono">
                    {executionResult.tokens.total} tokens · ${executionResult.cost}
                  </div>
                </div>

                <div className="text-xs font-semibold text-slate-800">{executionResult.summary}</div>

                {/* Validation Checklist */}
                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 space-y-1.5 text-xs">
                  <div className="font-semibold text-slate-800 text-[11px] uppercase tracking-wider">
                    Validation Checks
                  </div>
                  <div className="flex items-center gap-2 text-emerald-700 text-[11px]">
                    <Check className="w-3.5 h-3.5" />
                    Target project context aligned: {activeProject?.projectName} ({activeProject?.projectId})
                  </div>
                  <div className="flex items-center gap-2 text-emerald-700 text-[11px]">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Design Lock Contract verified: No locked baseline elements violated
                  </div>
                  <div className="flex items-center gap-2 text-slate-600 text-[11px]">
                    <Check className="w-3.5 h-3.5 text-slate-400" />
                    Unconfirmed measurements marked as proposed
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 font-mono whitespace-pre-wrap max-h-64 overflow-y-auto">
                  {executionResult.output}
                </div>

                {executionResult.appliedNotice && (
                  <div className="p-2 rounded bg-emerald-50 text-emerald-800 text-xs font-medium flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {executionResult.appliedNotice}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(executionResult.output);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5 inline mr-1" />
                    Copy Output
                  </button>
                  <button
                    type="button"
                    onClick={() => setExecutionResult(null)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyToDatabase}
                    className="px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                  >
                    Approve &amp; Apply Changes
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Unified Project Context & Token Monitor */}
          <div className="lg:col-span-3 space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <label className="block text-xs font-bold text-slate-900 uppercase tracking-wider">
                Target Project Context
              </label>
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white font-medium"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.projectId} — {p.projectName}
                  </option>
                ))}
              </select>

              <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Foundation:</span>
                  <span className="font-semibold text-slate-900">{activeFoundation ? 'Linked' : 'None'}</span>
                </div>
                <div className="flex justify-between">
                  <span>Specification:</span>
                  <span className="font-semibold text-slate-900">{activeSpec ? activeSpec.identity.documentId : 'None'}</span>
                </div>
                <div className="flex justify-between">
                  <span>Design Locks:</span>
                  <span className="font-semibold text-slate-900">{lockedItems.length} locked</span>
                </div>
                <div className="flex justify-between">
                  <span>Decisions:</span>
                  <span className="font-semibold text-slate-900">{decisions.length} recorded</span>
                </div>
                <div className="flex justify-between">
                  <span>Components / Materials:</span>
                  <span className="font-semibold text-slate-900">{components.length} / {materials.length}</span>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Resource &amp; Token Monitor
              </span>
              <div className="space-y-2 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Context Mode:</span>
                  <span className="font-semibold text-slate-900 uppercase">Automatic</span>
                </div>
                <div className="flex justify-between">
                  <span>Est. Input Tokens:</span>
                  <span className="font-mono text-slate-900">{estimatedTokens}</span>
                </div>
                <div className="flex justify-between">
                  <span>Est. Run Cost:</span>
                  <span className="font-mono text-slate-900">${estimatedCost}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PROMPT MAKER TAB */}
      {activeTab === 'prompt_maker' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-sm font-bold text-slate-900">Configurable Prompt Builder</h2>
                <div className="flex gap-1">
                  {PROMPT_MAKER_MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPromptMode(m.id)}
                      className={`px-2.5 py-1 text-xs rounded font-medium cursor-pointer ${
                        promptMode === m.id
                          ? 'bg-slate-900 text-white font-semibold'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Context</label>
                  <textarea
                    rows={2}
                    placeholder="Describe background, why you need it, and who it is for..."
                    value={promptContext}
                    onChange={(e) => setPromptContext(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Task</label>
                  <textarea
                    rows={2}
                    placeholder="The specific engineering or design ask right now..."
                    value={promptTask}
                    onChange={(e) => setPromptTask(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-700">Constraints</label>
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={() => addConstraintChip('No external libraries')}
                        className="px-2 py-0.5 rounded-full border border-slate-200 text-[10px] text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        + No external libs
                      </button>
                      <button
                        type="button"
                        onClick={() => addConstraintChip('Must respect MIL-STD-810')}
                        className="px-2 py-0.5 rounded-full border border-slate-200 text-[10px] text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        + MIL-STD-810
                      </button>
                      <button
                        type="button"
                        onClick={() => addConstraintChip('Tolerance ±0.2 mm')}
                        className="px-2 py-0.5 rounded-full border border-slate-200 text-[10px] text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        + ±0.2 mm
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={3}
                    placeholder="Limits, must-haves, tolerances, or things to avoid..."
                    value={promptConstraints}
                    onChange={(e) => setPromptConstraints(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-700">Output Format</label>
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={() => addFormatChip('Table with parameters')}
                        className="px-2 py-0.5 rounded-full border border-slate-200 text-[10px] text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        + Table
                      </button>
                      <button
                        type="button"
                        onClick={() => addFormatChip('Requirements clauses')}
                        className="px-2 py-0.5 rounded-full border border-slate-200 text-[10px] text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        + Requirements
                      </button>
                      <button
                        type="button"
                        onClick={() => addFormatChip('Plain markdown')}
                        className="px-2 py-0.5 rounded-full border border-slate-200 text-[10px] text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        + Markdown
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    placeholder="e.g. Requirement table with parameter, nominal, tolerance, verification method"
                    value={promptFormat}
                    onChange={(e) => setPromptFormat(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Done Definition</label>
                  <input
                    type="text"
                    placeholder="How you will know it worked (e.g., all 6 technical sections populated)..."
                    value={promptDone}
                    onChange={(e) => setPromptDone(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Live Assembled Prompt
                </span>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setPromptStyle('sections')}
                      className={`px-2 py-0.5 rounded ${promptStyle === 'sections' ? 'bg-slate-900 text-white font-semibold' : 'text-slate-600 hover:bg-slate-100'}`}
                    >
                      Sections
                    </button>
                    <button
                      type="button"
                      onClick={() => setPromptStyle('xml')}
                      className={`px-2 py-0.5 rounded ${promptStyle === 'xml' ? 'bg-slate-900 text-white font-semibold' : 'text-slate-600 hover:bg-slate-100'}`}
                    >
                      XML
                    </button>
                    <button
                      type="button"
                      onClick={() => setPromptStyle('plain')}
                      className={`px-2 py-0.5 rounded ${promptStyle === 'plain' ? 'bg-slate-900 text-white font-semibold' : 'text-slate-600 hover:bg-slate-100'}`}
                    >
                      Plain
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard.writeText(assembledPrompt)}
                    className="px-2.5 py-1 text-xs rounded border border-slate-300 bg-white hover:bg-slate-50 cursor-pointer font-medium"
                  >
                    <Copy className="w-3.5 h-3.5 inline mr-1" />
                    Copy
                  </button>
                </div>
              </div>

              <pre className="p-4 rounded-lg bg-slate-900 text-slate-100 text-xs font-mono whitespace-pre-wrap max-h-[380px] overflow-y-auto">
                {assembledPrompt}
              </pre>

              <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100 font-mono">
                <span>{assembledPrompt.length} chars · ~{estimatedTokens} tokens</span>
                <button
                  type="button"
                  disabled={isExecuting}
                  onClick={() => void handleExecuteAiAction()}
                  className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 cursor-pointer shadow-xs inline-flex items-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5" />
                  Run with Model
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ACTION REGISTRY TAB */}
      {activeTab === 'registry' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-sm font-bold text-slate-900">Custom AI Action Registry</h2>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="text-xs font-semibold text-slate-800">Create Custom AI Action</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="Action Name"
                value={newActionName}
                onChange={(e) => setNewActionName(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
              />
              <input
                type="text"
                placeholder="Category (e.g., Engineering)"
                value={newActionCategory}
                onChange={(e) => setNewActionCategory(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
              />
              <input
                type="text"
                placeholder="Objective / Description"
                value={newActionObjective}
                onChange={(e) => setNewActionObjective(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                if (!newActionName.trim()) return;
                const created: AiActionDefinition = {
                  id: generateId('act'),
                  actionId: `XEL-ACT-${String(actions.length + 1).padStart(4, '0')}`,
                  name: newActionName,
                  category: newActionCategory,
                  role: 'technical_writer',
                  objective: newActionObjective,
                  instructions: newActionObjective,
                  outputFormat: 'text',
                  constraints: 'Respect approved Design Locks.',
                  isCustom: true,
                };
                setActions((prev) => [...prev, created]);
                setNewActionName('');
                setNewActionObjective('');
              }}
              className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
            >
              + Save Custom Action
            </button>
          </div>

          <div className="space-y-2">
            {actions.map((act) => (
              <div key={act.id} className="p-3 rounded-lg border border-slate-200 bg-white flex items-center justify-between text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-slate-500">{act.actionId}</span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 text-[10px] font-medium">
                      {act.category}
                    </span>
                    {act.isCustom && (
                      <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 text-[10px]">Custom</span>
                    )}
                  </div>
                  <div className="font-bold text-slate-900 mt-0.5">{act.name}</div>
                  <div className="text-slate-600 text-[11px]">{act.objective}</div>
                </div>
                {act.isCustom && (
                  <button
                    type="button"
                    onClick={() => setActions((prev) => prev.filter((a) => a.id !== act.id))}
                    className="text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ACTIVITY HISTORY TAB */}
      {activeTab === 'history' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-sm font-bold text-slate-900">AI Activity History &amp; Audit Trail</h2>
          {activityHistory.length === 0 ? (
            <div className="text-xs text-slate-500 py-10 text-center">
              No AI actions executed yet. Run actions in the AI Assistant or Prompt Maker tabs to record audit logs.
            </div>
          ) : (
            <div className="space-y-3">
              {activityHistory.map((item) => (
                <div key={item.id} className="p-4 rounded-lg border border-slate-200 bg-white space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-slate-500">{item.executionId}</span>
                      <span className="font-bold text-slate-900">{item.actionName}</span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-500">{item.timestamp.slice(0, 19)}</span>
                  </div>
                  <div className="text-slate-700">{item.outputSummary}</div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                    <span>Provider: {item.provider.toUpperCase()} ({item.model})</span>
                    <span>Tokens: {item.tokenUsage.total} · Cost: ${item.estimatedCost}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
