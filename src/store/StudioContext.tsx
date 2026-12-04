import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  GoogleAuthProvider,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
} from 'firebase/firestore';
import {
  auth,
  clearDriveAccessToken,
  db,
  getDriveAccessToken,
  googleAuthProvider,
  googleProvider,
  handleFirestoreError,
  OperationType,
  setDriveAccessToken,
  subscribeDriveTokenState,
} from '../firebase';
import {
  AppModule,
  BriefTemplateId,
  DesignBriefDocument,
  DesignDecisionRecord,
  DesignProject,
  DesignerProfile,
  DriveExportFormat,
  DriveExportSettings,
  FoundationDocumentTypeId,
  FoundationRecord,
  KnowledgeColumn,
  KnowledgePage,
  KnowledgeSourceItem,
  KnowledgeWhiteboardState,
  PendingDriveExportItem,
  ProjectAssetItem,
  ProjectComponentItem,
  ProjectMaterialItem,
  ProjectRelationshipItem,
  PrototypeRecord,
  RevisionSnapshot,
  SpecDisciplineId,
  SpecTemplateId,
  SpecificationDocument,
  StickyNoteItem,
  StickyNoteThemeId,
  VerificationReviewRecord,
} from '../types/spec';
import {
  DEFAULT_DESIGNER_PROFILE,
  buildEmptyDesignerProfile,
  createDesignBriefDocument,
  createDesignProject,
  createMilStdMainTemplateSpec,
  createPrototypeRecord,
  createSpecificationDocument,
  createUltratechStarterSpec,
  generateId,
} from '../data/defaultSpecData';
import {
  FoundationToSpecTransferSelection,
  buildSpecificationFromFoundation,
  createFoundationRecord as createRichFoundationRecord,
  createUltratechFoundationSample,
  normalizeFoundationRecord,
} from '../data/foundationData';
import {
  DEFAULT_STICKY_CATEGORIES,
  getFormattedStickyDate,
} from '../data/stickyNotesData';
import {
  DriveApiError,
  DriveAuthExpiredError,
  exportDesignBriefToGoogleDrive,
  exportSpecificationToGoogleDrive,
} from '../services/googleDriveExport';
import {
  appendKnowledgeBlocksToSpecification,
  buildSpecificationFromKnowledgePage,
  createKnowledgePage as createKnowledgePageFactory,
  createKnowledgeSourceItem as createKnowledgeSourceFactory,
  emptyKnowledgeLinkedRecords,
} from '../services/foundryKnowledgeService';

const GUEST_STORAGE_KEY = 'xelime_spec_studio_guest_v1';
const USER_CACHE_PREFIX = 'xelime_spec_studio_user_v1_';

interface WorkspaceCacheState {
  profile: DesignerProfile;
  projects: DesignProject[];
  specifications: SpecificationDocument[];
  designBriefs: DesignBriefDocument[];
  foundations: FoundationRecord[];
  prototypes: PrototypeRecord[];
  reviews: VerificationReviewRecord[];
  decisions: DesignDecisionRecord[];
  assets: ProjectAssetItem[];
  components: ProjectComponentItem[];
  materials: ProjectMaterialItem[];
  relationships: ProjectRelationshipItem[];
  knowledgePages: KnowledgePage[];
  knowledgeSources: KnowledgeSourceItem[];
  knowledgeWhiteboards: KnowledgeWhiteboardState[];
  snapshots: RevisionSnapshot[];
  stickyNotes: StickyNoteItem[];
  stickyCategories: string[];
  activeSpecId: string;
  activeBriefId: string;
  activeFoundationId: string;
  activeReviewId: string;
  activeKnowledgePageId: string;
  driveExportSettings: DriveExportSettings;
}

const DEFAULT_DRIVE_SETTINGS: DriveExportSettings = {
  autoExportOnSave: false,
  defaultFormat: 'pdf',
  organizeByProjectFolder: true,
};

function createEmptyCacheState(): WorkspaceCacheState {
  return {
    profile: buildEmptyDesignerProfile(),
    projects: [],
    specifications: [],
    designBriefs: [],
    foundations: [],
    prototypes: [],
    reviews: [],
    decisions: [],
    assets: [],
    components: [],
    materials: [],
    relationships: [],
    knowledgePages: [],
    knowledgeSources: [],
    knowledgeWhiteboards: [],
    snapshots: [],
    stickyNotes: [],
    stickyCategories: [...DEFAULT_STICKY_CATEGORIES],
    activeSpecId: '',
    activeBriefId: '',
    activeFoundationId: '',
    activeReviewId: '',
    activeKnowledgePageId: '',
    driveExportSettings: { ...DEFAULT_DRIVE_SETTINGS },
  };
}

function loadLocalWorkspace(key: string): WorkspaceCacheState {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return createEmptyCacheState();
    const parsed = JSON.parse(raw) as Partial<WorkspaceCacheState>;
    const base = createEmptyCacheState();
    return {
      ...base,
      ...parsed,
      profile: parsed.profile ? { ...DEFAULT_DESIGNER_PROFILE, ...parsed.profile } : base.profile,
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      specifications: Array.isArray(parsed.specifications) ? parsed.specifications : [],
      designBriefs: Array.isArray(parsed.designBriefs) ? parsed.designBriefs : [],
      foundations: Array.isArray(parsed.foundations)
        ? parsed.foundations.map(normalizeFoundationRecord)
        : [],
      prototypes: Array.isArray(parsed.prototypes) ? parsed.prototypes : [],
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
      decisions: Array.isArray(parsed.decisions) ? parsed.decisions : [],
      assets: Array.isArray(parsed.assets) ? parsed.assets : [],
      components: Array.isArray(parsed.components) ? parsed.components : [],
      materials: Array.isArray(parsed.materials) ? parsed.materials : [],
      relationships: Array.isArray(parsed.relationships) ? parsed.relationships : [],
      knowledgePages: Array.isArray(parsed.knowledgePages) ? parsed.knowledgePages : [],
      knowledgeSources: Array.isArray(parsed.knowledgeSources) ? parsed.knowledgeSources : [],
      knowledgeWhiteboards: Array.isArray(parsed.knowledgeWhiteboards) ? parsed.knowledgeWhiteboards : [],
      snapshots: Array.isArray(parsed.snapshots) ? parsed.snapshots : [],
      stickyNotes: Array.isArray(parsed.stickyNotes) ? parsed.stickyNotes : [],
      stickyCategories:
        Array.isArray(parsed.stickyCategories) && parsed.stickyCategories.length > 0
          ? parsed.stickyCategories
          : [...DEFAULT_STICKY_CATEGORIES],
      driveExportSettings: parsed.driveExportSettings
        ? { ...DEFAULT_DRIVE_SETTINGS, ...parsed.driveExportSettings }
        : { ...DEFAULT_DRIVE_SETTINGS },
    };
  } catch {
    return createEmptyCacheState();
  }
}

function saveLocalWorkspace(key: string, data: WorkspaceCacheState): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

function stripUndefined<T>(val: T): T {
  if (Array.isArray(val)) {
    return val.map((item) => {
      const cleaned = stripUndefined(item);
      // Firestore does not allow nested arrays (e.g. table rows: string[][])
      if (Array.isArray(cleaned)) {
        return { __fsCells: cleaned };
      }
      return cleaned;
    }) as unknown as T;
  }
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    Object.entries(val as Record<string, unknown>).forEach(([k, v]) => {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    });
    return out as T;
  }
  return val;
}

function restoreFirestoreNestedArrays<T>(val: T): T {
  if (Array.isArray(val)) {
    return val.map((item) => {
      if (
        item &&
        typeof item === 'object' &&
        !Array.isArray(item) &&
        '__fsCells' in (item as Record<string, unknown>) &&
        Array.isArray((item as Record<string, unknown>).__fsCells)
      ) {
        return restoreFirestoreNestedArrays((item as Record<string, unknown>).__fsCells);
      }
      return restoreFirestoreNestedArrays(item);
    }) as unknown as T;
  }
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    Object.entries(val as Record<string, unknown>).forEach(([k, v]) => {
      out[k] = restoreFirestoreNestedArrays(v);
    });
    return out as T;
  }
  return val;
}

interface StudioContextValue {
  user: User | null;
  isGuest: boolean;
  authLoading: boolean;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  syncError: string | null;
  activeModule: AppModule;
  setActiveModule: (mod: AppModule) => void;

  profile: DesignerProfile;
  updateProfile: (patch: Partial<DesignerProfile>) => void;

  projects: DesignProject[];
  addProject: (project?: Partial<DesignProject>) => DesignProject;
  updateProject: (id: string, patch: Partial<DesignProject>) => void;
  deleteProject: (id: string) => void;

  specifications: SpecificationDocument[];
  activeSpecId: string;
  setActiveSpecId: (id: string) => void;
  activeSpecification: SpecificationDocument | undefined;
  createSpecification: (options?: {
    name?: string;
    disciplineProfile?: SpecDisciplineId;
    template?: SpecTemplateId;
    projectId?: string;
    starterTemplate?: 'blank' | 'ultratech' | 'discipline' | 'mil_std_main';
  }) => SpecificationDocument;
  importSpecification: (spec: SpecificationDocument) => SpecificationDocument;
  updateSpecification: (id: string, updater: SpecificationDocument | ((prev: SpecificationDocument) => SpecificationDocument)) => void;
  duplicateSpecification: (id: string) => SpecificationDocument | undefined;
  deleteSpecification: (id: string) => void;
  incrementSpecificationRevision: (id: string, summaryOfChanges: string, affectedSections?: string) => void;

  designBriefs: DesignBriefDocument[];
  activeBriefId: string;
  setActiveBriefId: (id: string) => void;
  activeDesignBrief: DesignBriefDocument | undefined;
  createDesignBrief: (options?: {
    title?: string;
    disciplineProfile?: SpecDisciplineId;
    template?: BriefTemplateId;
    projectId?: string;
    linkedSpecId?: string;
  }) => DesignBriefDocument;
  updateDesignBrief: (id: string, updater: DesignBriefDocument | ((prev: DesignBriefDocument) => DesignBriefDocument)) => void;
  duplicateDesignBrief: (id: string) => DesignBriefDocument | undefined;
  deleteDesignBrief: (id: string) => void;

  foundations: FoundationRecord[];
  activeFoundationId: string;
  setActiveFoundationId: (id: string) => void;
  activeFoundation: FoundationRecord | undefined;
  createFoundation: (options?: {
    projectId?: string;
    title?: string;
    documentType?: FoundationDocumentTypeId;
    sampleUltratech?: boolean;
  }) => FoundationRecord;
  updateFoundation: (
    id: string,
    updater: FoundationRecord | ((prev: FoundationRecord) => FoundationRecord)
  ) => void;
  duplicateFoundation: (id: string) => FoundationRecord | undefined;
  saveFoundation: (record: FoundationRecord) => void;
  deleteFoundation: (id: string) => void;
  createSpecificationFromFoundation: (
    foundationId: string,
    selection?: Partial<FoundationToSpecTransferSelection>
  ) => SpecificationDocument | undefined;

  prototypes: PrototypeRecord[];
  addPrototype: (proto?: Partial<PrototypeRecord>) => PrototypeRecord;
  updatePrototype: (id: string, patch: Partial<PrototypeRecord>) => void;
  deletePrototype: (id: string) => void;

  decisions: DesignDecisionRecord[];
  addDecision: (partial?: Partial<DesignDecisionRecord>) => DesignDecisionRecord;
  updateDecision: (id: string, patch: Partial<DesignDecisionRecord>) => void;
  deleteDecision: (id: string) => void;

  assets: ProjectAssetItem[];
  addAsset: (partial?: Partial<ProjectAssetItem>) => ProjectAssetItem;
  updateAsset: (id: string, patch: Partial<ProjectAssetItem>) => void;
  deleteAsset: (id: string) => void;

  components: ProjectComponentItem[];
  addComponent: (partial?: Partial<ProjectComponentItem>) => ProjectComponentItem;
  updateComponent: (id: string, patch: Partial<ProjectComponentItem>) => void;
  deleteComponent: (id: string) => void;

  materials: ProjectMaterialItem[];
  addMaterial: (partial?: Partial<ProjectMaterialItem>) => ProjectMaterialItem;
  updateMaterial: (id: string, patch: Partial<ProjectMaterialItem>) => void;
  deleteMaterial: (id: string) => void;

  relationships: ProjectRelationshipItem[];
  addRelationship: (partial: Partial<ProjectRelationshipItem>) => ProjectRelationshipItem;
  deleteRelationship: (id: string) => void;

  // Phase 5.1 Knowledge Workspace
  knowledgePages: KnowledgePage[];
  activeKnowledgePageId: string;
  setActiveKnowledgePageId: (id: string) => void;
  activeKnowledgePage: KnowledgePage | undefined;
  createKnowledgePage: (options?: {
    projectId?: string;
    parentPageId?: string | null;
    title?: string;
    subtitle?: string;
    columns?: KnowledgeColumn[];
    tags?: string[];
  }) => KnowledgePage;
  updateKnowledgePage: (
    id: string,
    updater: KnowledgePage | ((prev: KnowledgePage) => KnowledgePage)
  ) => void;
  duplicateKnowledgePage: (id: string) => KnowledgePage | undefined;
  deleteKnowledgePage: (id: string) => void;

  knowledgeSources: KnowledgeSourceItem[];
  addKnowledgeSource: (options: {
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
  updateKnowledgeSource: (id: string, patch: Partial<KnowledgeSourceItem>) => void;
  deleteKnowledgeSource: (id: string) => void;

  knowledgeWhiteboards: KnowledgeWhiteboardState[];
  saveKnowledgeWhiteboard: (board: KnowledgeWhiteboardState) => void;

  createSpecificationFromKnowledge: (
    pageId: string,
    selectedBlockIds?: string[],
    specName?: string
  ) => SpecificationDocument | undefined;
  appendKnowledgeToSpecification: (
    pageId: string,
    targetSpecId: string,
    selectedBlockIds?: string[]
  ) => SpecificationDocument | undefined;

  reviews: VerificationReviewRecord[];
  activeReviewId: string;
  setActiveReviewId: (id: string) => void;
  saveReview: (review: VerificationReviewRecord) => void;
  deleteReview: (id: string) => void;

  snapshots: RevisionSnapshot[];
  createSnapshot: (kind: 'specification' | 'brief', docId: string, label: string) => RevisionSnapshot | undefined;
  restoreSnapshot: (snapshotId: string) => void;
  deleteSnapshot: (snapshotId: string) => void;

  stickyNotes: StickyNoteItem[];
  stickyCategories: string[];
  addStickyNote: (input: {
    title: string;
    body: string;
    category?: string;
    theme?: StickyNoteThemeId;
    bannerType?: string;
    customImage?: string | null;
  }) => StickyNoteItem;
  updateStickyNote: (id: string, patch: Partial<StickyNoteItem>) => void;
  deleteStickyNote: (id: string) => void;
  addStickyCategory: (name: string) => void;
  clearStickyNotes: () => void;
  isStickyNotesOpen: boolean;
  isStickyNotesMinimized: boolean;
  openStickyNotes: () => void;
  closeStickyNotes: () => void;
  minimizeStickyNotes: () => void;
  restoreStickyNotes: () => void;

  driveConnected: boolean;
  driveError: string | null;
  clearDriveError: () => void;
  driveExportSettings: DriveExportSettings;
  updateDriveExportSettings: (patch: Partial<DriveExportSettings>) => void;
  pendingDriveExports: PendingDriveExportItem[];
  isFlushingDriveQueue: boolean;
  connectGoogleDrive: () => Promise<boolean>;
  exportSpecToDrive: (specId: string, format?: DriveExportFormat) => Promise<void>;
  exportBriefToDrive: (briefId: string, format?: DriveExportFormat) => Promise<void>;
  flushPendingDriveExports: () => Promise<void>;

  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  enterGuestMode: () => void;
  exitGuestMode: () => void;
  resetWorkspaceData: () => Promise<void>;
}

const StudioContext = createContext<StudioContextValue | null>(null);

export function StudioProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isGuest, setIsGuest] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('xelime_guest_mode') === 'true';
    } catch {
      return false;
    }
  });
  const [authLoading, setAuthLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [activeModule, setActiveModule] = useState<AppModule>('specifications');

  const [state, setState] = useState<WorkspaceCacheState>(() => createEmptyCacheState());

  // Sticky Notes popup window state
  const [isStickyNotesOpen, setIsStickyNotesOpen] = useState(false);
  const [isStickyNotesMinimized, setIsStickyNotesMinimized] = useState(false);

  // Google Drive state
  const [driveConnected, setDriveConnected] = useState<boolean>(() => Boolean(getDriveAccessToken()));
  const [driveError, setDriveError] = useState<string | null>(null);
  const [pendingDriveExports, setPendingDriveExports] = useState<PendingDriveExportItem[]>([]);
  const [isFlushingDriveQueue, setIsFlushingDriveQueue] = useState(false);

  const storageKey = user ? `${USER_CACHE_PREFIX}${user.uid}` : GUEST_STORAGE_KEY;
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    return subscribeDriveTokenState(setDriveConnected);
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setUser(fbUser);
      setAuthLoading(false);
      if (fbUser) {
        setIsGuest(false);
        try {
          sessionStorage.removeItem('xelime_guest_mode');
        } catch {
          // ignore
        }
        const cached = loadLocalWorkspace(`${USER_CACHE_PREFIX}${fbUser.uid}`);
        setState(cached);
      } else if (isGuest) {
        setState(loadLocalWorkspace(GUEST_STORAGE_KEY));
      } else {
        setState(createEmptyCacheState());
      }
    });
    return () => unsub();
  }, [isGuest]);

  // Persist locally whenever state changes for active user or guest
  useEffect(() => {
    if (authLoading || (!user && !isGuest)) return;
    saveLocalWorkspace(storageKey, state);
  }, [state, storageKey, authLoading, user, isGuest]);

  // Firestore real-time subscriptions when signed in
  useEffect(() => {
    if (!user) return;
    const uid = user.uid;
    setSyncStatus('syncing');
    setSyncError(null);

    const handleErr = (err: unknown, op: OperationType, path: string) => {
      setSyncStatus('error');
      setSyncError(err instanceof Error ? err.message : 'Cloud sync error');
      try {
        handleFirestoreError(err, op, path);
      } catch {
        // Already logged
      }
    };

    const unsubs: Array<() => void> = [];

    unsubs.push(
      onSnapshot(
        doc(db, 'users', uid, 'profile', 'master'),
        (snap) => {
          if (snap.exists()) {
            const p = snap.data() as DesignerProfile;
            setState((prev) => ({ ...prev, profile: { ...DEFAULT_DESIGNER_PROFILE, ...p } }));
          }
          setSyncStatus('synced');
        },
        (err) => handleErr(err, OperationType.GET, `users/${uid}/profile/master`)
      )
    );

    const subscribeCol = <T extends { id: string }>(
      colName: string,
      key: keyof WorkspaceCacheState
    ) => {
      unsubs.push(
        onSnapshot(
          collection(db, 'users', uid, colName),
          (snap) => {
            const items = snap.docs.map((d) => restoreFirestoreNestedArrays(d.data() as T));
            setState((prev) => ({ ...prev, [key]: items }));
            setSyncStatus('synced');
          },
          (err) => handleErr(err, OperationType.LIST, `users/${uid}/${colName}`)
        )
      );
    };

    subscribeCol<DesignProject>('projects', 'projects');
    subscribeCol<SpecificationDocument>('specifications', 'specifications');
    subscribeCol<DesignBriefDocument>('designBriefs', 'designBriefs');
    unsubs.push(
      onSnapshot(
        collection(db, 'users', uid, 'foundations'),
        (snap) => {
          const items = snap.docs.map((d) =>
            normalizeFoundationRecord(restoreFirestoreNestedArrays(d.data() as FoundationRecord))
          );
          setState((prev) => ({ ...prev, foundations: items }));
          setSyncStatus('synced');
        },
        (err) => handleErr(err, OperationType.LIST, `users/${uid}/foundations`)
      )
    );
    subscribeCol<PrototypeRecord>('prototypes', 'prototypes');
    subscribeCol<VerificationReviewRecord>('reviews', 'reviews');
    subscribeCol<DesignDecisionRecord>('decisions', 'decisions');
    subscribeCol<ProjectAssetItem>('assets', 'assets');
    subscribeCol<ProjectComponentItem>('components', 'components');
    subscribeCol<ProjectMaterialItem>('materials', 'materials');
    subscribeCol<ProjectRelationshipItem>('relationships', 'relationships');
    subscribeCol<KnowledgePage>('knowledgePages', 'knowledgePages');
    subscribeCol<KnowledgeSourceItem>('knowledgeSources', 'knowledgeSources');
    subscribeCol<KnowledgeWhiteboardState>('knowledgeWhiteboards', 'knowledgeWhiteboards');
    subscribeCol<RevisionSnapshot>('snapshots', 'snapshots');
    subscribeCol<StickyNoteItem>('stickyNotes', 'stickyNotes');

    unsubs.push(
      onSnapshot(
        doc(db, 'users', uid, 'workspace', 'meta'),
        (snap) => {
          if (snap.exists()) {
            const meta = snap.data() as {
              activeSpecId?: string;
              activeBriefId?: string;
              activeFoundationId?: string;
              activeReviewId?: string;
              activeKnowledgePageId?: string;
              driveExportSettings?: DriveExportSettings;
              stickyCategories?: string[];
            };
            setState((prev) => ({
              ...prev,
              activeSpecId: meta.activeSpecId ?? prev.activeSpecId,
              activeBriefId: meta.activeBriefId ?? prev.activeBriefId,
              activeFoundationId: meta.activeFoundationId ?? prev.activeFoundationId,
              activeReviewId: meta.activeReviewId ?? prev.activeReviewId,
              activeKnowledgePageId: meta.activeKnowledgePageId ?? prev.activeKnowledgePageId,
              driveExportSettings: meta.driveExportSettings
                ? { ...DEFAULT_DRIVE_SETTINGS, ...meta.driveExportSettings }
                : prev.driveExportSettings,
              stickyCategories:
                Array.isArray(meta.stickyCategories) && meta.stickyCategories.length > 0
                  ? meta.stickyCategories
                  : prev.stickyCategories,
            }));
          }
          setSyncStatus('synced');
        },
        (err) => handleErr(err, OperationType.GET, `users/${uid}/workspace/meta`)
      )
    );

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [user]);

  const syncDoc = useCallback(
    async (pathSegments: [string, ...string[]], payload: unknown) => {
      if (!user) return;
      try {
        setSyncStatus('syncing');
        const ref = doc(db, 'users', user.uid, ...pathSegments);
        await setDoc(ref, stripUndefined(payload) as Record<string, unknown>, { merge: true });
        setSyncStatus('synced');
      } catch (err) {
        setSyncStatus('error');
        setSyncError(err instanceof Error ? err.message : 'Could not save to cloud.');
      }
    },
    [user]
  );

  const removeDoc = useCallback(
    async (colName: string, docId: string) => {
      if (!user) return;
      try {
        setSyncStatus('syncing');
        await deleteDoc(doc(db, 'users', user.uid, colName, docId));
        setSyncStatus('synced');
      } catch (err) {
        setSyncStatus('error');
        setSyncError(err instanceof Error ? err.message : 'Could not delete from cloud.');
      }
    },
    [user]
  );

  const syncWorkspaceMeta = useCallback(
    (patch: Record<string, unknown>) => {
      if (!user) return;
      void syncDoc(['workspace', 'meta'], {
        ...patch,
        updatedAt: new Date().toISOString(),
      });
    },
    [user, syncDoc]
  );

  // Profile
  const updateProfile = useCallback(
    (patch: Partial<DesignerProfile>) => {
      const next: DesignerProfile = {
        ...stateRef.current.profile,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, profile: next }));
      void syncDoc(['profile', 'master'], next);
    },
    [syncDoc]
  );

  // Projects
  const addProject = useCallback(
    (partial?: Partial<DesignProject>) => {
      const created = createDesignProject({
        organization: stateRef.current.profile.organization || 'XELIME',
        designer: stateRef.current.profile.designerName || '',
        department: stateRef.current.profile.department || 'Industrial Design',
        measurementSystem: stateRef.current.profile.defaultMeasurementSystem || 'Metric',
        disciplineProfile: stateRef.current.profile.defaultDiscipline || 'industrial_design',
        designClassification: stateRef.current.profile.defaultClassification || 'Consumer Product',
        projectId: `XEL-PRJ-${String(stateRef.current.projects.length + 1).padStart(4, '0')}`,
        ...partial,
      });
      setState((prev) => ({ ...prev, projects: [created, ...prev.projects] }));
      void syncDoc(['projects', created.id], created);
      return created;
    },
    [syncDoc]
  );

  const updateProject = useCallback(
    (id: string, patch: Partial<DesignProject>) => {
      let updated: DesignProject | null = null;
      setState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => {
          if (p.id !== id) return p;
          updated = { ...p, ...patch, updatedAt: new Date().toISOString() };
          return updated;
        }),
      }));
      if (updated) {
        void syncDoc(['projects', id], updated);
      }
    },
    [syncDoc]
  );

  const deleteProject = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        projects: prev.projects.filter((p) => p.id !== id),
      }));
      void removeDoc('projects', id);
    },
    [removeDoc]
  );

  // Specifications
  const setActiveSpecId = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, activeSpecId: id }));
      syncWorkspaceMeta({ activeSpecId: id });
    },
    [syncWorkspaceMeta]
  );

  const createSpecification = useCallback(
    (options?: {
      name?: string;
      disciplineProfile?: SpecDisciplineId;
      template?: SpecTemplateId;
      projectId?: string;
      starterTemplate?: 'blank' | 'ultratech' | 'discipline' | 'mil_std_main';
    }) => {
      const project = options?.projectId
        ? stateRef.current.projects.find((p) => p.id === options.projectId)
        : undefined;
      const docNum = `XEL-DTL-${String(stateRef.current.specifications.length + 1).padStart(4, '0')}`;
      const spec =
        options?.starterTemplate === 'ultratech'
          ? createUltratechStarterSpec(stateRef.current.profile, project)
          : options?.starterTemplate === 'mil_std_main'
            ? createMilStdMainTemplateSpec(stateRef.current.profile, project)
            : createSpecificationDocument({
                name: options?.name,
                disciplineProfile: options?.disciplineProfile,
                template: options?.template,
                profile: stateRef.current.profile,
                project,
                documentId: docNum,
                starterContent: options?.starterTemplate !== 'blank',
              });

      setState((prev) => ({
        ...prev,
        specifications: [spec, ...prev.specifications],
        activeSpecId: spec.id,
      }));
      void syncDoc(['specifications', spec.id], spec);
      syncWorkspaceMeta({ activeSpecId: spec.id });
      return spec;
    },
    [syncDoc, syncWorkspaceMeta]
  );

  const importSpecification = useCallback(
    (spec: SpecificationDocument) => {
      const now = new Date().toISOString();
      const imported: SpecificationDocument = {
        ...spec,
        id: generateId('spec'),
        createdAt: now,
        updatedAt: now,
        identity: {
          ...spec.identity,
          createdAt: now,
          updatedAt: now,
        },
      };
      setState((prev) => ({
        ...prev,
        specifications: [imported, ...prev.specifications],
        activeSpecId: imported.id,
      }));
      void syncDoc(['specifications', imported.id], imported);
      syncWorkspaceMeta({ activeSpecId: imported.id });
      return imported;
    },
    [syncDoc, syncWorkspaceMeta]
  );

  const updateSpecification = useCallback(
    (
      id: string,
      updater:
        | SpecificationDocument
        | ((prev: SpecificationDocument) => SpecificationDocument)
    ) => {
      let nextDoc: SpecificationDocument | null = null;
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        specifications: prev.specifications.map((s) => {
          if (s.id !== id) return s;
          const computed = typeof updater === 'function' ? updater(s) : updater;
          nextDoc = {
            ...computed,
            identity: {
              ...computed.identity,
              updatedAt: now,
            },
            updatedAt: now,
          };
          return nextDoc;
        }),
      }));
      if (nextDoc) {
        void syncDoc(['specifications', id], nextDoc);
      }
    },
    [syncDoc]
  );

  const duplicateSpecification = useCallback(
    (id: string) => {
      const source = stateRef.current.specifications.find((s) => s.id === id);
      if (!source) return undefined;
      const now = new Date().toISOString();
      const copy: SpecificationDocument = {
        ...JSON.parse(JSON.stringify(source)),
        id: generateId('spec'),
        name: `${source.name} (Copy)`,
        driveFileId: undefined,
        driveWebViewLink: undefined,
        driveExportedAt: undefined,
        driveSyncStatus: undefined,
        createdAt: now,
        updatedAt: now,
      };
      copy.identity.createdAt = now;
      copy.identity.updatedAt = now;
      setState((prev) => ({
        ...prev,
        specifications: [copy, ...prev.specifications],
        activeSpecId: copy.id,
      }));
      void syncDoc(['specifications', copy.id], copy);
      syncWorkspaceMeta({ activeSpecId: copy.id });
      return copy;
    },
    [syncDoc, syncWorkspaceMeta]
  );

  const deleteSpecification = useCallback(
    (id: string) => {
      setState((prev) => {
        const remaining = prev.specifications.filter((s) => s.id !== id);
        const nextActive =
          prev.activeSpecId === id ? remaining[0]?.id || '' : prev.activeSpecId;
        if (nextActive !== prev.activeSpecId) {
          syncWorkspaceMeta({ activeSpecId: nextActive });
        }
        return {
          ...prev,
          specifications: remaining,
          activeSpecId: nextActive,
        };
      });
      void removeDoc('specifications', id);
    },
    [removeDoc, syncWorkspaceMeta]
  );

  const incrementSpecificationRevision = useCallback(
    (id: string, summaryOfChanges: string, affectedSections = 'Part III') => {
      const existing = stateRef.current.specifications.find((s) => s.id === id);
      if (!existing) return;

      // Save snapshot of current revision first
      const snapshot: RevisionSnapshot = {
        id: generateId('snap'),
        documentKind: 'specification',
        documentId: existing.id,
        label: `Rev ${existing.identity.documentRevision} — ${existing.name}`,
        snapshotData: JSON.parse(JSON.stringify(existing)) as SpecificationDocument,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, snapshots: [snapshot, ...prev.snapshots] }));
      void syncDoc(['snapshots', snapshot.id], snapshot);

      const curRev = existing.identity.documentRevision.trim() || 'A';
      const nextRev =
        curRev.length === 1 && curRev >= 'A' && curRev < 'Z'
          ? String.fromCharCode(curRev.charCodeAt(0) + 1)
          : `${curRev}.1`;
      const today = new Date().toISOString().slice(0, 10);
      const author =
        existing.identity.designer || stateRef.current.profile.designerName || 'Designer';

      updateSpecification(id, (prev) => ({
        ...prev,
        identity: {
          ...prev.identity,
          documentRevision: nextRev,
        },
        part2: {
          ...prev.part2,
          revisionLog: [
            ...prev.part2.revisionLog,
            {
              id: generateId('rev'),
              revision: nextRev,
              date: today,
              author,
              summaryOfChanges: summaryOfChanges.trim() || `Updated to Revision ${nextRev}`,
              affectedSections,
            },
          ],
          pageControlTable: prev.part2.pageControlTable.map((row) => ({
            ...row,
            revision: nextRev,
            date: today,
          })),
        },
      }));
    },
    [syncDoc, updateSpecification]
  );

  // Design Briefs
  const setActiveBriefId = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, activeBriefId: id }));
      syncWorkspaceMeta({ activeBriefId: id });
    },
    [syncWorkspaceMeta]
  );

  const createDesignBrief = useCallback(
    (options?: {
      title?: string;
      disciplineProfile?: SpecDisciplineId;
      template?: BriefTemplateId;
      projectId?: string;
      linkedSpecId?: string;
    }) => {
      const project = options?.projectId
        ? stateRef.current.projects.find((p) => p.id === options.projectId)
        : undefined;
      const linkedSpec = options?.linkedSpecId
        ? stateRef.current.specifications.find((s) => s.id === options.linkedSpecId)
        : undefined;
      const brief = createDesignBriefDocument({
        title: options?.title,
        disciplineProfile: options?.disciplineProfile,
        template: options?.template,
        profile: stateRef.current.profile,
        project,
        linkedSpec,
      });
      setState((prev) => ({
        ...prev,
        designBriefs: [brief, ...prev.designBriefs],
        activeBriefId: brief.id,
      }));
      void syncDoc(['designBriefs', brief.id], brief);
      syncWorkspaceMeta({ activeBriefId: brief.id });
      return brief;
    },
    [syncDoc, syncWorkspaceMeta]
  );

  const updateDesignBrief = useCallback(
    (
      id: string,
      updater: DesignBriefDocument | ((prev: DesignBriefDocument) => DesignBriefDocument)
    ) => {
      let nextBrief: DesignBriefDocument | null = null;
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        designBriefs: prev.designBriefs.map((b) => {
          if (b.id !== id) return b;
          const computed = typeof updater === 'function' ? updater(b) : updater;
          nextBrief = { ...computed, updatedAt: now };
          return nextBrief;
        }),
      }));
      if (nextBrief) {
        void syncDoc(['designBriefs', id], nextBrief);
      }
    },
    [syncDoc]
  );

  const duplicateDesignBrief = useCallback(
    (id: string) => {
      const source = stateRef.current.designBriefs.find((b) => b.id === id);
      if (!source) return undefined;
      const now = new Date().toISOString();
      const copy: DesignBriefDocument = {
        ...JSON.parse(JSON.stringify(source)),
        id: generateId('brief'),
        title: `${source.title} (Copy)`,
        driveFileId: undefined,
        driveWebViewLink: undefined,
        driveExportedAt: undefined,
        driveSyncStatus: undefined,
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        designBriefs: [copy, ...prev.designBriefs],
        activeBriefId: copy.id,
      }));
      void syncDoc(['designBriefs', copy.id], copy);
      syncWorkspaceMeta({ activeBriefId: copy.id });
      return copy;
    },
    [syncDoc, syncWorkspaceMeta]
  );

  const deleteDesignBrief = useCallback(
    (id: string) => {
      setState((prev) => {
        const remaining = prev.designBriefs.filter((b) => b.id !== id);
        const nextActive =
          prev.activeBriefId === id ? remaining[0]?.id || '' : prev.activeBriefId;
        if (nextActive !== prev.activeBriefId) {
          syncWorkspaceMeta({ activeBriefId: nextActive });
        }
        return {
          ...prev,
          designBriefs: remaining,
          activeBriefId: nextActive,
        };
      });
      void removeDoc('designBriefs', id);
    },
    [removeDoc, syncWorkspaceMeta]
  );

  // Foundations (Phase 2 Design Foundation Builder)
  const setActiveFoundationId = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, activeFoundationId: id }));
      syncWorkspaceMeta({ activeFoundationId: id });
    },
    [syncWorkspaceMeta]
  );

  const createFoundation = useCallback(
    (options?: {
      projectId?: string;
      title?: string;
      documentType?: FoundationDocumentTypeId;
      sampleUltratech?: boolean;
    }) => {
      const project = options?.projectId
        ? stateRef.current.projects.find((p) => p.id === options.projectId)
        : stateRef.current.projects[0];
      const nextNum = stateRef.current.foundations.length + 1;
      const created = options?.sampleUltratech
        ? createUltratechFoundationSample(project, stateRef.current.profile)
        : createRichFoundationRecord(project?.id || '', options?.title || 'Design Foundation Document', {
            documentType: options?.documentType,
            project,
            profile: stateRef.current.profile,
            docNumber: nextNum,
          });
      setState((prev) => ({
        ...prev,
        foundations: [created, ...prev.foundations],
        activeFoundationId: created.id,
      }));
      void syncDoc(['foundations', created.id], created);
      syncWorkspaceMeta({ activeFoundationId: created.id });
      return created;
    },
    [syncDoc, syncWorkspaceMeta]
  );

  const updateFoundation = useCallback(
    (
      id: string,
      updater: FoundationRecord | ((prev: FoundationRecord) => FoundationRecord)
    ) => {
      let nextRec: FoundationRecord | null = null;
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        foundations: prev.foundations.map((f) => {
          if (f.id !== id) return f;
          const computed = typeof updater === 'function' ? updater(f) : updater;
          nextRec = normalizeFoundationRecord({
            ...computed,
            updatedAt: now,
          });
          return nextRec;
        }),
      }));
      if (nextRec) {
        void syncDoc(['foundations', id], nextRec);
      }
    },
    [syncDoc]
  );

  const duplicateFoundation = useCallback(
    (id: string) => {
      const source = stateRef.current.foundations.find((f) => f.id === id);
      if (!source) return undefined;
      const now = new Date().toISOString();
      const copy = normalizeFoundationRecord({
        ...(JSON.parse(JSON.stringify(source)) as FoundationRecord),
        id: generateId('fnd'),
        title: `${source.title} (Copy)`,
        createdAt: now,
        updatedAt: now,
      });
      setState((prev) => ({
        ...prev,
        foundations: [copy, ...prev.foundations],
        activeFoundationId: copy.id,
      }));
      void syncDoc(['foundations', copy.id], copy);
      syncWorkspaceMeta({ activeFoundationId: copy.id });
      return copy;
    },
    [syncDoc, syncWorkspaceMeta]
  );

  const saveFoundation = useCallback(
    (record: FoundationRecord) => {
      const updated = normalizeFoundationRecord({
        ...record,
        id: record.id || createRichFoundationRecord(record.projectId).id,
        updatedAt: new Date().toISOString(),
      });
      setState((prev) => {
        const exists = prev.foundations.some((f) => f.id === updated.id);
        return {
          ...prev,
          foundations: exists
            ? prev.foundations.map((f) => (f.id === updated.id ? updated : f))
            : [updated, ...prev.foundations],
          activeFoundationId: updated.id,
        };
      });
      void syncDoc(['foundations', updated.id], updated);
      syncWorkspaceMeta({ activeFoundationId: updated.id });
    },
    [syncDoc, syncWorkspaceMeta]
  );

  const deleteFoundation = useCallback(
    (id: string) => {
      setState((prev) => {
        const remaining = prev.foundations.filter((f) => f.id !== id);
        const nextActive =
          prev.activeFoundationId === id ? remaining[0]?.id || '' : prev.activeFoundationId;
        if (nextActive !== prev.activeFoundationId) {
          syncWorkspaceMeta({ activeFoundationId: nextActive });
        }
        return {
          ...prev,
          foundations: remaining,
          activeFoundationId: nextActive,
        };
      });
      void removeDoc('foundations', id);
    },
    [removeDoc, syncWorkspaceMeta]
  );

  const createSpecificationFromFoundation = useCallback(
    (
      foundationId: string,
      selection?: Partial<FoundationToSpecTransferSelection>
    ) => {
      const fnd = stateRef.current.foundations.find((f) => f.id === foundationId);
      if (!fnd) return undefined;
      const project = fnd.projectId
        ? stateRef.current.projects.find((p) => p.id === fnd.projectId)
        : undefined;
      const spec = buildSpecificationFromFoundation({
        foundation: fnd,
        project,
        profile: stateRef.current.profile,
        selection,
        docNumber: stateRef.current.specifications.length + 1,
      });

      setState((prev) => ({
        ...prev,
        specifications: [spec, ...prev.specifications],
        activeSpecId: spec.id,
      }));
      void syncDoc(['specifications', spec.id], spec);
      syncWorkspaceMeta({ activeSpecId: spec.id });

      updateFoundation(fnd.id, (prev) => ({
        ...prev,
        linkedSpecId: spec.id,
        lifecycleStage: 'GENERATE SPECIFICATION',
      }));

      return spec;
    },
    [syncDoc, syncWorkspaceMeta, updateFoundation]
  );

  // Prototypes (Phase 1 starter workspace)
  const addPrototype = useCallback(
    (partial?: Partial<PrototypeRecord>) => {
      const created = createPrototypeRecord({
        prototypeCode: `XEL-PRT-${String(stateRef.current.prototypes.length + 1).padStart(3, '0')}`,
        ...partial,
      });
      setState((prev) => ({ ...prev, prototypes: [created, ...prev.prototypes] }));
      void syncDoc(['prototypes', created.id], created);
      return created;
    },
    [syncDoc]
  );

  const updatePrototype = useCallback(
    (id: string, patch: Partial<PrototypeRecord>) => {
      let updated: PrototypeRecord | null = null;
      setState((prev) => ({
        ...prev,
        prototypes: prev.prototypes.map((p) => {
          if (p.id !== id) return p;
          updated = { ...p, ...patch, updatedAt: new Date().toISOString() };
          return updated;
        }),
      }));
      if (updated) {
        void syncDoc(['prototypes', id], updated);
      }
    },
    [syncDoc]
  );

  const deletePrototype = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        prototypes: prev.prototypes.filter((p) => p.id !== id),
      }));
      void removeDoc('prototypes', id);
    },
    [removeDoc]
  );

  // Reviews
  const setActiveReviewId = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, activeReviewId: id }));
      syncWorkspaceMeta({ activeReviewId: id });
    },
    [syncWorkspaceMeta]
  );

  const saveReview = useCallback(
    (review: VerificationReviewRecord) => {
      const next: VerificationReviewRecord = {
        ...review,
        updatedAt: new Date().toISOString(),
      };
      setState((prev) => {
        const exists = prev.reviews.some((r) => r.id === next.id);
        return {
          ...prev,
          reviews: exists
            ? prev.reviews.map((r) => (r.id === next.id ? next : r))
            : [next, ...prev.reviews],
          activeReviewId: next.id,
        };
      });
      void syncDoc(['reviews', next.id], next);
      syncWorkspaceMeta({ activeReviewId: next.id });
    },
    [syncDoc, syncWorkspaceMeta]
  );

  const deleteReview = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        reviews: prev.reviews.filter((r) => r.id !== id),
        activeReviewId: prev.activeReviewId === id ? '' : prev.activeReviewId,
      }));
      void removeDoc('reviews', id);
    },
    [removeDoc]
  );

  // Snapshots
  const createSnapshot = useCallback(
    (kind: 'specification' | 'brief', docId: string, label: string) => {
      const target =
        kind === 'specification'
          ? stateRef.current.specifications.find((s) => s.id === docId)
          : stateRef.current.designBriefs.find((b) => b.id === docId);
      if (!target) return undefined;
      const snap: RevisionSnapshot = {
        id: generateId('snap'),
        documentKind: kind,
        documentId: docId,
        label,
        snapshotData: JSON.parse(JSON.stringify(target)),
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, snapshots: [snap, ...prev.snapshots] }));
      void syncDoc(['snapshots', snap.id], snap);
      return snap;
    },
    [syncDoc]
  );

  const restoreSnapshot = useCallback(
    (snapshotId: string) => {
      const snap = stateRef.current.snapshots.find((s) => s.id === snapshotId);
      if (!snap) return;
      if (snap.documentKind === 'specification') {
        const restored = snap.snapshotData as SpecificationDocument;
        updateSpecification(snap.documentId, restored);
      } else {
        const restored = snap.snapshotData as DesignBriefDocument;
        updateDesignBrief(snap.documentId, restored);
      }
    },
    [updateDesignBrief, updateSpecification]
  );

  const deleteSnapshot = useCallback(
    (snapshotId: string) => {
      setState((prev) => ({
        ...prev,
        snapshots: prev.snapshots.filter((s) => s.id !== snapshotId),
      }));
      void removeDoc('snapshots', snapshotId);
    },
    [removeDoc]
  );

  // Sticky Notes
  const addStickyNote = useCallback(
    (input: {
      title: string;
      body: string;
      category?: string;
      theme?: StickyNoteThemeId;
      bannerType?: string;
      customImage?: string | null;
    }) => {
      const now = new Date().toISOString();
      const note: StickyNoteItem = {
        id: generateId('note'),
        theme: input.theme || 'yellow',
        category: input.category || 'Ideas',
        date: getFormattedStickyDate(),
        bannerType: input.bannerType,
        customImage: input.customImage ?? null,
        title: input.title,
        body: input.body,
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => ({ ...prev, stickyNotes: [note, ...prev.stickyNotes] }));
      void syncDoc(['stickyNotes', note.id], note);
      return note;
    },
    [syncDoc]
  );

  const updateStickyNote = useCallback(
    (id: string, patch: Partial<StickyNoteItem>) => {
      let updated: StickyNoteItem | null = null;
      setState((prev) => ({
        ...prev,
        stickyNotes: prev.stickyNotes.map((n) => {
          if (n.id !== id) return n;
          updated = { ...n, ...patch, updatedAt: new Date().toISOString() };
          return updated;
        }),
      }));
      if (updated) {
        void syncDoc(['stickyNotes', id], updated);
      }
    },
    [syncDoc]
  );

  const deleteStickyNote = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        stickyNotes: prev.stickyNotes.filter((n) => n.id !== id),
      }));
      void removeDoc('stickyNotes', id);
    },
    [removeDoc]
  );

  const addStickyCategory = useCallback(
    (name: string) => {
      const trimmed = name.trim().slice(0, 40);
      if (!trimmed) return;
      setState((prev) => {
        if (prev.stickyCategories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
          return prev;
        }
        const next = [...prev.stickyCategories, trimmed];
        syncWorkspaceMeta({ stickyCategories: next });
        return { ...prev, stickyCategories: next };
      });
    },
    [syncWorkspaceMeta]
  );

  const clearStickyNotes = useCallback(() => {
    const ids = stateRef.current.stickyNotes.map((n) => n.id);
    setState((prev) => ({ ...prev, stickyNotes: [] }));
    ids.forEach((id) => void removeDoc('stickyNotes', id));
  }, [removeDoc]);

  const openStickyNotes = useCallback(() => {
    setIsStickyNotesOpen(true);
    setIsStickyNotesMinimized(false);
  }, []);

  const closeStickyNotes = useCallback(() => {
    setIsStickyNotesOpen(false);
    setIsStickyNotesMinimized(false);
  }, []);

  const minimizeStickyNotes = useCallback(() => {
    setIsStickyNotesMinimized(true);
  }, []);

  const restoreStickyNotes = useCallback(() => {
    setIsStickyNotesOpen(true);
    setIsStickyNotesMinimized(false);
  }, []);

  // Keyboard shortcut Alt+S for Sticky Notes
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        setIsStickyNotesOpen((prev) => {
          if (!prev) {
            setIsStickyNotesMinimized(false);
            return true;
          }
          if (isStickyNotesMinimized) {
            setIsStickyNotesMinimized(false);
            return true;
          }
          return false;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isStickyNotesMinimized]);

  // Google Drive integration
  const clearDriveError = useCallback(() => setDriveError(null), []);

  const updateDriveExportSettings = useCallback(
    (patch: Partial<DriveExportSettings>) => {
      setState((prev) => {
        const next = { ...prev.driveExportSettings, ...patch };
        syncWorkspaceMeta({ driveExportSettings: next });
        return { ...prev, driveExportSettings: next };
      });
    },
    [syncWorkspaceMeta]
  );

  const connectGoogleDrive = useCallback(async (): Promise<boolean> => {
    setDriveError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      const accessToken = credential?.accessToken;
      if (accessToken) {
        setDriveAccessToken(accessToken);
        return true;
      }
      setDriveError('Google Drive access token was not returned by Google Sign-In.');
      return false;
    } catch (err) {
      setDriveError(err instanceof Error ? err.message : 'Could not authorize Google Drive.');
      return false;
    }
  }, []);

  const exportSpecToDrive = useCallback(
    async (specId: string, format?: DriveExportFormat) => {
      const spec = stateRef.current.specifications.find((s) => s.id === specId);
      if (!spec) return;
      const fmt = format || stateRef.current.driveExportSettings.defaultFormat;
      let token = getDriveAccessToken();
      if (!token) {
        const granted = await connectGoogleDrive();
        if (!granted) {
          setPendingDriveExports((prev) => [
            ...prev.filter((p) => p.documentId !== specId),
            { id: generateId('drv'), kind: 'specification', documentId: specId, format: fmt, queuedAt: new Date().toISOString() },
          ]);
          updateSpecification(specId, (s) => ({ ...s, driveSyncStatus: 'pending_auth' }));
          return;
        }
        token = getDriveAccessToken();
      }
      if (!token) return;

      const linkedProject = spec.linkedProjectId
        ? stateRef.current.projects.find((p) => p.id === spec.linkedProjectId)
        : undefined;
      try {
        const res = await exportSpecificationToGoogleDrive({
          accessToken: token,
          spec,
          format: fmt,
          linkedProject,
          organizeByProjectFolder: stateRef.current.driveExportSettings.organizeByProjectFolder,
          existingFileIdToReplace: spec.driveFileId,
        });
        updateSpecification(specId, (s) => ({
          ...s,
          driveFileId: res.fileId,
          driveWebViewLink: res.webViewLink,
          driveExportedAt: res.exportedAt,
          driveFolderName: res.folderName,
          driveSyncStatus: 'synced',
          driveSyncError: undefined,
        }));
        setPendingDriveExports((prev) => prev.filter((p) => p.documentId !== specId));
      } catch (err) {
        if (err instanceof DriveAuthExpiredError) {
          clearDriveAccessToken();
          setDriveError(err.message);
          updateSpecification(specId, (s) => ({ ...s, driveSyncStatus: 'pending_auth' }));
        } else {
          const msg = err instanceof DriveApiError ? err.message : 'Google Drive upload failed.';
          setDriveError(msg);
          updateSpecification(specId, (s) => ({
            ...s,
            driveSyncStatus: 'error',
            driveSyncError: msg,
          }));
        }
      }
    },
    [connectGoogleDrive, updateSpecification]
  );

  const exportBriefToDrive = useCallback(
    async (briefId: string, format?: DriveExportFormat) => {
      const brief = stateRef.current.designBriefs.find((b) => b.id === briefId);
      if (!brief) return;
      const fmt = format || stateRef.current.driveExportSettings.defaultFormat;
      let token = getDriveAccessToken();
      if (!token) {
        const granted = await connectGoogleDrive();
        if (!granted) {
          setPendingDriveExports((prev) => [
            ...prev.filter((p) => p.documentId !== briefId),
            { id: generateId('drv'), kind: 'brief', documentId: briefId, format: fmt, queuedAt: new Date().toISOString() },
          ]);
          updateDesignBrief(briefId, (b) => ({ ...b, driveSyncStatus: 'pending_auth' }));
          return;
        }
        token = getDriveAccessToken();
      }
      if (!token) return;

      const linkedProject = brief.linkedProjectId
        ? stateRef.current.projects.find((p) => p.id === brief.linkedProjectId)
        : undefined;
      try {
        const res = await exportDesignBriefToGoogleDrive({
          accessToken: token,
          brief,
          format: fmt,
          linkedProject,
          organizeByProjectFolder: stateRef.current.driveExportSettings.organizeByProjectFolder,
          existingFileIdToReplace: brief.driveFileId,
        });
        updateDesignBrief(briefId, (b) => ({
          ...b,
          driveFileId: res.fileId,
          driveWebViewLink: res.webViewLink,
          driveExportedAt: res.exportedAt,
          driveFolderName: res.folderName,
          driveSyncStatus: 'synced',
          driveSyncError: undefined,
        }));
        setPendingDriveExports((prev) => prev.filter((p) => p.documentId !== briefId));
      } catch (err) {
        if (err instanceof DriveAuthExpiredError) {
          clearDriveAccessToken();
          setDriveError(err.message);
          updateDesignBrief(briefId, (b) => ({ ...b, driveSyncStatus: 'pending_auth' }));
        } else {
          const msg = err instanceof DriveApiError ? err.message : 'Google Drive upload failed.';
          setDriveError(msg);
          updateDesignBrief(briefId, (b) => ({
            ...b,
            driveSyncStatus: 'error',
            driveSyncError: msg,
          }));
        }
      }
    },
    [connectGoogleDrive, updateDesignBrief]
  );

  const flushPendingDriveExports = useCallback(async () => {
    if (pendingDriveExports.length === 0) return;
    setIsFlushingDriveQueue(true);
    try {
      for (const item of [...pendingDriveExports]) {
        if (item.kind === 'specification') {
          await exportSpecToDrive(item.documentId, item.format);
        } else {
          await exportBriefToDrive(item.documentId, item.format);
        }
      }
    } finally {
      setIsFlushingDriveQueue(false);
    }
  }, [exportBriefToDrive, exportSpecToDrive, pendingDriveExports]);

  // Auth actions
  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleAuthProvider);
  }, []);

  const signOutUser = useCallback(async () => {
    clearDriveAccessToken();
    await signOut(auth);
  }, []);

  const enterGuestMode = useCallback(() => {
    try {
      sessionStorage.setItem('xelime_guest_mode', 'true');
    } catch {
      // ignore
    }
    setIsGuest(true);
    setState(loadLocalWorkspace(GUEST_STORAGE_KEY));
  }, []);

  const exitGuestMode = useCallback(() => {
    try {
      sessionStorage.removeItem('xelime_guest_mode');
    } catch {
      // ignore
    }
    setIsGuest(false);
    setState(createEmptyCacheState());
  }, []);

  // Design Decisions
  const addDecision = useCallback(
    (partial?: Partial<DesignDecisionRecord>) => {
      const now = new Date().toISOString();
      const created: DesignDecisionRecord = {
        id: generateId('dec'),
        decisionId: `XEL-DEC-${String(stateRef.current.decisions.length + 1).padStart(4, '0')}`,
        projectId: partial?.projectId || '',
        title: partial?.title || 'New Design Decision',
        problem: partial?.problem || '',
        alternatives: partial?.alternatives || [],
        selectedOption: partial?.selectedOption || '',
        reasoning: partial?.reasoning || '',
        supportingEvidence: partial?.supportingEvidence || '',
        affectedComponents: partial?.affectedComponents || [],
        relatedRequirements: partial?.relatedRequirements || [],
        status: partial?.status || 'Draft',
        decisionDate: partial?.decisionDate || now.slice(0, 10),
        approvedBy: partial?.approvedBy || '',
        createdAt: now,
        updatedAt: now,
        ...partial,
      };
      setState((prev) => ({ ...prev, decisions: [created, ...prev.decisions] }));
      void syncDoc(['decisions', created.id], created);
      return created;
    },
    [syncDoc]
  );

  const updateDecision = useCallback(
    (id: string, patch: Partial<DesignDecisionRecord>) => {
      let updated: DesignDecisionRecord | null = null;
      setState((prev) => ({
        ...prev,
        decisions: prev.decisions.map((d) => {
          if (d.id !== id) return d;
          updated = { ...d, ...patch, updatedAt: new Date().toISOString() };
          return updated;
        }),
      }));
      if (updated) void syncDoc(['decisions', id], updated);
    },
    [syncDoc]
  );

  const deleteDecision = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        decisions: prev.decisions.filter((d) => d.id !== id),
      }));
      void removeDoc('decisions', id);
    },
    [removeDoc]
  );

  // Assets
  const addAsset = useCallback(
    (partial?: Partial<ProjectAssetItem>) => {
      const now = new Date().toISOString();
      const created: ProjectAssetItem = {
        id: generateId('ast'),
        assetId: `XEL-AST-${String(stateRef.current.assets.length + 1).padStart(4, '0')}`,
        projectId: partial?.projectId || '',
        category: partial?.category || 'Image',
        filename: partial?.filename || 'asset_file.png',
        fileType: partial?.fileType || 'image/png',
        url: partial?.url || '',
        storageLocation: partial?.storageLocation || 'cloud',
        revision: partial?.revision || 'Rev A',
        description: partial?.description || '',
        tags: partial?.tags || [],
        createdAt: now,
        updatedAt: now,
        ...partial,
      };
      setState((prev) => ({ ...prev, assets: [created, ...prev.assets] }));
      void syncDoc(['assets', created.id], created);
      return created;
    },
    [syncDoc]
  );

  const updateAsset = useCallback(
    (id: string, patch: Partial<ProjectAssetItem>) => {
      let updated: ProjectAssetItem | null = null;
      setState((prev) => ({
        ...prev,
        assets: prev.assets.map((a) => {
          if (a.id !== id) return a;
          updated = { ...a, ...patch, updatedAt: new Date().toISOString() };
          return updated;
        }),
      }));
      if (updated) void syncDoc(['assets', id], updated);
    },
    [syncDoc]
  );

  const deleteAsset = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        assets: prev.assets.filter((a) => a.id !== id),
      }));
      void removeDoc('assets', id);
    },
    [removeDoc]
  );

  // Components
  const addComponent = useCallback(
    (partial?: Partial<ProjectComponentItem>) => {
      const now = new Date().toISOString();
      const created: ProjectComponentItem = {
        id: generateId('cmp'),
        componentId: `XEL-CMP-${String(stateRef.current.components.length + 1).padStart(4, '0')}`,
        projectId: partial?.projectId || '',
        name: partial?.name || 'New Component',
        subsystem: partial?.subsystem || 'Main Assembly',
        materialId: partial?.materialId,
        status: partial?.status || 'Concept',
        specRef: partial?.specRef,
        notes: partial?.notes || '',
        createdAt: now,
        updatedAt: now,
        ...partial,
      };
      setState((prev) => ({ ...prev, components: [created, ...prev.components] }));
      void syncDoc(['components', created.id], created);
      return created;
    },
    [syncDoc]
  );

  const updateComponent = useCallback(
    (id: string, patch: Partial<ProjectComponentItem>) => {
      let updated: ProjectComponentItem | null = null;
      setState((prev) => ({
        ...prev,
        components: prev.components.map((c) => {
          if (c.id !== id) return c;
          updated = { ...c, ...patch, updatedAt: new Date().toISOString() };
          return updated;
        }),
      }));
      if (updated) void syncDoc(['components', id], updated);
    },
    [syncDoc]
  );

  const deleteComponent = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        components: prev.components.filter((c) => c.id !== id),
      }));
      void removeDoc('components', id);
    },
    [removeDoc]
  );

  // Materials
  const addMaterial = useCallback(
    (partial?: Partial<ProjectMaterialItem>) => {
      const now = new Date().toISOString();
      const created: ProjectMaterialItem = {
        id: generateId('mat'),
        materialId: `XEL-MAT-${String(stateRef.current.materials.length + 1).padStart(4, '0')}`,
        projectId: partial?.projectId || '',
        name: partial?.name || 'New Material',
        gradeOrStandard: partial?.gradeOrStandard || '',
        finish: partial?.finish || '',
        densityOrWeight: partial?.densityOrWeight || '',
        sustainabilityNotes: partial?.sustainabilityNotes || '',
        createdAt: now,
        updatedAt: now,
        ...partial,
      };
      setState((prev) => ({ ...prev, materials: [created, ...prev.materials] }));
      void syncDoc(['materials', created.id], created);
      return created;
    },
    [syncDoc]
  );

  const updateMaterial = useCallback(
    (id: string, patch: Partial<ProjectMaterialItem>) => {
      let updated: ProjectMaterialItem | null = null;
      setState((prev) => ({
        ...prev,
        materials: prev.materials.map((m) => {
          if (m.id !== id) return m;
          updated = { ...m, ...patch, updatedAt: new Date().toISOString() };
          return updated;
        }),
      }));
      if (updated) void syncDoc(['materials', id], updated);
    },
    [syncDoc]
  );

  const deleteMaterial = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        materials: prev.materials.filter((m) => m.id !== id),
      }));
      void removeDoc('materials', id);
    },
    [removeDoc]
  );

  // Relationships
  const addRelationship = useCallback(
    (partial: Partial<ProjectRelationshipItem>) => {
      const created: ProjectRelationshipItem = {
        id: generateId('rel'),
        relationshipId: `XEL-REL-${String(stateRef.current.relationships.length + 1).padStart(4, '0')}`,
        projectId: partial.projectId || '',
        sourceId: partial.sourceId || '',
        sourceType: partial.sourceType || 'entity',
        targetId: partial.targetId || '',
        targetType: partial.targetType || 'entity',
        relationshipType: partial.relationshipType || 'belongs_to',
        notes: partial.notes || '',
        ...partial,
      };
      setState((prev) => ({ ...prev, relationships: [created, ...prev.relationships] }));
      void syncDoc(['relationships', created.id], created);
      return created;
    },
    [syncDoc]
  );

  const deleteRelationship = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        relationships: prev.relationships.filter((r) => r.id !== id),
      }));
      void removeDoc('relationships', id);
    },
    [removeDoc]
  );

  // Phase 5.1 Knowledge Workspace Actions
  const setActiveKnowledgePageId = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, activeKnowledgePageId: id }));
      syncWorkspaceMeta({ activeKnowledgePageId: id });
    },
    [syncWorkspaceMeta]
  );

  const createKnowledgePage = useCallback(
    (options?: {
      projectId?: string;
      parentPageId?: string | null;
      title?: string;
      subtitle?: string;
      columns?: KnowledgeColumn[];
      tags?: string[];
    }) => {
      const targetProjectId = options?.projectId || stateRef.current.projects[0]?.id || '';
      const created = createKnowledgePageFactory({
        ...options,
        projectId: targetProjectId,
        pageCode: `XEL-KNW-${String(stateRef.current.knowledgePages.length + 1).padStart(4, '0')}`,
      });
      setState((prev) => ({
        ...prev,
        knowledgePages: [created, ...prev.knowledgePages],
        activeKnowledgePageId: created.id,
      }));
      void syncDoc(['knowledgePages', created.id], created);
      syncWorkspaceMeta({ activeKnowledgePageId: created.id });
      return created;
    },
    [syncDoc, syncWorkspaceMeta]
  );

  const updateKnowledgePage = useCallback(
    (id: string, updater: KnowledgePage | ((prev: KnowledgePage) => KnowledgePage)) => {
      let nextPage: KnowledgePage | null = null;
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        knowledgePages: prev.knowledgePages.map((p) => {
          if (p.id !== id) return p;
          const computed = typeof updater === 'function' ? updater(p) : updater;
          nextPage = {
            ...computed,
            linkedRecords: {
              ...emptyKnowledgeLinkedRecords(),
              ...(computed.linkedRecords || {}),
            },
            updatedAt: now,
          };
          return nextPage;
        }),
      }));
      if (nextPage) {
        void syncDoc(['knowledgePages', id], nextPage);
      }
    },
    [syncDoc]
  );

  const duplicateKnowledgePage = useCallback(
    (id: string) => {
      const source = stateRef.current.knowledgePages.find((p) => p.id === id);
      if (!source) return undefined;
      const now = new Date().toISOString();
      const copy: KnowledgePage = {
        ...JSON.parse(JSON.stringify(source)),
        id: generateId('kpg'),
        pageCode: `XEL-KNW-${String(stateRef.current.knowledgePages.length + 1).padStart(4, '0')}`,
        title: `${source.title} (Copy)`,
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        knowledgePages: [copy, ...prev.knowledgePages],
        activeKnowledgePageId: copy.id,
      }));
      void syncDoc(['knowledgePages', copy.id], copy);
      syncWorkspaceMeta({ activeKnowledgePageId: copy.id });
      return copy;
    },
    [syncDoc, syncWorkspaceMeta]
  );

  const deleteKnowledgePage = useCallback(
    (id: string) => {
      setState((prev) => {
        const remaining = prev.knowledgePages.filter((p) => p.id !== id);
        const nextActive =
          prev.activeKnowledgePageId === id ? remaining[0]?.id || '' : prev.activeKnowledgePageId;
        if (nextActive !== prev.activeKnowledgePageId) {
          syncWorkspaceMeta({ activeKnowledgePageId: nextActive });
        }
        return {
          ...prev,
          knowledgePages: remaining,
          activeKnowledgePageId: nextActive,
        };
      });
      void removeDoc('knowledgePages', id);
    },
    [removeDoc, syncWorkspaceMeta]
  );

  const addKnowledgeSource = useCallback(
    (options: {
      projectId: string;
      name: string;
      folderName?: string;
      sourceType?: KnowledgeSourceItem['sourceType'];
      rawText: string;
      mimeType?: string;
      url?: string;
      fileSize?: number;
      tags?: string[];
    }) => {
      const created = createKnowledgeSourceFactory({
        ...options,
        sourceCode: `XEL-SRC-${String(stateRef.current.knowledgeSources.length + 1).padStart(4, '0')}`,
      });
      setState((prev) => ({ ...prev, knowledgeSources: [created, ...prev.knowledgeSources] }));
      void syncDoc(['knowledgeSources', created.id], created);
      return created;
    },
    [syncDoc]
  );

  const updateKnowledgeSource = useCallback(
    (id: string, patch: Partial<KnowledgeSourceItem>) => {
      let updated: KnowledgeSourceItem | null = null;
      setState((prev) => ({
        ...prev,
        knowledgeSources: prev.knowledgeSources.map((s) => {
          if (s.id !== id) return s;
          updated = { ...s, ...patch, updatedAt: new Date().toISOString() };
          return updated;
        }),
      }));
      if (updated) void syncDoc(['knowledgeSources', id], updated);
    },
    [syncDoc]
  );

  const deleteKnowledgeSource = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        knowledgeSources: prev.knowledgeSources.filter((s) => s.id !== id),
      }));
      void removeDoc('knowledgeSources', id);
    },
    [removeDoc]
  );

  const saveKnowledgeWhiteboard = useCallback(
    (board: KnowledgeWhiteboardState) => {
      const next: KnowledgeWhiteboardState = {
        ...board,
        updatedAt: new Date().toISOString(),
      };
      setState((prev) => {
        const exists = prev.knowledgeWhiteboards.some((b) => b.id === next.id);
        return {
          ...prev,
          knowledgeWhiteboards: exists
            ? prev.knowledgeWhiteboards.map((b) => (b.id === next.id ? next : b))
            : [next, ...prev.knowledgeWhiteboards],
        };
      });
      void syncDoc(['knowledgeWhiteboards', next.id], next);
    },
    [syncDoc]
  );

  const createSpecificationFromKnowledge = useCallback(
    (pageId: string, selectedBlockIds?: string[], specName?: string) => {
      const page = stateRef.current.knowledgePages.find((p) => p.id === pageId);
      if (!page) return undefined;
      const project = page.projectId
        ? stateRef.current.projects.find((p) => p.id === page.projectId)
        : undefined;
      const spec = buildSpecificationFromKnowledgePage({
        page,
        selectedBlockIds,
        project,
        profile: stateRef.current.profile,
        docNumber: stateRef.current.specifications.length + 1,
        specName,
      });

      setState((prev) => ({
        ...prev,
        specifications: [spec, ...prev.specifications],
        activeSpecId: spec.id,
      }));
      void syncDoc(['specifications', spec.id], spec);
      syncWorkspaceMeta({ activeSpecId: spec.id });

      updateKnowledgePage(page.id, (prev) => ({
        ...prev,
        linkedRecords: {
          ...prev.linkedRecords,
          specificationIds: prev.linkedRecords.specificationIds.includes(spec.id)
            ? prev.linkedRecords.specificationIds
            : [...prev.linkedRecords.specificationIds, spec.id],
        },
      }));
      addRelationship({
        projectId: page.projectId,
        sourceId: page.id,
        sourceType: 'knowledge_page',
        targetId: spec.id,
        targetType: 'specification',
        relationshipType: 'derived_from',
        notes: `Specification "${spec.name}" generated from Knowledge Page ${page.pageCode}.`,
      });
      return spec;
    },
    [addRelationship, syncDoc, syncWorkspaceMeta, updateKnowledgePage]
  );

  const appendKnowledgeToSpecification = useCallback(
    (pageId: string, targetSpecId: string, selectedBlockIds?: string[]) => {
      const page = stateRef.current.knowledgePages.find((p) => p.id === pageId);
      const spec = stateRef.current.specifications.find((s) => s.id === targetSpecId);
      if (!page || !spec) return undefined;
      const updatedSpec = appendKnowledgeBlocksToSpecification({
        spec,
        page,
        selectedBlockIds,
      });
      updateSpecification(spec.id, updatedSpec);
      setActiveSpecId(spec.id);
      updateKnowledgePage(page.id, (prev) => ({
        ...prev,
        linkedRecords: {
          ...prev.linkedRecords,
          specificationIds: prev.linkedRecords.specificationIds.includes(spec.id)
            ? prev.linkedRecords.specificationIds
            : [...prev.linkedRecords.specificationIds, spec.id],
        },
      }));
      return updatedSpec;
    },
    [setActiveSpecId, updateKnowledgePage, updateSpecification]
  );

  const resetWorkspaceData = useCallback(async () => {
    const empty = createEmptyCacheState();
    const prev = stateRef.current;
    setState(empty);
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
    if (user) {
      await Promise.all([
        removeDoc('profile', 'master'),
        removeDoc('workspace', 'meta'),
        ...prev.projects.map((p) => removeDoc('projects', p.id)),
        ...prev.specifications.map((s) => removeDoc('specifications', s.id)),
        ...prev.designBriefs.map((b) => removeDoc('designBriefs', b.id)),
        ...prev.foundations.map((f) => removeDoc('foundations', f.id)),
        ...prev.prototypes.map((p) => removeDoc('prototypes', p.id)),
        ...prev.reviews.map((r) => removeDoc('reviews', r.id)),
        ...prev.decisions.map((d) => removeDoc('decisions', d.id)),
        ...prev.assets.map((a) => removeDoc('assets', a.id)),
        ...prev.components.map((c) => removeDoc('components', c.id)),
        ...prev.materials.map((m) => removeDoc('materials', m.id)),
        ...prev.relationships.map((r) => removeDoc('relationships', r.id)),
        ...prev.knowledgePages.map((kp) => removeDoc('knowledgePages', kp.id)),
        ...prev.knowledgeSources.map((ks) => removeDoc('knowledgeSources', ks.id)),
        ...prev.knowledgeWhiteboards.map((wb) => removeDoc('knowledgeWhiteboards', wb.id)),
        ...prev.snapshots.map((sn) => removeDoc('snapshots', sn.id)),
        ...prev.stickyNotes.map((n) => removeDoc('stickyNotes', n.id)),
      ]);
    }
  }, [removeDoc, storageKey, user]);

  const activeSpecification = useMemo(
    () =>
      state.specifications.find((s) => s.id === state.activeSpecId) ||
      state.specifications[0],
    [state.specifications, state.activeSpecId]
  );

  const activeDesignBrief = useMemo(
    () =>
      state.designBriefs.find((b) => b.id === state.activeBriefId) ||
      state.designBriefs[0],
    [state.designBriefs, state.activeBriefId]
  );

  const activeFoundation = useMemo(
    () =>
      state.foundations.find((f) => f.id === state.activeFoundationId) ||
      state.foundations[0],
    [state.foundations, state.activeFoundationId]
  );

  const activeKnowledgePage = useMemo(
    () =>
      state.knowledgePages.find((kp) => kp.id === state.activeKnowledgePageId) ||
      state.knowledgePages[0],
    [state.knowledgePages, state.activeKnowledgePageId]
  );

  const value: StudioContextValue = {
    user,
    isGuest,
    authLoading,
    syncStatus,
    syncError,
    activeModule,
    setActiveModule,

    profile: state.profile,
    updateProfile,

    projects: state.projects,
    addProject,
    updateProject,
    deleteProject,

    specifications: state.specifications,
    activeSpecId: activeSpecification?.id || '',
    setActiveSpecId,
    activeSpecification,
    createSpecification,
    importSpecification,
    updateSpecification,
    duplicateSpecification,
    deleteSpecification,
    incrementSpecificationRevision,

    designBriefs: state.designBriefs,
    activeBriefId: activeDesignBrief?.id || '',
    setActiveBriefId,
    activeDesignBrief,
    createDesignBrief,
    updateDesignBrief,
    duplicateDesignBrief,
    deleteDesignBrief,

    foundations: state.foundations,
    activeFoundationId: activeFoundation?.id || '',
    setActiveFoundationId,
    activeFoundation,
    createFoundation,
    updateFoundation,
    duplicateFoundation,
    saveFoundation,
    deleteFoundation,
    createSpecificationFromFoundation,

    prototypes: state.prototypes,
    addPrototype,
    updatePrototype,
    deletePrototype,

    decisions: state.decisions,
    addDecision,
    updateDecision,
    deleteDecision,

    assets: state.assets,
    addAsset,
    updateAsset,
    deleteAsset,

    components: state.components,
    addComponent,
    updateComponent,
    deleteComponent,

    materials: state.materials,
    addMaterial,
    updateMaterial,
    deleteMaterial,

    relationships: state.relationships,
    addRelationship,
    deleteRelationship,

    knowledgePages: state.knowledgePages,
    activeKnowledgePageId: activeKnowledgePage?.id || '',
    setActiveKnowledgePageId,
    activeKnowledgePage,
    createKnowledgePage,
    updateKnowledgePage,
    duplicateKnowledgePage,
    deleteKnowledgePage,

    knowledgeSources: state.knowledgeSources,
    addKnowledgeSource,
    updateKnowledgeSource,
    deleteKnowledgeSource,

    knowledgeWhiteboards: state.knowledgeWhiteboards,
    saveKnowledgeWhiteboard,

    createSpecificationFromKnowledge,
    appendKnowledgeToSpecification,

    reviews: state.reviews,
    activeReviewId: state.activeReviewId,
    setActiveReviewId,
    saveReview,
    deleteReview,

    snapshots: state.snapshots,
    createSnapshot,
    restoreSnapshot,
    deleteSnapshot,

    stickyNotes: state.stickyNotes,
    stickyCategories: state.stickyCategories,
    addStickyNote,
    updateStickyNote,
    deleteStickyNote,
    addStickyCategory,
    clearStickyNotes,
    isStickyNotesOpen,
    isStickyNotesMinimized,
    openStickyNotes,
    closeStickyNotes,
    minimizeStickyNotes,
    restoreStickyNotes,

    driveConnected,
    driveError,
    clearDriveError,
    driveExportSettings: state.driveExportSettings,
    updateDriveExportSettings,
    pendingDriveExports,
    isFlushingDriveQueue,
    connectGoogleDrive,
    exportSpecToDrive,
    exportBriefToDrive,
    flushPendingDriveExports,

    signInWithGoogle,
    signOutUser,
    enterGuestMode,
    exitGuestMode,
    resetWorkspaceData,
  };

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

export function useStudio() {
  const ctx = useContext(StudioContext);
  if (!ctx) {
    throw new Error('useStudio must be used inside StudioProvider');
  }
  return ctx;
}
