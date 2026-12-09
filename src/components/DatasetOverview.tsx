import { useState } from "react";
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  LogIn,
  RefreshCw,
  Table,
} from "lucide-react";
import type { User } from "firebase/auth";
import type { DatasetProfile } from "../types/analytics";
import { formatBytes } from "../utils/profiler";

interface DatasetOverviewProps {
  profile: DatasetProfile;
  onSheetChange?: (sheetName: string) => void;
  onDownloadReport: () => void;
  onReanalyze: () => void;
  isAnalyzing: boolean;
  canDownloadReport: boolean;
  user: User | null;
  activeAnalysisId: string | null;
  analysisTitle: string;
  analysisNotes: string;
  onTitleChange: (val: string) => void;
  onNotesChange: (val: string) => void;
  onSaveToDatabase: () => void;
  onSignInToSave: () => void;
  isSaving: boolean;
  saveStatusMessage: string | null;
  saveError: string | null;
}

export function DatasetOverview({
  profile,
  onSheetChange,
  onDownloadReport,
  onReanalyze,
  isAnalyzing,
  canDownloadReport,
  user,
  activeAnalysisId,
  analysisTitle,
  analysisNotes,
  onTitleChange,
  onNotesChange,
  onSaveToDatabase,
  onSignInToSave,
  isSaving,
  saveStatusMessage,
  saveError,
}: DatasetOverviewProps) {
  const [showSampleRows, setShowSampleRows] = useState(false);

  return (
    <section id="overview" className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1.5">
            <span>{profile.fileFormat} Dataset</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{formatBytes(profile.fileSizeBytes)} on disk</span>
            {profile.sheetName && (
              <>
                <span aria-hidden="true">·</span>
                <span>Sheet: {profile.sheetName}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{profile.issues.length} quality findings</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 break-all">
            {profile.fileName}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {profile.availableSheets && profile.availableSheets.length > 1 && onSheetChange && (
            <label className="inline-flex items-center gap-2 text-sm text-slate-700">
              <span className="text-xs font-medium text-slate-500 whitespace-nowrap">Worksheet:</span>
              <select
                value={profile.sheetName}
                onChange={(e) => onSheetChange(e.target.value)}
                className="min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
              >
                {profile.availableSheets.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
          )}

          <button
            type="button"
            onClick={onReanalyze}
            disabled={isAnalyzing}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 shrink-0 ${isAnalyzing ? "animate-spin" : ""}`} aria-hidden="true" />
            <span>{isAnalyzing ? "Analyzing..." : "Re-run AI Analysis"}</span>
          </button>

          <button
            type="button"
            onClick={onDownloadReport}
            disabled={!canDownloadReport}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Download Report (.md)</span>
          </button>
        </div>
      </div>

      {/* Cloud Persistence Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
        {!user ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-sm text-slate-700">
              <span className="font-semibold text-slate-900">Save this analysis to Firestore.</span>{" "}
              Sign in with Google to store schemas, quality audits, and AI modeling recommendations.
            </div>
            <button
              type="button"
              onClick={onSignInToSave}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
            >
              <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Sign in to Save</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <label className="md:col-span-4 block">
                <span className="block text-xs font-medium text-slate-600 mb-1">
                  Analysis Title
                </span>
                <input
                  type="text"
                  maxLength={180}
                  value={analysisTitle}
                  onChange={(e) => onTitleChange(e.target.value)}
                  placeholder={profile.fileName}
                  className="w-full px-3 py-2 min-h-[40px] text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </label>

              <label className="md:col-span-5 block">
                <span className="block text-xs font-medium text-slate-600 mb-1">
                  Analyst Notes (optional)
                </span>
                <input
                  type="text"
                  maxLength={2000}
                  value={analysisNotes}
                  onChange={(e) => onNotesChange(e.target.value)}
                  placeholder="Add context, business owner, or modeling goal..."
                  className="w-full px-3 py-2 min-h-[40px] text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </label>

              <div className="md:col-span-3 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onSaveToDatabase}
                  disabled={isSaving}
                  className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[40px] text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {saveStatusMessage && !isSaving ? (
                    <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <Bookmark className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {isSaving
                      ? "Saving..."
                      : activeAnalysisId
                      ? "Update Saved Record"
                      : "Save to Database"}
                  </span>
                </button>
              </div>
            </div>

            {(saveStatusMessage || saveError) && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                {saveStatusMessage && (
                  <span className="text-emerald-700 font-medium">{saveStatusMessage}</span>
                )}
                {saveError && <span className="text-red-700 font-medium">{saveError}</span>}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 4-Column Tabular KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Total Rows</p>
          <p className="mt-1.5 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {profile.totalRows.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500">Parsed non-empty records</p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Total Columns</p>
          <p className="mt-1.5 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {profile.totalColumns.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {profile.columns.filter((c) => c.inferredType === "Numeric").length} numeric ·{" "}
            {profile.columns.filter((c) => c.inferredType === "Categorical").length} categorical
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Duplicate Rows</p>
          <p
            className={`mt-1.5 text-2xl font-semibold font-mono tabular-nums ${
              profile.duplicateRowCount > 0 ? "text-amber-700" : "text-slate-900"
            }`}
          >
            {profile.duplicateRowCount.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {profile.duplicatePercent.toFixed(2)}% of rows
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Estimated Memory</p>
          <p className="mt-1.5 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {formatBytes(profile.estimatedMemoryBytes)}
          </p>
          <p className="mt-1 text-xs text-slate-500">In-memory object footprint</p>
        </div>
      </div>

      {/* Collapsible First-10 Sample Rows Preview */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowSampleRows((prev) => !prev)}
          className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <Table className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
            <span className="text-sm font-medium text-slate-900">
              Sample Rows Preview (First {profile.sampleRows.length} rows sent to AI)
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 whitespace-nowrap shrink-0">
            {showSampleRows ? "Hide Table" : "Inspect Sample Rows"}
            {showSampleRows ? (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
          </span>
        </button>

        {showSampleRows && (
          <div className="border-t border-slate-200 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-3 py-2.5 font-medium text-slate-500 font-mono w-10">#</th>
                  {profile.rawHeaders.map((header) => (
                    <th
                      key={header}
                      className="px-3 py-2.5 font-semibold text-slate-700 whitespace-nowrap"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {profile.sampleRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2 text-slate-400 font-mono tabular-nums">{idx + 1}</td>
                    {profile.rawHeaders.map((header) => {
                      const val = row[header];
                      return (
                        <td
                          key={header}
                          className="px-3 py-2 text-slate-700 font-mono max-w-[220px] truncate"
                          title={val === null ? "null" : String(val)}
                        >
                          {val === null ? (
                            <span className="text-slate-400 italic">null</span>
                          ) : (
                            String(val)
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
