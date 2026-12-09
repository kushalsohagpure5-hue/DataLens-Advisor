import { useMemo, useState } from "react";
import { AlertOctagon, AlertTriangle, Check, CheckCircle2, Copy, Info } from "lucide-react";
import type { DataQualityIssue, IssueSeverity } from "../types/analytics";

interface QualityIssuesPanelProps {
  issues: DataQualityIssue[];
}

export function QualityIssuesPanel({ issues }: QualityIssuesPanelProps) {
  const [severityFilter, setSeverityFilter] = useState<"all" | IssueSeverity>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const counts = useMemo(() => {
    return {
      all: issues.length,
      high: issues.filter((i) => i.severity === "high").length,
      medium: issues.filter((i) => i.severity === "medium").length,
      low: issues.filter((i) => i.severity === "low").length,
    };
  }, [issues]);

  const filteredIssues = useMemo(() => {
    if (severityFilter === "all") return issues;
    return issues.filter((i) => i.severity === severityFilter);
  }, [issues, severityFilter]);

  const handleCopyCode = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      // Ignore clipboard failures gracefully
    }
  };

  return (
    <section id="quality-audit" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Data Quality Audit &amp; Preprocessing Plan
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Automated checks for missingness, constant columns, high cardinality, mixed types, duplicates, and extreme skew.
          </p>
        </div>

        {issues.length > 0 && (
          <div
            role="tablist"
            aria-label="Filter quality findings by severity"
            className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg self-start sm:self-auto"
          >
            {(["all", "high", "medium", "low"] as const).map((sev) => {
              const label =
                sev === "all"
                  ? `All (${counts.all})`
                  : sev === "high"
                  ? `High (${counts.high})`
                  : sev === "medium"
                  ? `Medium (${counts.medium})`
                  : `Low (${counts.low})`;
              const active = severityFilter === sev;
              return (
                <button
                  key={sev}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSeverityFilter(sev)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {issues.length === 0 ? (
          <div className="p-6 flex items-start gap-3.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                No major structural quality hazards detected
              </h3>
              <p className="text-sm text-slate-600 mt-1">
                All columns contain consistent types, zero missing values, no exact duplicate rows,
                and healthy variance. Proceed directly to feature engineering and cross-validation.
              </p>
            </div>
          </div>
        ) : filteredIssues.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">
            No issues match the selected severity level.
          </div>
        ) : (
          <ul className="divide-y divide-slate-200">
            {filteredIssues.map((issue) => {
              const severityMeta =
                issue.severity === "high"
                  ? {
                      icon: AlertOctagon,
                      label: "High Severity",
                      color: "text-red-700",
                    }
                  : issue.severity === "medium"
                  ? {
                      icon: AlertTriangle,
                      label: "Medium Severity",
                      color: "text-amber-700",
                    }
                  : {
                      icon: Info,
                      label: "Low Severity",
                      color: "text-blue-700",
                    };
              const SeverityIcon = severityMeta.icon;

              return (
                <li key={issue.id} className="p-5 hover:bg-slate-50/50 transition-colors">
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="space-y-2 max-w-4xl">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        <span
                          className={`inline-flex items-center gap-1.5 font-semibold ${severityMeta.color}`}
                        >
                          <SeverityIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{severityMeta.label}</span>
                        </span>
                        <span className="text-slate-400" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-medium text-slate-700">{issue.category}</span>
                        {issue.column && (
                          <>
                            <span className="text-slate-400" aria-hidden="true">
                              ·
                            </span>
                            <span className="font-mono font-semibold text-slate-900">
                              {issue.column}
                            </span>
                          </>
                        )}
                      </div>

                      <p className="text-sm font-medium text-slate-900">{issue.summary}</p>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        <span className="font-semibold text-slate-700">Impact:</span> {issue.impact}
                      </p>
                      <p className="text-xs text-slate-800 leading-relaxed">
                        <span className="font-semibold text-blue-800">Preprocessing step:</span>{" "}
                        {issue.preprocessingStep}
                      </p>
                    </div>

                    {issue.codeHint && (
                      <div className="lg:w-80 shrink-0 bg-slate-50 border border-slate-200 rounded-lg p-3 flex items-start justify-between gap-2">
                        <code className="text-xs font-mono text-slate-800 break-all leading-relaxed">
                          {issue.codeHint}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopyCode(issue.id, issue.codeHint!)}
                          aria-label={`Copy preprocessing code for ${issue.column ?? issue.category}`}
                          className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 rounded transition-colors shrink-0 cursor-pointer"
                        >
                          {copiedId === issue.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
