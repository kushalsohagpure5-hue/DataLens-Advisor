import { Upload } from "lucide-react";

interface TopBarProps {
  hasDataset: boolean;
  onResetToUpload: () => void;
  onQuickFilePick: () => void;
}

export function TopBar({
  hasDataset,
  onResetToUpload,
  onQuickFilePick,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1320px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={onResetToUpload}
          className="font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 hover:text-blue-700 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 rounded"
        >
          DataLens Advisor
        </button>

        {/* Zone 2: 4 concise single-line text nav links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          {hasDataset ? (
            <>
              <a
                href="#overview"
                className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Overview
              </a>
              <a
                href="#column-profile"
                className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Column Profile
              </a>
              <a
                href="#quality-audit"
                className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Quality Audit
              </a>
              <a
                href="#ai-advisor"
                className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                AI Strategy
              </a>
              <a
                href="#saved-library"
                className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Saved Library
              </a>
            </>
          ) : (
            <>
              <a
                href="#upload-workspace"
                className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Upload
              </a>
              <a
                href="#sample-datasets"
                className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Sample Datasets
              </a>
              <a
                href="#saved-library"
                className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Saved Library
              </a>
              <a
                href="#capabilities"
                className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Capabilities
              </a>
            </>
          )}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onQuickFilePick}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{hasDataset ? "Upload New Dataset" : "Select File"}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
