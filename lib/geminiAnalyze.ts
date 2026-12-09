import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import type { DatasetProfile, GeminiAnalysisReport } from "../src/types/analytics.ts";

const analysisResponseSchema = {
  type: Type.OBJECT,
  properties: {
    datasetDomain: {
      type: Type.STRING,
      description:
        "Short domain classification inferred from the dataset columns and rows (e.g., Retail Customer Churn, Residential Real Estate Pricing).",
    },
    executiveSummary: {
      type: Type.STRING,
      description:
        "2-4 sentence executive synthesis of the dataset's analytical potential, structural readiness, and primary modeling direction.",
    },
    objectives: {
      type: Type.ARRAY,
      description:
        "2 to 4 concrete analytical objectives tailored specifically to the dataset columns.",
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          objectiveType: {
            type: Type.STRING,
            description:
              "e.g., Binary Classification, Multi-class Classification, Regression, Forecasting, Clustering / Segmentation, Anomaly Detection, Survival Analysis",
          },
          description: { type: Type.STRING },
          targetVariable: {
            type: Type.STRING,
            description:
              "Exact column name from the dataset, or 'Unsupervised (No fixed target)' if segmentation/clustering.",
          },
          targetRationale: { type: Type.STRING },
          keyInputFeatures: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                feature: { type: Type.STRING },
                role: {
                  type: Type.STRING,
                  description:
                    "Must be one of: Primary Predictor, Contextual / Interaction, Derived Feature Candidate, Exclude / Leak Risk",
                },
                rationale: { type: Type.STRING },
              },
              required: ["feature", "role", "rationale"],
            },
          },
          evaluationMetrics: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: [
          "id",
          "title",
          "objectiveType",
          "description",
          "targetVariable",
          "targetRationale",
          "keyInputFeatures",
          "evaluationMetrics",
        ],
      },
    },
    algorithmRankings: {
      type: Type.ARRAY,
      description: "One ranked algorithm plan per analytical objective defined above.",
      items: {
        type: Type.OBJECT,
        properties: {
          objectiveTitle: { type: Type.STRING },
          bestSuitedAlgorithm: { type: Type.STRING },
          bestSuitedJustification: {
            type: Type.STRING,
            description:
              "Detailed justification referencing dataset size, feature types, missingness, class balance/skew, and interpretability needs.",
          },
          rankedAlgorithms: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                rank: { type: Type.INTEGER },
                algorithmName: { type: Type.STRING },
                family: { type: Type.STRING },
                fitAssessment: {
                  type: Type.STRING,
                  description:
                    "Short qualitative label such as Best Overall, Strong Baseline, High Accuracy Alternative, Interpretable Benchmark.",
                },
                strengths: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                tradeOffs: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                hyperparameterFocus: { type: Type.STRING },
              },
              required: [
                "rank",
                "algorithmName",
                "family",
                "fitAssessment",
                "strengths",
                "tradeOffs",
                "hyperparameterFocus",
              ],
            },
          },
        },
        required: [
          "objectiveTitle",
          "bestSuitedAlgorithm",
          "bestSuitedJustification",
          "rankedAlgorithms",
        ],
      },
    },
    statisticalTechniques: {
      type: Type.ARRAY,
      description:
        "4 to 6 relevant statistical and exploratory analytical techniques grounded in the dataset's actual columns and types.",
      items: {
        type: Type.OBJECT,
        properties: {
          techniqueName: { type: Type.STRING },
          category: {
            type: Type.STRING,
            description:
              "e.g., Hypothesis Testing, Correlation & Association, Dimensionality Reduction, Time-Series Analysis, Variance Analysis",
          },
          applicableColumns: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          purpose: { type: Type.STRING },
          hypothesisOrMethod: { type: Type.STRING },
          interpretationGuide: { type: Type.STRING },
        },
        required: [
          "techniqueName",
          "category",
          "applicableColumns",
          "purpose",
          "hypothesisOrMethod",
          "interpretationGuide",
        ],
      },
    },
    businessApplications: {
      type: Type.ARRAY,
      description:
        "3 to 5 concrete business applications and expected outcomes tailored to this dataset.",
      items: {
        type: Type.OBJECT,
        properties: {
          useCase: { type: Type.STRING },
          stakeholder: { type: Type.STRING },
          expectedOutcome: { type: Type.STRING },
          kpiImpact: { type: Type.STRING },
        },
        required: ["useCase", "stakeholder", "expectedOutcome", "kpiImpact"],
      },
    },
    limitationsAndRisks: {
      type: Type.ARRAY,
      description:
        "3 to 5 concrete analytical limitations, data biases, leakage risks, or deployment caveats grounded in the profile.",
      items: {
        type: Type.OBJECT,
        properties: {
          riskTitle: { type: Type.STRING },
          severity: {
            type: Type.STRING,
            description: "Must be one of: High, Medium, Low",
          },
          description: { type: Type.STRING },
          mitigationStrategy: { type: Type.STRING },
        },
        required: ["riskTitle", "severity", "description", "mitigationStrategy"],
      },
    },
  },
  required: [
    "datasetDomain",
    "executiveSummary",
    "objectives",
    "algorithmRankings",
    "statisticalTechniques",
    "businessApplications",
    "limitationsAndRisks",
  ],
};

function buildAnalysisPrompt(profile: DatasetProfile): string {
  const compactColumns = profile.columns.map((col) => ({
    name: col.name,
    inferredType: col.inferredType,
    nonNullCount: col.nonNullCount,
    missingCount: col.missingCount,
    missingPercent: Number(col.missingPercent.toFixed(2)),
    uniqueCount: col.uniqueCount,
    isConstant: col.isConstant,
    isHighCardinality: col.isHighCardinality,
    mixedTypeDetected: col.mixedTypeDetected,
    mixedTypeSummary: col.mixedTypeSummary,
    ...(col.inferredType === "Numeric"
      ? {
          min: col.min,
          max: col.max,
          mean: col.mean !== undefined ? Number(col.mean.toFixed(4)) : undefined,
          median: col.median !== undefined ? Number(col.median.toFixed(4)) : undefined,
          stdDev: col.stdDev !== undefined ? Number(col.stdDev.toFixed(4)) : undefined,
        }
      : {}),
    ...(col.inferredType === "Datetime"
      ? {
          minDate: col.minDate,
          maxDate: col.maxDate,
        }
      : {}),
    ...(col.topValue !== undefined
      ? {
          topValue: col.topValue,
          topValueCount: col.topValueCount,
          topValues: col.topValues?.slice(0, 3),
        }
      : {}),
    sampleValues: col.sampleValues.slice(0, 5),
  }));

  const compactIssues = profile.issues.map((issue) => ({
    severity: issue.severity,
    category: issue.category,
    column: issue.column ?? "Dataset-wide",
    summary: issue.summary,
  }));

  const payload = {
    overview: {
      fileName: profile.fileName,
      fileFormat: profile.fileFormat,
      sheetName: profile.sheetName,
      totalRows: profile.totalRows,
      totalColumns: profile.totalColumns,
      duplicateRowCount: profile.duplicateRowCount,
      duplicatePercent: Number(profile.duplicatePercent.toFixed(2)),
    },
    columnProfiles: compactColumns,
    detectedDataQualityIssues: compactIssues,
    sampleRowsFirst10: profile.sampleRows.slice(0, 10),
  };

  return `Analyze the following profiled dataset and produce a rigorous, dataset-specific data science and analytics advisory report.

Every recommendation MUST reference the exact column names, data types, sample values, sample size (${profile.totalRows} rows), missingness patterns, cardinality, and detected quality issues in the payload below. Do NOT emit generic boilerplate or restrict yourself to a fixed list of algorithms—choose the genuinely optimal algorithms for this exact dataset's structure (including tabular gradient boosters, linear/regularized models, generalized additive models, survival models, time-series models like Prophet/ARIMA/SARIMAX/TFT, clustering like HDBSCAN/GMM/K-Prototypes, NLP/embedding pipelines, anomaly detection like Isolation Forest, etc., whenever warranted).

For feature roles, identify potential target leakage columns or identifier columns that should be excluded, and suggest high-leverage derived features based on the actual columns present.

Profiled Dataset Payload:
${JSON.stringify(payload, null, 2)}`;
}

export class GeminiHttpError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

export async function analyzeDatasetWithGemini(
  profile: DatasetProfile | undefined
): Promise<GeminiAnalysisReport> {
  if (!profile || !Array.isArray(profile.columns) || profile.columns.length === 0) {
    throw new GeminiHttpError(
      400,
      "A valid dataset profile with at least one column is required."
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new GeminiHttpError(
      500,
      "GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY to your environment variables (Settings > Secrets or Vercel Project Environment Variables)."
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  try {
    const prompt = buildAnalysisPrompt(profile);

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: prompt,
      config: {
        systemInstruction:
          "You are a Principal Data Scientist and Analytics Architect. Given a computed dataset schema, column statistics, quality audit, and 10 sample rows, produce a deeply grounded, practical, mathematically sound analytics advisory plan. Always cite exact column names from the input.",
        responseMimeType: "application/json",
        responseSchema: analysisResponseSchema,
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.HIGH,
        },
      },
    });

    const rawText = response.text?.trim();
    if (!rawText) {
      throw new GeminiHttpError(
        502,
        "The AI service returned an empty response. Please try again."
      );
    }

    return JSON.parse(rawText) as GeminiAnalysisReport;
  } catch (err: unknown) {
    if (err instanceof GeminiHttpError) throw err;

    const message =
      err instanceof Error ? err.message : "Failed to analyze dataset with Gemini API.";

    if (
      message.includes("PERMISSION_DENIED") ||
      message.includes("API_KEY_INVALID") ||
      message.includes("403")
    ) {
      throw new GeminiHttpError(
        403,
        "API key authorization failed. Please verify your GEMINI_API_KEY environment variable."
      );
    }
    if (message.includes("RESOURCE_EXHAUSTED") || message.includes("429")) {
      throw new GeminiHttpError(
        429,
        "API quota exceeded or rate-limited. Please wait a moment and retry."
      );
    }
    if (message.includes("NOT_FOUND") || message.includes("404")) {
      throw new GeminiHttpError(
        404,
        "Requested Gemini model was not found or is unavailable."
      );
    }

    throw new GeminiHttpError(500, message);
  }
}
