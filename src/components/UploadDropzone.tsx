import { useState, type DragEvent } from "react";
import { AlertCircle, ArrowRight, FileSpreadsheet, UploadCloud } from "lucide-react";
import { SAMPLE_DATASETS, type SampleDatasetSpec } from "../utils/sampleDatasets";

interface UploadDropzoneProps {
  onFileSelected: (file: File) => void;
  onSampleSelected: (sample: SampleDatasetSpec) => void;
  isParsing: boolean;
  errorMessage: string | null;
  onClearError: () => void;
  onTriggerFilePicker: () => void;
}

export function UploadDropzone({
  onFileSelected,
  onSampleSelected,
  isParsing,
  errorMessage,
  onClearError,
  onTriggerFilePicker,
}: UploadDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const droppedFiles = e.dataTransfer?.files;
    if (droppedFiles && droppedFiles.length > 0) {
      onFileSelected(droppedFiles[0]);
    }
  };

  return (
    <div className="space-y-12">
      {/* Hero + Upload Focal Anchor */}
      <section id="upload-workspace" className="pt-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center space-y-5">
            <p className="text-sm font-medium text-blue-700">
              Automated Profiling &amp; Analytics Architecture
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-bold tracking-tight text-slate-900 leading-[1.15]">
              Turn raw spreadsheets into a rigorous modeling strategy
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-[60ch]">
              Upload any CSV or Excel workbook. We compute full schema statistics,
              detect structural quality hazards locally in your browser, and
              generate dataset-specific analytical and machine learning plans.
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
              <span>Formats: .csv, .xlsx, .xls</span>
              <span aria-hidden="true">·</span>
              <span>Client-side statistical profiling</span>
              <span aria-hidden="true">·</span>
              <span>Exportable Markdown report</span>
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col">
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              role="region"
              aria-label="Dataset upload dropzone"
              className={`flex-1 flex flex-col items-center justify-center text-center rounded-xl border-2 border-dashed px-6 py-14 transition-colors ${
                isDragging
                  ? "border-blue-600 bg-blue-50/70"
                  : "border-slate-300 bg-white hover:border-slate-400"
              }`}
            >
              <div className="w-12 h-12 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-blue-700 mb-4">
                <UploadCloud className="w-6 h-6" aria-hidden="true" />
              </div>

              <h2 className="text-lg font-semibold text-slate-900 mb-1.5">
                {isParsing
                  ? "Parsing and profiling dataset..."
                  : "Drag and drop your CSV or Excel file here"}
              </h2>
              <p className="text-sm text-slate-500 mb-6 max-w-md">
                Supports UTF-8 CSV files and multi-sheet Excel workbooks (.xlsx, .xls).
                Only schema statistics and the first 10 rows are shared for AI advisory.
              </p>

              <button
                type="button"
                disabled={isParsing}
                onClick={onTriggerFilePicker}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                <FileSpreadsheet className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isParsing ? "Processing File..." : "Browse Computer"}</span>
              </button>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3.5 flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="text-sm text-red-900">
                    <p className="font-semibold">Unable to parse dataset</p>
                    <p className="text-red-800 mt-0.5">{errorMessage}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClearError}
                  className="text-xs font-medium text-red-700 hover:text-red-900 underline underline-offset-2 shrink-0 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Sample Datasets Row */}
      <section id="sample-datasets" className="pt-4 border-t border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              Try with a benchmark dataset
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Load a sample CSV through the exact same local profiler and live Gemini advisory pipeline.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {SAMPLE_DATASETS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              disabled={isParsing}
              onClick={() => onSampleSelected(sample)}
              className="group text-left bg-white border border-slate-200 hover:border-blue-400 rounded-xl p-5 transition-colors flex flex-col justify-between gap-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <div>
                <p className="text-xs font-medium text-slate-500">
                  {sample.domain} · <span className="font-mono">{sample.fileName}</span>
                </p>
                <h3 className="text-base font-semibold text-slate-900 mt-1.5 group-hover:text-blue-700 transition-colors">
                  {sample.title}
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  {sample.description}
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700">
                <span>Profile &amp; Analyze</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Capabilities Breakdown */}
      <section id="capabilities" className="pt-4 border-t border-slate-200 pb-6">
        <h2 className="text-xl font-semibold text-slate-900 mb-5">
          What the advisor computes automatically
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 bg-white border border-slate-200 rounded-xl p-6">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              01. Deterministic Schema Profiling
            </h3>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Computes exact row/column counts, duplicate detection, in-memory footprint,
              type inference (Numeric, Categorical, Datetime, Boolean, Text), missingness,
              cardinality, and descriptive moments before invoking AI.
            </p>
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              02. Structural Quality Audit
            </h3>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Flags zero-variance constant columns, mixed formatting tokens, high-cardinality
              identifiers, duplicate rows, and heavy skew with actionable preprocessing recipes.
            </p>
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              03. Tailored ML &amp; Statistical Advisory
            </h3>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Adapts candidate targets, ranked model families, statistical hypothesis tests,
              business outcomes, and leakage caveats directly to your dataset&apos;s columns.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
