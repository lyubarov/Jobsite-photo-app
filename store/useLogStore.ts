import { create } from "zustand";
import { LogEntry, StructuredLog } from "../types";

interface LogStore {
  entries: LogEntry[];
  draft: Partial<LogEntry> | null;

  setDraftPhoto: (uri: string | null) => void;
  setDraftLocation: (loc: LogEntry["location"], enabled: boolean) => void;
  setDraftTranscript: (transcript: string) => void;
  setDraftStructured: (structured: StructuredLog) => void;

  commitDraft: () => LogEntry | null;
  updateEntryStatus: (id: string, status: LogEntry["uploadStatus"], uploadedTo?: string[]) => void;
  clearDraft: () => void;

  pendingEntries: () => LogEntry[];
}

export const useLogStore = create<LogStore>((set, get) => ({
  entries: [],
  draft: null,

  setDraftPhoto: (uri) =>
    set((s) => ({ draft: { ...s.draft, photoUri: uri } })),

  setDraftLocation: (loc, enabled) =>
    set((s) => ({ draft: { ...s.draft, location: loc, locationEnabled: enabled } })),

  setDraftTranscript: (transcript) =>
    set((s) => ({ draft: { ...s.draft, transcript } })),

  setDraftStructured: (structured) =>
    set((s) => ({ draft: { ...s.draft, structured } })),

  commitDraft: () => {
    const { draft } = get();
    if (!draft?.transcript || !draft?.structured) return null;

    const entry: LogEntry = {
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2)}`,
      createdAt: new Date().toISOString(),
      photoUri: draft.photoUri ?? null,
      location: draft.location ?? null,
      locationEnabled: draft.locationEnabled ?? true,
      transcript: draft.transcript,
      structured: draft.structured,
      uploadStatus: "pending",
      uploadedTo: [],
    };

    set((s) => ({ entries: [entry, ...s.entries], draft: null }));
    return entry;
  },

  updateEntryStatus: (id, status, uploadedTo) =>
    set((s) => ({
      entries: s.entries.map((e) =>
        e.id === id
          ? { ...e, uploadStatus: status, uploadedTo: uploadedTo ?? e.uploadedTo }
          : e
      ),
    })),

  clearDraft: () => set({ draft: null }),

  pendingEntries: () => get().entries.filter((e) => e.uploadStatus === "pending"),
}));
