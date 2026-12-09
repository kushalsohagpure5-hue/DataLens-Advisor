import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import type { DatasetProfile, GeminiAnalysisReport } from "./src/types/analytics.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const analysisResponseSchema = {
  type: Type.OBJECT,
  properties: {
    datasetDomain: {
      type: Type.STRING,
      description: "Short domain classification inferred from the dataset columns and rows (e.g., Retail Customer Churn, Residential Real Estate Pricing).",
    },
    executiveSummary: {
      type: Type.STRING,
      description: "2-4 sentence executive synthesis of the dataset's analytical potential, structural readiness, and primary modeling direction.",
    },
    objectives: {
      type: Type.ARRAY,
      description: "2 to 4 concrete analytical objectives tailored specifically to the dataset columns.",
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          objectiveType: {
            type: Type.STRING,
            description: "e.g., Binary Classification, Multi-class Classification, Regression, Forecasting, Clustering / Segmentation, Anomaly Detection, Survival Analysis",
          },
          description: { type: Type.STRING },
          targetVariable: {
            type: Type.STRING,
            description: "Exact column name from the dataset, or 'Unsupervised (No fixed target)' if segmentation/clustering.",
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
                  description: "Must be one of: Primary Predictor, Contextual / Interaction, Derived Feature Candidate, Exclude / Leak Risk",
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
            description: "Detailed justification referencing dataset size, feature types, missingness, class balance/skew, and interpretability needs.",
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
                  description: "Short qualitative label such as Best Overall, Strong Baseline, High Accuracy Alternative, Interpretable Benchmark.",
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
      description: "4 to 6 relevant statistical and exploratory analytical techniques grounded in the dataset's actual columns and types.",
      items: {
        type: Type.OBJECT,
        properties: {
          techniqueName: { type: Type.STRING },
          category: {
            type: Type.STRING,
            description: "e.g., Hypothesis Testing, Correlation & Association, Dimensionality Reduction, Time-Series Analysis, Variance Analysis",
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
      description: "3 to 5 concrete business applications and expected outcomes tailored to this dataset.",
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
      description: "3 to 5 concrete analytical limitations, data biases, leakage risks, or deployment caveats grounded in the profile.",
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

async function createServer() {
  const app = express();
  app.use(express.json({ limit: "4mb" }));

  app.post("/api/analyze", async (req, res) => {
    try {
      const profile = req.body?.profile as DatasetProfile | undefined;

      if (!profile || !Array.isArray(profile.columns) || profile.columns.length === 0) {
        res.status(400).json({
          error: "A valid dataset profile with at least one column is required.",
        });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error: "GEMINI_API_KEY is not configured on the server. Please configure it in Settings > Secrets.",
        });
        return;
      }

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
        res.status(502).json({
          error: "The AI service returned an empty response. Please try again.",
        });
        return;
      }

      const report = JSON.parse(rawText) as GeminiAnalysisReport;
      res.json({ report });
    } catch (err: unknown) {
      console.error("Error in /api/analyze:", err);
      const message = err instanceof Error ? err.message : "Failed to analyze dataset with Gemini API.";

      let statusCode = 500;
      let userMessage = message;

      if (message.includes("PERMISSION_DENIED") || message.includes("API_KEY_INVALID") || message.includes("403")) {
        statusCode = 403;
        userMessage = "API key authorization failed. Please verify your GEMINI_API_KEY in Settings > Secrets.";
      } else if (message.includes("RESOURCE_EXHAUSTED") || message.includes("429")) {
        statusCode = 429;
        userMessage = "API quota exceeded or rate-limited. Please wait a moment and retry.";
      } else if (message.includes("NOT_FOUND") || message.includes("404")) {
        statusCode = 404;
        userMessage = "Requested Gemini model was not found or is unavailable.";
      }

      res.status(statusCode).json({ error: userMessage });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
