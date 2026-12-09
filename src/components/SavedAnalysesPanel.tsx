import { useMemo, useState } from "react";
import type { User } from "firebase/auth";
import {
  BookmarkCheck,
  Database,
  FolderOpen,
  LogIn,
  LogOut,
  Search,
  Trash2,
} from "lucide-react";
import type { SavedAnalysisSummary } from "../services/analysisRepository";

interface SavedAnalysesPanelProps {
  authReady: boolean;
  user: User | null;
  authBusy: boolean;
  authError: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  savedItems: SavedAnalysisSummary[];
  isLoadingList: boolean;
  listError: string | null;
  activeAnalysisId: string | null;
  onOpenSaved: (analysisId: string) => void;
  onDeleteSaved: (analysisId: string) => void;
  openingId: string | null;
  deletingId: string | null;
}

export function SavedAnalysesPanel({
  authReady,
  user,
  authBusy,
  authError,
  onSignIn,
  onSignOut,
  savedItems,
  isLoadingList,
  listError,
  activeAnalysisId,
  onOpenSaved,
  onDeleteSaved,
  openingId,
  deletingId,
}: SavedAnalysesPanelProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return savedItems;
    return savedItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.fileName.toLowerCase().includes(q) ||
        item.datasetDomain.toLowerCase().includes(q)
    );
  }, [savedItems, searchQuery]);

  return (
    <section id="saved-library" className="pt-4 border-t border-slate-200 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Saved Analytics Library
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Persist dataset profiles, quality audits, and AI modeling strategies in your Firestore database.
          </p>
        </div>

        {authReady && user && (
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
            <span className="font-medium text-slate-800">
              {user.displayName || user.email || "Signed-in User"}
            </span>
            {user.email && user.displayName && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{user.email}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onSignOut}
              disabled={authBusy}
              className="inline-flex items-center gap-1.5 text-slate-700 hover:text-slate-900 font-medium underline underline-offset-2 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        )}
      </div>

      {authError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          {authError}
        </div>
      )}

      {!authReady ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 animate-pulse">
          <div className="h-5 w-48 bg-slate-100 rounded mb-3" />
          <div className="h-4 w-80 bg-slate-100 rounded" />
        </div>
      ) : !user ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-blue-700 shrink-0">
              <Database className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Connect your workspace to cloud storage
              </h3>
              <p className="text-sm text-slate-600 mt-1 max-w-2xl">
                Sign in with Google to save dataset schemas, quality findings, analyst notes,
                and AI strategy reports to Firestore and reopen them anytime.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onSignIn}
            disabled={authBusy}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
          >
            <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{authBusy ? "Signing in..." : "Sign in with Google"}</span>
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70">
            <div className="text-xs font-medium text-slate-600 font-mono tabular-nums">
              {savedItems.length} saved {savedItems.length === 1 ? "analysis" : "analyses"}
            </div>

            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search saved analyses..."
                aria-label="Search saved analyses"
                className="w-full sm:w-64 pl-9 pr-3 py-1.5 min-h-[38px] text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          {listError && (
            <div role="alert" className="p-5 text-sm text-red-800 bg-red-50 border-b border-red-200">
              {listError}
            </div>
          )}

          {isLoadingList ? (
            <div className="p-5 space-y-3 animate-pulse">
              <div className="h-12 bg-slate-100 rounded-lg" />
              <div className="h-12 bg-slate-100 rounded-lg" />
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="p-6 text-sm text-slate-500">
              {savedItems.length === 0
                ? "No saved analyses yet. Upload or load a dataset, then click Save to Database to store it here."
                : "No saved analyses match your search query."}
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {filteredItems.map((item) => {
                const isActive = item.id === activeAnalysisId;
                const isOpening = openingId === item.id;
                const isDeleting = deletingId === item.id;
                const updatedDate = new Date(item.updatedAtMs).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                });

                return (
                  <li
                    key={item.id}
                    className={`px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${
                      isActive ? "bg-blue-50/40" : "hover:bg-slate-50/70"
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-medium text-blue-700">{item.datasetDomain}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{item.fileFormat}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {item.totalRows.toLocaleString()} rows × {item.totalColumns} cols
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Updated {updatedDate}</span>
                        {isActive && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                              <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Active</span>
                            </span>
                          </>
                        )}
                      </div>

                      <h3 className="text-sm font-semibold text-slate-900 truncate">
                        {item.title}
                      </h3>

                      <p className="text-xs text-slate-500 font-mono truncate">
                        {item.fileName}
                        {item.notes ? ` — ${item.notes}` : ""}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenSaved(item.id)}
                        disabled={isOpening || isDeleting}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{isOpening ? "Loading..." : "Open"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteSaved(item.id)}
                        disabled={isOpening || isDeleting}
                        aria-label={`Delete saved analysis ${item.title}`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-medium text-red-700 bg-white border border-slate-300 hover:bg-red-50 hover:border-red-300 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{isDeleting ? "Deleting..." : "Delete"}</span>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
