import type { DatasetProfile, GeminiAnalysisReport } from "../types/analytics";
import { formatBytes } from "./profiler";

export function buildFullMarkdownReport(
  profile: DatasetProfile,
  report: GeminiAnalysisReport | null
): string {
  const lines: string[] = [];

  lines.push(`# Data Analytics Advisory Report: ${profile.fileName}`);
  lines.push("");
  lines.push("## 1. Dataset Overview");
  lines.push(`- **File Format:** ${profile.fileFormat}${profile.sheetName ? ` (Sheet: ${profile.sheetName})` : ""}`);
  lines.push(`- **File Size:** ${formatBytes(profile.fileSizeBytes)}`);
  lines.push(`- **Estimated In-Memory Footprint:** ${formatBytes(profile.estimatedMemoryBytes)}`);
  lines.push(`- **Total Rows:** ${profile.totalRows.toLocaleString()}`);
  lines.push(`- **Total Columns:** ${profile.totalColumns.toLocaleString()}`);
  lines.push(
    `- **Duplicate Rows:** ${profile.duplicateRowCount.toLocaleString()} (${profile.duplicatePercent.toFixed(2)}%)`
  );
  lines.push("");

  lines.push("## 2. Column Profiling Summary");
  lines.push("| Column | Type | Missing | Unique | Summary Stats |");
  lines.push("| :--- | :--- | ---: | ---: | :--- |");
  for (const col of profile.columns) {
    let stats = "—";
    if (col.inferredType === "Numeric" && col.min !== undefined && col.max !== undefined) {
      stats = `Min: ${col.min.toLocaleString()} · Max: ${col.max.toLocaleString()} · Mean: ${col.mean?.toFixed(2)}`;
    } else if (col.inferredType === "Datetime" && col.minDate) {
      stats = `Range: ${col.minDate} to ${col.maxDate}`;
    } else if (col.topValue !== undefined) {
      stats = `Top: "${col.topValue}" (${col.topValueCount})`;
    }
    lines.push(
      `| ${col.name} | ${col.inferredType} | ${col.missingCount} (${col.missingPercent.toFixed(1)}%) | ${col.uniqueCount} | ${stats} |`
    );
  }
  lines.push("");

  lines.push("## 3. Data Quality Audit & Preprocessing Steps");
  if (profile.issues.length === 0) {
    lines.push("No significant data quality anomalies were automatically detected.");
  } else {
    for (const issue of profile.issues) {
      lines.push(`### [${issue.severity.toUpperCase()}] ${issue.category}${issue.column ? ` — ${issue.column}` : ""}`);
      lines.push(`- **Finding:** ${issue.summary}`);
      lines.push(`- **Impact:** ${issue.impact}`);
      lines.push(`- **Recommended Preprocessing:** ${issue.preprocessingStep}`);
      if (issue.codeHint) {
        lines.push(`- **Code Hint:** \`${issue.codeHint}\``);
      }
      lines.push("");
    }
  }

  if (report) {
    lines.push("## 4. AI-Powered Analytics Strategy");
    lines.push(`**Detected Domain:** ${report.datasetDomain}`);
    lines.push("");
    lines.push(report.executiveSummary);
    lines.push("");

    lines.push("### A. Analytical Objectives, Target Variables & Key Features");
    for (const obj of report.objectives) {
      lines.push(`#### ${obj.title} (${obj.objectiveType})`);
      lines.push(obj.description);
      lines.push(`- **Candidate Target:** \`${obj.targetVariable}\` — ${obj.targetRationale}`);
      lines.push(`- **Evaluation Metrics:** ${obj.evaluationMetrics.join(", ")}`);
      lines.push("- **Key Input Features:**");
      for (const f of obj.keyInputFeatures) {
        lines.push(`  - \`${f.feature}\` (*${f.role}*): ${f.rationale}`);
      }
      lines.push("");
    }

    lines.push("### B. Ranked Machine Learning Algorithms");
    for (const plan of report.algorithmRankings) {
      lines.push(`#### Objective: ${plan.objectiveTitle}`);
      lines.push(`- **Best-Suited Algorithm:** **${plan.bestSuitedAlgorithm}**`);
      lines.push(`- **Justification:** ${plan.bestSuitedJustification}`);
      lines.push("");
      for (const algo of plan.rankedAlgorithms) {
        lines.push(
          `${algo.rank}. **${algo.algorithmName}** (${algo.family} · ${algo.fitAssessment})`
        );
        lines.push(`   - Strengths: ${algo.strengths.join("; ")}`);
        lines.push(`   - Trade-offs: ${algo.tradeOffs.join("; ")}`);
        lines.push(`   - Tuning Focus: ${algo.hyperparameterFocus}`);
      }
      lines.push("");
    }

    lines.push("### C. Statistical & Analytical Techniques");
    for (const tech of report.statisticalTechniques) {
      lines.push(`- **${tech.techniqueName}** (*${tech.category}*)`);
      lines.push(`  - Columns: ${tech.applicableColumns.map((c) => `\`${c}\``).join(", ")}`);
      lines.push(`  - Purpose: ${tech.purpose}`);
      lines.push(`  - Method / Hypothesis: ${tech.hypothesisOrMethod}`);
      lines.push(`  - Interpretation: ${tech.interpretationGuide}`);
    }
    lines.push("");

    lines.push("### D. Business Applications, Outcomes & Risks");
    lines.push("#### Business Applications");
    for (const app of report.businessApplications) {
      lines.push(`- **${app.useCase}** (*Stakeholder: ${app.stakeholder}*)`);
      lines.push(`  - Expected Outcome: ${app.expectedOutcome}`);
      lines.push(`  - KPI Impact: ${app.kpiImpact}`);
    }
    lines.push("");
    lines.push("#### Limitations & Analytical Risks");
    for (const risk of report.limitationsAndRisks) {
      lines.push(`- **[${risk.severity}] ${risk.riskTitle}:** ${risk.description}`);
      lines.push(`  - Mitigation: ${risk.mitigationStrategy}`);
    }
  }

  return lines.join("\n");
}

export function buildSectionMarkdown(
  section: "objectives" | "algorithms" | "statistics" | "business",
  report: GeminiAnalysisReport
): string {
  const lines: string[] = [];
  if (section === "objectives") {
    lines.push(`## Analytical Objectives & Feature Architecture (${report.datasetDomain})`);
    for (const obj of report.objectives) {
      lines.push(`\n### ${obj.title} (${obj.objectiveType})`);
      lines.push(obj.description);
      lines.push(`- Candidate Target: ${obj.targetVariable} — ${obj.targetRationale}`);
      lines.push(`- Metrics: ${obj.evaluationMetrics.join(", ")}`);
      for (const f of obj.keyInputFeatures) {
        lines.push(`  - ${f.feature} (${f.role}): ${f.rationale}`);
      }
    }
  } else if (section === "algorithms") {
    lines.push(`## Ranked Machine Learning Algorithms (${report.datasetDomain})`);
    for (const plan of report.algorithmRankings) {
      lines.push(`\n### ${plan.objectiveTitle}`);
      lines.push(`Best-Suited: ${plan.bestSuitedAlgorithm} — ${plan.bestSuitedJustification}`);
      for (const algo of plan.rankedAlgorithms) {
        lines.push(`${algo.rank}. ${algo.algorithmName} (${algo.family} - ${algo.fitAssessment})`);
        lines.push(`   Strengths: ${algo.strengths.join("; ")}`);
        lines.push(`   Trade-offs: ${algo.tradeOffs.join("; ")}`);
        lines.push(`   Tuning: ${algo.hyperparameterFocus}`);
      }
    }
  } else if (section === "statistics") {
    lines.push(`## Statistical & Analytical Techniques (${report.datasetDomain})`);
    for (const tech of report.statisticalTechniques) {
      lines.push(`\n### ${tech.techniqueName} (${tech.category})`);
      lines.push(`- Columns: ${tech.applicableColumns.join(", ")}`);
      lines.push(`- Purpose: ${tech.purpose}`);
      lines.push(`- Method: ${tech.hypothesisOrMethod}`);
      lines.push(`- Interpretation: ${tech.interpretationGuide}`);
    }
  } else {
    lines.push(`## Business Applications & Risks (${report.datasetDomain})`);
    lines.push("\n### Business Applications");
    for (const app of report.businessApplications) {
      lines.push(`- ${app.useCase} (${app.stakeholder}): ${app.expectedOutcome} [KPI: ${app.kpiImpact}]`);
    }
    lines.push("\n### Limitations & Risks");
    for (const risk of report.limitationsAndRisks) {
      lines.push(`- [${risk.severity}] ${risk.riskTitle}: ${risk.description} | Mitigation: ${risk.mitigationStrategy}`);
    }
  }
  return lines.join("\n");
}

export function triggerFileDownload(filename: string, content: string, mimeType = "text/markdown;charset=utf-8") {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
