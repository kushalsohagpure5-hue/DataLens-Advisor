import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import { onAuthStateChanged, signInWithPopup, signOut, type User } from "firebase/auth";
import { auth, googleProvider } from "./firebase";
import firebaseConfig from "../firebase-applet-config.json";
import { TopBar } from "./components/TopBar";
import { UploadDropzone } from "./components/UploadDropzone";
import { DatasetOverview } from "./components/DatasetOverview";
import { ColumnProfileTable } from "./components/ColumnProfileTable";
import { QualityIssuesPanel } from "./components/QualityIssuesPanel";
import { GeminiAdvisorPanel } from "./components/GeminiAdvisorPanel";
import { SavedAnalysesPanel } from "./components/SavedAnalysesPanel";
import {
  createAnalysisRecord,
  deleteUserAnalysis,
  getUserAnalysis,
  listUserAnalyses,
  updateAnalysisMetadata,
  updateAnalysisReport,
  type SavedAnalysisSummary,
} from "./services/analysisRepository";
import type { DatasetProfile, GeminiAnalysisReport } from "./types/analytics";
import {
  extractWorkbookSheet,
  parseDatasetFile,
  profileDataset,
  type ParsedTabularResult,
} from "./utils/profiler";
import { buildFullMarkdownReport, triggerFileDownload } from "./utils/reportExport";
import type { SampleDatasetSpec } from "./utils/sampleDatasets";

function formatFirestoreClientError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  let extracted = raw;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.error === "string") {
      extracted = parsed.error;
    }
  } catch {
    // Plain error message
  }

  if (extracted.includes("Quota exceeded")) {
    return `Firestore daily free-tier quota exceeded. Quota resets at midnight Pacific, or you can upgrade your database at https://console.firebase.google.com/project/${firebaseConfig.projectId}/firestore/databases/${firebaseConfig.firestoreDatabaseId}/data?openUpgradeDialog=true`;
  }
  return extracted;
}

export default function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Auth & Saved Library state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [savedItems, setSavedItems] = useState<SavedAnalysisSummary[]>([]);
  const [isLoadingList, setIsLoadingList] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Active dataset & profiling state
  const [parsedResult, setParsedResult] = useState<ParsedTabularResult | null>(null);
  const [profile, setProfile] = useState<DatasetProfile | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  // Active Firestore persistence metadata
  const [activeAnalysisId, setActiveAnalysisId] = useState<string | null>(null);
  const [analysisTitle, setAnalysisTitle] = useState("");
  const [analysisNotes, setAnalysisNotes] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatusMessage, setSaveStatusMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Gemini AI state
  const [report, setReport] = useState<GeminiAnalysisReport | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  // Request counter to ignore stale responses if user uploads a second file quickly
  const requestIdRef = useRef(0);

  const refreshSavedList = useCallback(async (uid: string) => {
    setIsLoadingList(true);
    setListError(null);
    try {
      const items = await listUserAnalyses(uid);
      setSavedItems(items);
    } catch (err: unknown) {
      setListError(formatFirestoreClientError(err));
    } finally {
      setIsLoadingList(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      setAuthError(null);
      if (nextUser) {
        void refreshSavedList(nextUser.uid);
      } else {
        setSavedItems([]);
        setActiveAnalysisId(null);
        setSaveStatusMessage(null);
      }
    });
    return unsubscribe;
  }, [refreshSavedList]);

  const handleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not complete Google Sign-In.";
      if (msg.includes("auth/unauthorized-domain")) {
        setAuthError(
          `This domain (${window.location.hostname}) is not yet authorized in Firebase Authentication. Add "${window.location.hostname}" under Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else {
        setAuthError(msg);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signOut(auth);
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : "Failed to sign out.");
    } finally {
      setAuthBusy(false);
    }
  };

  const runGeminiAnalysis = useCallback(
    async (computedProfile: DatasetProfile, linkedAnalysisId?: string | null) => {
      const reqId = ++requestIdRef.current;
      setIsAnalyzing(true);
      setAnalysisError(null);
      setReport(null);

      try {
        const response = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ profile: computedProfile }),
        });

        const data = await response.json().catch(() => ({}));
        if (reqId !== requestIdRef.current) return;

        if (!response.ok) {
          throw new Error(
            typeof data?.error === "string"
              ? data.error
              : `Analysis request failed with status ${response.status}.`
          );
        }

        if (!data?.report) {
          throw new Error("The server returned an unexpected response format.");
        }

        const nextReport = data.report as GeminiAnalysisReport;
        setReport(nextReport);

        // If this dataset is already saved in Firestore, keep its report synced
        const uid = auth.currentUser?.uid;
        if (uid && linkedAnalysisId) {
          try {
            await updateAnalysisReport({
              uid,
              analysisId: linkedAnalysisId,
              report: nextReport,
            });
            void refreshSavedList(uid);
          } catch (syncErr) {
            setSaveError(formatFirestoreClientError(syncErr));
          }
        }
      } catch (err: unknown) {
        if (reqId !== requestIdRef.current) return;
        setAnalysisError(
          err instanceof Error
            ? err.message
            : "An unexpected error occurred during AI analysis."
        );
      } finally {
        if (reqId === requestIdRef.current) {
          setIsAnalyzing(false);
        }
      }
    },
    [refreshSavedList]
  );

  const processFile = useCallback(
    async (file: File) => {
      setIsParsing(true);
      setParseError(null);
      setActiveAnalysisId(null);
      setSaveStatusMessage(null);
      setSaveError(null);

      try {
        const parsed = await parseDatasetFile(file);
        const computedProfile = profileDataset(parsed);
        setParsedResult(parsed);
        setProfile(computedProfile);
        setAnalysisTitle(computedProfile.fileName.replace(/\.[^/.]+$/, ""));
        setAnalysisNotes("");
        void runGeminiAnalysis(computedProfile, null);
      } catch (err: unknown) {
        setParseError(
          err instanceof Error
            ? err.message
            : "Could not parse the selected file. Please verify it is a valid CSV or Excel workbook."
        );
      } finally {
        setIsParsing(false);
      }
    },
    [runGeminiAnalysis]
  );

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) {
      void processFile(selected);
    }
    e.target.value = "";
  };

  const handleSampleSelected = (sample: SampleDatasetSpec) => {
    const blob = new Blob([sample.csvContent], { type: "text/csv;charset=utf-8" });
    const file = new File([blob], sample.fileName, { type: "text/csv" });
    void processFile(file);
  };

  const handleSheetChange = (sheetName: string) => {
    if (!parsedResult?.workbook) return;
    setParseError(null);
    setActiveAnalysisId(null);
    setSaveStatusMessage(null);
    setSaveError(null);
    try {
      const nextParsed = extractWorkbookSheet(
        parsedResult.workbook,
        parsedResult.fileName,
        parsedResult.fileFormat as "XLSX" | "XLS",
        parsedResult.fileSizeBytes,
        sheetName
      );
      const nextProfile = profileDataset(nextParsed);
      setParsedResult(nextParsed);
      setProfile(nextProfile);
      setAnalysisTitle(`${nextProfile.fileName.replace(/\.[^/.]+$/, "")} (${sheetName})`);
      void runGeminiAnalysis(nextProfile, null);
    } catch (err: unknown) {
      setParseError(
        err instanceof Error ? err.message : `Failed to load worksheet "${sheetName}".`
      );
    }
  };

  const handleSaveToDatabase = async () => {
    if (!user || !profile) return;
    setIsSaving(true);
    setSaveError(null);
    setSaveStatusMessage(null);

    try {
      if (activeAnalysisId) {
        await updateAnalysisMetadata({
          uid: user.uid,
          analysisId: activeAnalysisId,
          title: analysisTitle,
          notes: analysisNotes,
        });
        if (report) {
          await updateAnalysisReport({
            uid: user.uid,
            analysisId: activeAnalysisId,
            report,
          });
        }
        setSaveStatusMessage("Updated saved record in Firestore.");
      } else {
        const createdId = await createAnalysisRecord({
          uid: user.uid,
          title: analysisTitle || profile.fileName,
          notes: analysisNotes,
          profile,
          report,
        });
        setActiveAnalysisId(createdId);
        setSaveStatusMessage("Saved analysis to your Firestore library.");
      }
      await refreshSavedList(user.uid);
    } catch (err: unknown) {
      setSaveError(formatFirestoreClientError(err));
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenSaved = async (analysisId: string) => {
    if (!user) return;
    setOpeningId(analysisId);
    setListError(null);
    setParseError(null);
    setSaveStatusMessage(null);
    setSaveError(null);

    try {
      const docData = await getUserAnalysis(user.uid, analysisId);
      if (!docData) {
        setListError("This saved analysis could not be found.");
        return;
      }
      requestIdRef.current++;
      setIsAnalyzing(false);
      setAnalysisError(null);
      setParsedResult(null);
      setProfile(docData.profile);
      setReport(docData.report);
      setActiveAnalysisId(docData.id);
      setAnalysisTitle(docData.title);
      setAnalysisNotes(docData.notes);
      window.scrollTo({ top: 0, behavior: "smooth" });

      if (!docData.report) {
        void runGeminiAnalysis(docData.profile, docData.id);
      }
    } catch (err: unknown) {
      setListError(formatFirestoreClientError(err));
    } finally {
      setOpeningId(null);
    }
  };

  const handleDeleteSaved = async (analysisId: string) => {
    if (!user) return;
    setDeletingId(analysisId);
    setListError(null);
    try {
      await deleteUserAnalysis(user.uid, analysisId);
      if (activeAnalysisId === analysisId) {
        setActiveAnalysisId(null);
        setSaveStatusMessage(null);
      }
      await refreshSavedList(user.uid);
    } catch (err: unknown) {
      setListError(formatFirestoreClientError(err));
    } finally {
      setDeletingId(null);
    }
  };

  const handleResetToUpload = () => {
    requestIdRef.current++;
    setParsedResult(null);
    setProfile(null);
    setReport(null);
    setActiveAnalysisId(null);
    setAnalysisTitle("");
    setAnalysisNotes("");
    setSaveStatusMessage(null);
    setSaveError(null);
    setParseError(null);
    setAnalysisError(null);
    setIsAnalyzing(false);
  };

  const handleTriggerFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleDownloadReport = () => {
    if (!profile) return;
    const markdown = buildFullMarkdownReport(profile, report);
    const baseName = profile.fileName.replace(/\.[^/.]+$/, "");
    triggerFileDownload(`${baseName}_analytics_advisory.md`, markdown);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
        onChange={handleFileInputChange}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
      />

      <TopBar
        hasDataset={Boolean(profile)}
        onResetToUpload={handleResetToUpload}
        onQuickFilePick={handleTriggerFilePicker}
        authReady={authReady}
        user={user}
        authBusy={authBusy}
        savedCount={savedItems.length}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
      />

      <main className="flex-1 w-full max-w-[1320px] mx-auto px-6 lg:px-10 py-8 lg:py-10 space-y-12">
        {authError && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 flex items-center justify-between gap-4"
          >
            <span>{authError}</span>
            <button
              type="button"
              onClick={() => setAuthError(null)}
              className="text-xs font-medium text-red-700 underline underline-offset-2 shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {!profile ? (
          <>
            <UploadDropzone
              onFileSelected={(file) => void processFile(file)}
              onSampleSelected={handleSampleSelected}
              isParsing={isParsing}
              errorMessage={parseError}
              onClearError={() => setParseError(null)}
              onTriggerFilePicker={handleTriggerFilePicker}
            />

            <SavedAnalysesPanel
              authReady={authReady}
              user={user}
              authBusy={authBusy}
              authError={authError}
              onSignIn={() => void handleSignIn()}
              onSignOut={() => void handleSignOut()}
              savedItems={savedItems}
              isLoadingList={isLoadingList}
              listError={listError}
              activeAnalysisId={activeAnalysisId}
              onOpenSaved={(id) => void handleOpenSaved(id)}
              onDeleteSaved={(id) => void handleDeleteSaved(id)}
              openingId={openingId}
              deletingId={deletingId}
            />
          </>
        ) : (
          <div className="space-y-10">
            {parseError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 flex items-center justify-between gap-4"
              >
                <span>{parseError}</span>
                <button
                  type="button"
                  onClick={() => setParseError(null)}
                  className="text-xs font-medium text-red-700 underline underline-offset-2 shrink-0 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            <DatasetOverview
              profile={profile}
              onSheetChange={handleSheetChange}
              onDownloadReport={handleDownloadReport}
              onReanalyze={() => void runGeminiAnalysis(profile, activeAnalysisId)}
              isAnalyzing={isAnalyzing}
              canDownloadReport={!isAnalyzing && Boolean(profile)}
              user={user}
              activeAnalysisId={activeAnalysisId}
              analysisTitle={analysisTitle}
              analysisNotes={analysisNotes}
              onTitleChange={setAnalysisTitle}
              onNotesChange={setAnalysisNotes}
              onSaveToDatabase={() => void handleSaveToDatabase()}
              onSignInToSave={() => void handleSignIn()}
              isSaving={isSaving}
              saveStatusMessage={saveStatusMessage}
              saveError={saveError}
            />

            <ColumnProfileTable
              columns={profile.columns}
              totalRows={profile.totalRows}
            />

            <QualityIssuesPanel issues={profile.issues} />

            <GeminiAdvisorPanel
              report={report}
              isLoading={isAnalyzing}
              error={analysisError}
              onRetry={() => void runGeminiAnalysis(profile, activeAnalysisId)}
            />

            <SavedAnalysesPanel
              authReady={authReady}
              user={user}
              authBusy={authBusy}
              authError={authError}
              onSignIn={() => void handleSignIn()}
              onSignOut={() => void handleSignOut()}
              savedItems={savedItems}
              isLoadingList={isLoadingList}
              listError={listError}
              activeAnalysisId={activeAnalysisId}
              onOpenSaved={(id) => void handleOpenSaved(id)}
              onDeleteSaved={(id) => void handleDeleteSaved(id)}
              openingId={openingId}
              deletingId={deletingId}
            />
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-[1320px] mx-auto px-6 lg:px-10 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>DataLens Advisor · Client-side profiling, Firestore persistence, and dynamic AI strategy</span>
          {profile && (
            <button
              type="button"
              onClick={handleResetToUpload}
              className="text-slate-700 hover:text-blue-700 font-medium hover:underline underline-offset-2 cursor-pointer"
            >
              Return to Upload Workspace
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
