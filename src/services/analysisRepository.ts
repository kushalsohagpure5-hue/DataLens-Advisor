import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../firebase";
import type { DatasetProfile, GeminiAnalysisReport } from "../types/analytics";

export interface SavedAnalysisSummary {
  id: string;
  ownerId: string;
  title: string;
  notes: string;
  fileName: string;
  fileFormat: "CSV" | "XLSX" | "XLS";
  totalRows: number;
  totalColumns: number;
  issueCount: number;
  datasetDomain: string;
  hasReport: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SavedAnalysisDocument extends SavedAnalysisSummary {
  profile: DatasetProfile;
  report: GeminiAnalysisReport | null;
}

function stripUndefinedDeep<T>(value: T): T {
  if (value === null || value === undefined) {
    return value;
  }
  if (typeof value === "number") {
    return (Number.isFinite(value) ? value : null) as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as T;
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

function sanitizeProfileForFirestore(profile: DatasetProfile): DatasetProfile {
  const boundedColumns = profile.columns.slice(0, 150).map((col) => ({
    ...col,
    name: col.name.slice(0, 160),
    sampleValues: col.sampleValues.slice(0, 5).map((s) => String(s).slice(0, 120)),
    topValue: col.topValue !== undefined ? String(col.topValue).slice(0, 120) : undefined,
    topValues: col.topValues?.slice(0, 5).map((tv) => ({
      ...tv,
      value: String(tv.value).slice(0, 120),
    })),
  }));

  const boundedSampleRows = profile.sampleRows.slice(0, 10).map((row) => {
    const cleanRow: Record<string, string | number | boolean | null> = {};
    for (const col of boundedColumns) {
      const val = row[col.name];
      if (typeof val === "string") {
        cleanRow[col.name] = val.slice(0, 200);
      } else if (typeof val === "number") {
        cleanRow[col.name] = Number.isFinite(val) ? val : null;
      } else if (typeof val === "boolean" || val === null) {
        cleanRow[col.name] = val;
      } else {
        cleanRow[col.name] = null;
      }
    }
    return cleanRow;
  });

  const boundedIssues = profile.issues.slice(0, 150).map((issue) => ({
    ...issue,
    summary: issue.summary.slice(0, 400),
    impact: issue.impact.slice(0, 400),
    preprocessingStep: issue.preprocessingStep.slice(0, 500),
  }));

  return stripUndefinedDeep({
    fileName: profile.fileName.slice(0, 200),
    fileFormat: profile.fileFormat,
    fileSizeBytes: Math.max(0, Math.round(profile.fileSizeBytes)),
    sheetName: profile.sheetName?.slice(0, 120),
    availableSheets: profile.availableSheets?.slice(0, 20),
    totalRows: Math.max(1, Math.round(profile.totalRows)),
    totalColumns: Math.max(1, Math.round(profile.totalColumns)),
    duplicateRowCount: Math.max(0, Math.round(profile.duplicateRowCount)),
    duplicatePercent: Number.isFinite(profile.duplicatePercent) ? profile.duplicatePercent : 0,
    estimatedMemoryBytes: Math.max(0, Math.round(profile.estimatedMemoryBytes)),
    columns: boundedColumns,
    issues: boundedIssues,
    sampleRows: boundedSampleRows,
    rawHeaders: profile.rawHeaders.slice(0, 150).map((h) => h.slice(0, 160)),
  });
}

function sanitizeReportForFirestore(report: GeminiAnalysisReport): GeminiAnalysisReport {
  return stripUndefinedDeep({
    ...report,
    datasetDomain: report.datasetDomain.slice(0, 160),
    objectives: report.objectives.slice(0, 10),
    algorithmRankings: report.algorithmRankings.slice(0, 10),
    statisticalTechniques: report.statisticalTechniques.slice(0, 12),
    businessApplications: report.businessApplications.slice(0, 10),
    limitationsAndRisks: report.limitationsAndRisks.slice(0, 10),
  });
}

function timestampToMs(ts: unknown): number {
  if (ts instanceof Timestamp) {
    return ts.toMillis();
  }
  if (ts && typeof ts === "object" && "seconds" in ts) {
    return Number((ts as { seconds: number }).seconds) * 1000;
  }
  return Date.now();
}

export async function createAnalysisRecord(params: {
  uid: string;
  title: string;
  notes?: string;
  profile: DatasetProfile;
  report: GeminiAnalysisReport | null;
}): Promise<string> {
  const analysisId = `an_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`;
  const path = `users/${params.uid}/analyses/${analysisId}`;

  const cleanProfile = sanitizeProfileForFirestore(params.profile);
  const cleanTitle = (params.title.trim() || cleanProfile.fileName).slice(0, 180);
  const cleanDomain = (params.report?.datasetDomain?.trim() || "Profiled Dataset").slice(0, 160);
  const cleanNotes = (params.notes ?? "").slice(0, 2000);

  const payload: Record<string, unknown> = {
    id: analysisId,
    ownerId: params.uid,
    title: cleanTitle,
    notes: cleanNotes,
    fileName: cleanProfile.fileName,
    fileFormat: cleanProfile.fileFormat,
    totalRows: cleanProfile.totalRows,
    totalColumns: cleanProfile.totalColumns,
    issueCount: Math.min(1000, cleanProfile.issues.length),
    datasetDomain: cleanDomain,
    profile: cleanProfile,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (params.report) {
    payload.report = sanitizeReportForFirestore(params.report);
  }

  try {
    await setDoc(doc(db, "users", params.uid, "analyses", analysisId), payload);
    return analysisId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAnalysisMetadata(params: {
  uid: string;
  analysisId: string;
  title: string;
  notes: string;
}): Promise<void> {
  const path = `users/${params.uid}/analyses/${params.analysisId}`;
  try {
    await updateDoc(doc(db, "users", params.uid, "analyses", params.analysisId), {
      title: params.title.trim().slice(0, 180) || "Untitled Analysis",
      notes: params.notes.slice(0, 2000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateAnalysisReport(params: {
  uid: string;
  analysisId: string;
  report: GeminiAnalysisReport;
}): Promise<void> {
  const path = `users/${params.uid}/analyses/${params.analysisId}`;
  const cleanReport = sanitizeReportForFirestore(params.report);
  try {
    await updateDoc(doc(db, "users", params.uid, "analyses", params.analysisId), {
      report: cleanReport,
      datasetDomain: cleanReport.datasetDomain || "Analyzed Dataset",
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listUserAnalyses(uid: string): Promise<SavedAnalysisSummary[]> {
  const path = `users/${uid}/analyses`;
  try {
    const q = query(
      collection(db, "users", uid, "analyses"),
      where("ownerId", "==", uid),
      limit(30)
    );
    const snapshot = await getDocs(q);
    const items: SavedAnalysisSummary[] = snapshot.docs.map((snap) => {
      const data = snap.data();
      return {
        id: String(data.id ?? snap.id),
        ownerId: String(data.ownerId ?? uid),
        title: String(data.title ?? data.fileName ?? "Untitled Dataset"),
        notes: String(data.notes ?? ""),
        fileName: String(data.fileName ?? ""),
        fileFormat: (data.fileFormat as "CSV" | "XLSX" | "XLS") ?? "CSV",
        totalRows: Number(data.totalRows ?? 0),
        totalColumns: Number(data.totalColumns ?? 0),
        issueCount: Number(data.issueCount ?? 0),
        datasetDomain: String(data.datasetDomain ?? "Dataset"),
        hasReport: Boolean(data.report),
        createdAtMs: timestampToMs(data.createdAt),
        updatedAtMs: timestampToMs(data.updatedAt),
      };
    });

    items.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getUserAnalysis(
  uid: string,
  analysisId: string
): Promise<SavedAnalysisDocument | null> {
  const path = `users/${uid}/analyses/${analysisId}`;
  try {
    const snap = await getDoc(doc(db, "users", uid, "analyses", analysisId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      id: String(data.id ?? snap.id),
      ownerId: String(data.ownerId ?? uid),
      title: String(data.title ?? data.fileName ?? "Untitled Dataset"),
      notes: String(data.notes ?? ""),
      fileName: String(data.fileName ?? ""),
      fileFormat: (data.fileFormat as "CSV" | "XLSX" | "XLS") ?? "CSV",
      totalRows: Number(data.totalRows ?? 0),
      totalColumns: Number(data.totalColumns ?? 0),
      issueCount: Number(data.issueCount ?? 0),
      datasetDomain: String(data.datasetDomain ?? "Dataset"),
      hasReport: Boolean(data.report),
      createdAtMs: timestampToMs(data.createdAt),
      updatedAtMs: timestampToMs(data.updatedAt),
      profile: data.profile as DatasetProfile,
      report: (data.report as GeminiAnalysisReport | undefined) ?? null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function deleteUserAnalysis(uid: string, analysisId: string): Promise<void> {
  const path = `users/${uid}/analyses/${analysisId}`;
  try {
    await deleteDoc(doc(db, "users", uid, "analyses", analysisId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
