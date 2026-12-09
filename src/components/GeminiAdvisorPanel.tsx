import { useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Award,
  BarChart3,
  Briefcase,
  Check,
  Copy,
  Layers,
  RefreshCw,
  Target,
} from "lucide-react";
import type { GeminiAnalysisReport } from "../types/analytics";
import { buildSectionMarkdown } from "../utils/reportExport";

type AdvisorTab = "objectives" | "algorithms" | "statistics" | "business";

interface GeminiAdvisorPanelProps {
  report: GeminiAnalysisReport | null;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function GeminiAdvisorPanel({
  report,
  isLoading,
  error,
  onRetry,
}: GeminiAdvisorPanelProps) {
  const [activeTab, setActiveTab] = useState<AdvisorTab>("objectives");
  const [selectedObjectiveIdx, setSelectedObjectiveIdx] = useState(0);
  const [copiedSection, setCopiedSection] = useState(false);

  const handleCopyCurrentSection = async () => {
    if (!report) return;
    try {
      const md = buildSectionMarkdown(activeTab, report);
      await navigator.clipboard.writeText(md);
      setCopiedSection(true);
      setTimeout(() => setCopiedSection(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <section id="ai-advisor" className="space-y-5 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            AI Analytics &amp; Modeling Strategy
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Dynamically synthesized from your computed schema, column statistics, quality audit, and 10 sample rows.
          </p>
        </div>

        {report && !isLoading && (
          <button
            type="button"
            onClick={handleCopyCurrentSection}
            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            {copiedSection ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                <span>Copied Section</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy Active Section</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Loading State */}
      {isLoading && (
        <div
          aria-live="polite"
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-6"
        >
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div className="space-y-2 flex-1">
              <div className="text-sm font-semibold text-blue-700">
                Synthesizing tailored analytical recommendations...
              </div>
              <p className="text-xs text-slate-500">
                Evaluating candidate targets, feature leakage risks, model families, and statistical tests for your dataset.
              </p>
            </div>
            <RefreshCw className="w-5 h-5 text-blue-700 animate-spin shrink-0" aria-hidden="true" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-pulse">
            <div className="h-36 bg-slate-100 rounded-lg" />
            <div className="h-36 bg-slate-100 rounded-lg" />
          </div>
          <div className="h-44 bg-slate-100 rounded-lg animate-pulse" />
        </div>
      )}

      {/* Error State */}
      {!isLoading && error && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-red-900">
                AI analysis could not be completed
              </h3>
              <p className="text-sm text-red-800 mt-1">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-sm font-medium text-white bg-red-700 hover:bg-red-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>Retry Analysis</span>
          </button>
        </div>
      )}

      {/* Populated Report */}
      {!isLoading && !error && report && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {/* Executive Summary Banner */}
          <div className="p-6 border-b border-slate-200 bg-slate-50/60 space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className="font-semibold text-blue-700">Inferred Domain: {report.datasetDomain}</span>
              <span aria-hidden="true">·</span>
              <span>{report.objectives.length} Analytical Objectives</span>
              <span aria-hidden="true">·</span>
              <span>{report.statisticalTechniques.length} Statistical Techniques</span>
            </div>
            <p className="text-sm sm:text-base text-slate-800 leading-relaxed max-w-4xl">
              {report.executiveSummary}
            </p>
          </div>

          {/* Segmented Tab Bar */}
          <div
            role="tablist"
            aria-label="Advisory report sections"
            className="px-6 pt-4 border-b border-slate-200 flex items-center gap-2 overflow-x-auto"
          >
            {[
              { id: "objectives" as const, label: "Objectives & Features", icon: Target },
              { id: "algorithms" as const, label: "Ranked ML Algorithms", icon: Layers },
              { id: "statistics" as const, label: "Statistical Techniques", icon: BarChart3 },
              { id: "business" as const, label: "Business Outcomes & Risks", icon: Briefcase },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? "border-blue-700 text-blue-700"
                      : "border-transparent text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Panels */}
          <div className="p-6">
            {/* TAB A: Objectives, Target Variables & Key Features */}
            {activeTab === "objectives" && (
              <div className="divide-y divide-slate-200 -my-6">
                {report.objectives.map((obj, idx) => (
                  <article key={obj.id || idx} className="py-6 space-y-5">
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      <div className="space-y-1.5 max-w-3xl">
                        <div className="text-xs font-medium text-blue-700">
                          0{idx + 1}. {obj.objectiveType}
                        </div>
                        <h3 className="text-lg font-semibold text-slate-900">{obj.title}</h3>
                        <p className="text-sm text-slate-600 leading-relaxed">{obj.description}</p>
                      </div>

                      <div className="lg:w-80 shrink-0 bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2">
                        <div className="text-xs font-medium text-slate-500">
                          Candidate Target Variable
                        </div>
                        <div className="font-mono text-sm font-semibold text-slate-900">
                          {obj.targetVariable}
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {obj.targetRationale}
                        </p>
                        <div className="pt-1 border-t border-slate-200 text-xs text-slate-700">
                          <span className="font-semibold">Metrics:</span>{" "}
                          {obj.evaluationMetrics.join(" · ")}
                        </div>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-xs font-semibold text-slate-500 mb-3">
                        Key Input Features &amp; Modeling Roles
                      </h4>
                      <div className="overflow-x-auto border border-slate-200 rounded-lg">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                              <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">
                                Feature
                              </th>
                              <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">
                                Assigned Role
                              </th>
                              <th className="px-3.5 py-2.5 font-semibold">Analytical Rationale</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {obj.keyInputFeatures.map((feat, fIdx) => {
                              const roleColor =
                                feat.role === "Exclude / Leak Risk"
                                  ? "text-red-700"
                                  : feat.role === "Primary Predictor"
                                  ? "text-blue-700"
                                  : feat.role === "Derived Feature Candidate"
                                  ? "text-emerald-700"
                                  : "text-slate-700";

                              return (
                                <tr key={`${feat.feature}-${fIdx}`} className="hover:bg-slate-50/70">
                                  <td className="px-3.5 py-2.5 font-mono font-semibold text-slate-900 whitespace-nowrap">
                                    {feat.feature}
                                  </td>
                                  <td className={`px-3.5 py-2.5 font-semibold whitespace-nowrap ${roleColor}`}>
                                    {feat.role}
                                  </td>
                                  <td className="px-3.5 py-2.5 text-slate-600 leading-relaxed">
                                    {feat.rationale}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* TAB B: Ranked ML Algorithms */}
            {activeTab === "algorithms" && (
              <div className="space-y-6">
                {report.algorithmRankings.length > 1 && (
                  <div className="flex flex-wrap items-center gap-2 pb-2 border-b border-slate-200">
                    <span className="text-xs font-medium text-slate-500 mr-1">
                      Select Objective:
                    </span>
                    {report.algorithmRankings.map((plan, idx) => {
                      const active = selectedObjectiveIdx === idx;
                      return (
                        <button
                          key={plan.objectiveTitle}
                          type="button"
                          onClick={() => setSelectedObjectiveIdx(idx)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? "bg-blue-700 text-white"
                              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                          }`}
                        >
                          {plan.objectiveTitle}
                        </button>
                      );
                    })}
                  </div>
                )}

                {(() => {
                  const activePlan =
                    report.algorithmRankings[selectedObjectiveIdx] ?? report.algorithmRankings[0];
                  if (!activePlan) return null;

                  return (
                    <div className="space-y-6">
                      {/* Best-Suited Spotlight */}
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-blue-700">
                          <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Best-Suited Algorithm · {activePlan.objectiveTitle}</span>
                        </div>
                        <h3 className="text-lg font-bold text-slate-900">
                          {activePlan.bestSuitedAlgorithm}
                        </h3>
                        <p className="text-sm text-slate-700 leading-relaxed">
                          {activePlan.bestSuitedJustification}
                        </p>
                      </div>

                      {/* Ranked Comparison List */}
                      <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl">
                        {activePlan.rankedAlgorithms.map((algo) => (
                          <div key={`${algo.rank}-${algo.algorithmName}`} className="p-5 space-y-3">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <div className="flex flex-wrap items-baseline gap-2.5">
                                <span className="font-mono text-sm font-bold text-blue-700 tabular-nums">
                                  #{algo.rank}
                                </span>
                                <h4 className="text-base font-semibold text-slate-900">
                                  {algo.algorithmName}
                                </h4>
                                <span className="text-xs text-slate-500">
                                  {algo.family} · {algo.fitAssessment}
                                </span>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                              <div>
                                <p className="font-semibold text-emerald-800 mb-1">Strengths</p>
                                <ul className="space-y-1 text-slate-600 list-disc pl-4">
                                  {algo.strengths.map((s, i) => (
                                    <li key={i}>{s}</li>
                                  ))}
                                </ul>
                              </div>
                              <div>
                                <p className="font-semibold text-amber-800 mb-1">Trade-offs</p>
                                <ul className="space-y-1 text-slate-600 list-disc pl-4">
                                  {algo.tradeOffs.map((t, i) => (
                                    <li key={i}>{t}</li>
                                  ))}
                                </ul>
                              </div>
                            </div>

                            <p className="text-xs text-slate-700 pt-1">
                              <span className="font-semibold text-slate-900">
                                Key Hyperparameters &amp; Tuning:
                              </span>{" "}
                              {algo.hyperparameterFocus}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* TAB C: Statistical & Analytical Techniques */}
            {activeTab === "statistics" && (
              <div className="divide-y divide-slate-200 -my-6">
                {report.statisticalTechniques.map((tech, idx) => (
                  <article key={`${tech.techniqueName}-${idx}`} className="py-5 space-y-2.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <span className="text-xs font-medium text-blue-700">{tech.category}</span>
                        <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                          {tech.techniqueName}
                        </h3>
                      </div>
                      <div className="text-xs font-mono text-slate-600">
                        Columns: {tech.applicableColumns.join(", ")}
                      </div>
                    </div>

                    <p className="text-sm text-slate-700 leading-relaxed">{tech.purpose}</p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 text-xs">
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                        <p className="font-semibold text-slate-900 mb-1">
                          Test Specification / Method
                        </p>
                        <p className="text-slate-600 leading-relaxed">{tech.hypothesisOrMethod}</p>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                        <p className="font-semibold text-slate-900 mb-1">
                          Interpretation &amp; Decision Rule
                        </p>
                        <p className="text-slate-600 leading-relaxed">{tech.interpretationGuide}</p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* TAB D: Business Applications, Outcomes & Risks */}
            {activeTab === "business" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <h3 className="text-base font-semibold text-slate-900">
                    Business Applications &amp; Expected Outcomes
                  </h3>
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl">
                    {report.businessApplications.map((app, idx) => (
                      <div key={idx} className="p-4 space-y-1.5">
                        <div className="text-xs font-medium text-blue-700">
                          Stakeholder: {app.stakeholder}
                        </div>
                        <h4 className="text-sm font-semibold text-slate-900">{app.useCase}</h4>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {app.expectedOutcome}
                        </p>
                        <p className="text-xs text-emerald-800 font-medium pt-0.5">
                          Target KPI Impact: {app.kpiImpact}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-base font-semibold text-slate-900">
                    Analytical Limitations &amp; Risks
                  </h3>
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl">
                    {report.limitationsAndRisks.map((risk, idx) => {
                      const sevColor =
                        risk.severity === "High"
                          ? "text-red-700"
                          : risk.severity === "Medium"
                          ? "text-amber-700"
                          : "text-blue-700";

                      return (
                        <div key={idx} className="p-4 space-y-1.5">
                          <div className={`inline-flex items-center gap-1.5 text-xs font-semibold ${sevColor}`}>
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>{risk.severity} Risk</span>
                          </div>
                          <h4 className="text-sm font-semibold text-slate-900">{risk.riskTitle}</h4>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {risk.description}
                          </p>
                          <p className="text-xs text-slate-800 leading-relaxed pt-0.5">
                            <span className="font-semibold">Mitigation:</span>{" "}
                            {risk.mitigationStrategy}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
