import Papa from "papaparse";
import * as XLSX from "xlsx";
import type {
  ColumnProfile,
  DataQualityIssue,
  DatasetProfile,
  InferredType,
  TopCategoryValue,
} from "../types/analytics";

const MISSING_TOKENS = new Set(["", "na", "n/a", "null", "none", "nan", "nil", "#n/a", "undefined"]);

function isMissingValue(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  if (typeof val === "number") return Number.isNaN(val);
  if (typeof val === "string") {
    return MISSING_TOKENS.has(val.trim().toLowerCase());
  }
  return false;
}

function parseNumericCandidate(val: unknown): number | null {
  if (typeof val === "number") {
    return Number.isFinite(val) ? val : null;
  }
  if (typeof val === "boolean") return null;
  if (val instanceof Date) return null;
  if (typeof val !== "string") return null;

  const trimmed = val.trim();
  if (!trimmed) return null;

  // Reject things that look like dates or phone numbers with multiple hyphens/slashes
  if (/^\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(trimmed)) return null;
  if (/^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}$/.test(trimmed)) return null;

  // Strip optional currency symbol or trailing % and thousands commas
  const normalized = trimmed.replace(/^[$€£¥]\s*/, "").replace(/%$/, "").replace(/,/g, "");
  if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(normalized)) {
    return null;
  }
  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

function isBooleanCandidate(val: unknown): boolean {
  if (typeof val === "boolean") return true;
  if (typeof val !== "string") return false;
  const lower = val.trim().toLowerCase();
  return lower === "true" || lower === "false" || lower === "yes" || lower === "no";
}

function parseDateCandidate(val: unknown): Date | null {
  if (val instanceof Date) {
    return Number.isNaN(val.getTime()) ? null : val;
  }
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  if (trimmed.length < 6 || trimmed.length > 40) return null;

  // Must match an explicit date/timestamp structure so plain numbers aren't parsed as dates
  const hasDatePattern =
    /^\d{4}[-/]\d{1,2}[-/]\d{1,2}([T\s]\d{1,2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:?\d{2})?)?$/.test(trimmed) ||
    /^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}(\s+\d{1,2}:\d{2}(:\d{2})?(\s?[APMapm]{2})?)?$/.test(trimmed) ||
    /^[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4}/.test(trimmed) ||
    /^\d{1,2}-[A-Za-z]{3}-\d{2,4}/.test(trimmed);

  if (!hasDatePattern) return null;
  const ms = Date.parse(trimmed);
  if (Number.isNaN(ms)) return null;
  const d = new Date(ms);
  const year = d.getUTCFullYear();
  if (year < 1900 || year > 2150) return null;
  return d;
}

function stringifyCell(val: unknown): string {
  if (val instanceof Date) {
    return val.toISOString().split("T")[0];
  }
  return String(val).trim();
}

function formatCellForSample(val: unknown): string | number | boolean | null {
  if (isMissingValue(val)) return null;
  if (val instanceof Date) return val.toISOString();
  if (typeof val === "number" || typeof val === "boolean") return val;
  return String(val).trim();
}

function deduplicateHeaders(rawHeaders: string[]): string[] {
  const seen = new Map<string, number>();
  return rawHeaders.map((header, idx) => {
    const clean = header.trim() || `Column_${idx + 1}`;
    const count = seen.get(clean) ?? 0;
    seen.set(clean, count + 1);
    return count === 0 ? clean : `${clean}_${count + 1}`;
  });
}

export interface ParsedTabularResult {
  fileName: string;
  fileFormat: "CSV" | "XLSX" | "XLS";
  fileSizeBytes: number;
  sheetName?: string;
  availableSheets?: string[];
  headers: string[];
  rows: Record<string, unknown>[];
  workbook?: XLSX.WorkBook;
}

export async function parseDatasetFile(
  file: File,
  selectedSheetName?: string
): Promise<ParsedTabularResult> {
  const lowerName = file.name.toLowerCase();
  const isCsv = lowerName.endsWith(".csv");
  const isXlsx = lowerName.endsWith(".xlsx");
  const isXls = lowerName.endsWith(".xls");

  if (!isCsv && !isXlsx && !isXls) {
    throw new Error(
      `Unsupported file format for "${file.name}". Please upload a .csv, .xlsx, or .xls file.`
    );
  }

  if (file.size === 0) {
    throw new Error(`The file "${file.name}" is empty (0 bytes).`);
  }

  if (isCsv) {
    const text = await file.text();
    const cleanedText = text.replace(/^\uFEFF/, "").trim();
    if (!cleanedText) {
      throw new Error(`The CSV file "${file.name}" contains no readable rows.`);
    }

    // Check for binary content masquerading as CSV
    const sampleChunk = cleanedText.slice(0, 512);
    if (/\u0000/.test(sampleChunk)) {
      throw new Error(
        `The file "${file.name}" appears to contain binary data rather than valid UTF-8 CSV text.`
      );
    }

    const parsed = Papa.parse<string[]>(cleanedText, {
      header: false,
      skipEmptyLines: "greedy",
    });

    const fatalErrors = parsed.errors.filter(
      (e) => e.type === "Quotes" || e.type === "Delimiter"
    );
    if (fatalErrors.length > 0 && parsed.data.length < 2) {
      throw new Error(
        `Malformed CSV structure in "${file.name}": ${fatalErrors[0].message} (row ${
          (fatalErrors[0].row ?? 0) + 1
        }).`
      );
    }

    const matrix = parsed.data;
    if (!matrix || matrix.length < 2) {
      throw new Error(
        `The CSV file "${file.name}" must contain a header row and at least one data row.`
      );
    }

    const rawHeaderRow = matrix[0].map((cell) => String(cell ?? ""));
    const headers = deduplicateHeaders(rawHeaderRow);
    if (headers.length === 0) {
      throw new Error(`No column headers could be detected in "${file.name}".`);
    }

    const rows: Record<string, unknown>[] = [];
    for (let r = 1; r < matrix.length; r++) {
      const rowArr = matrix[r];
      if (!rowArr || rowArr.every((c) => isMissingValue(c))) continue;
      const obj: Record<string, unknown> = {};
      for (let c = 0; c < headers.length; c++) {
        obj[headers[c]] = rowArr[c] ?? null;
      }
      rows.push(obj);
    }

    if (rows.length === 0) {
      throw new Error(
        `The CSV file "${file.name}" has headers but zero non-empty data rows.`
      );
    }

    return {
      fileName: file.name,
      fileFormat: "CSV",
      fileSizeBytes: file.size,
      headers,
      rows,
    };
  }

  // Excel (.xlsx or .xls)
  const buffer = await file.arrayBuffer();
  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(buffer, { type: "array", cellDates: true });
  } catch (err) {
    throw new Error(
      `Could not read Excel workbook "${file.name}". The file may be corrupted or encrypted. (${
        err instanceof Error ? err.message : "Invalid workbook"
      })`
    );
  }

  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error(`The Excel workbook "${file.name}" contains no worksheets.`);
  }

  return extractWorkbookSheet(workbook, file.name, isXlsx ? "XLSX" : "XLS", file.size, selectedSheetName);
}

export function extractWorkbookSheet(
  workbook: XLSX.WorkBook,
  fileName: string,
  fileFormat: "XLSX" | "XLS",
  fileSizeBytes: number,
  selectedSheetName?: string
): ParsedTabularResult {
  const sheetName =
    selectedSheetName && workbook.SheetNames.includes(selectedSheetName)
      ? selectedSheetName
      : workbook.SheetNames.find((name) => {
          const ws = workbook.Sheets[name];
          return ws && ws["!ref"];
        }) ?? workbook.SheetNames[0];

  const worksheet = workbook.Sheets[sheetName];
  if (!worksheet) {
    throw new Error(`Worksheet "${sheetName}" could not be loaded from "${fileName}".`);
  }

  const matrix = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
    header: 1,
    defval: null,
    blankrows: false,
  });

  if (!matrix || matrix.length < 2) {
    throw new Error(
      `Worksheet "${sheetName}" in "${fileName}" must contain a header row and at least one data row.`
    );
  }

  const rawHeaderRow = (matrix[0] ?? []).map((cell) => String(cell ?? ""));
  const headers = deduplicateHeaders(rawHeaderRow);
  if (headers.length === 0) {
    throw new Error(`No column headers detected in worksheet "${sheetName}".`);
  }

  const rows: Record<string, unknown>[] = [];
  for (let r = 1; r < matrix.length; r++) {
    const rowArr = matrix[r];
    if (!rowArr || rowArr.every((c) => isMissingValue(c))) continue;
    const obj: Record<string, unknown> = {};
    for (let c = 0; c < headers.length; c++) {
      obj[headers[c]] = rowArr[c] ?? null;
    }
    rows.push(obj);
  }

  if (rows.length === 0) {
    throw new Error(
      `Worksheet "${sheetName}" in "${fileName}" has headers but zero non-empty data rows.`
    );
  }

  return {
    fileName,
    fileFormat,
    fileSizeBytes,
    sheetName,
    availableSheets: workbook.SheetNames,
    headers,
    rows,
    workbook,
  };
}

export function profileDataset(parsed: ParsedTabularResult): DatasetProfile {
  const { headers, rows } = parsed;
  const totalRows = rows.length;
  const totalColumns = headers.length;

  // Compute duplicate row count and memory estimate
  const rowSignatures = new Set<string>();
  let duplicateRowCount = 0;
  let estimatedMemoryBytes = 0;

  for (let r = 0; r < totalRows; r++) {
    const row = rows[r];
    const parts: string[] = new Array(totalColumns);
    estimatedMemoryBytes += 32; // base row object overhead
    for (let c = 0; c < totalColumns; c++) {
      const h = headers[c];
      const val = row[h];
      if (isMissingValue(val)) {
        parts[c] = "\u0000";
        estimatedMemoryBytes += 8;
      } else if (typeof val === "number" || typeof val === "boolean") {
        parts[c] = String(val);
        estimatedMemoryBytes += 8;
      } else if (val instanceof Date) {
        parts[c] = val.toISOString();
        estimatedMemoryBytes += 48;
      } else {
        const s = String(val).trim();
        parts[c] = s;
        estimatedMemoryBytes += 32 + s.length * 2;
      }
    }
    const sig = parts.join("\u0001");
    if (rowSignatures.has(sig)) {
      duplicateRowCount++;
    } else {
      rowSignatures.add(sig);
    }
  }

  const duplicatePercent = totalRows > 0 ? (duplicateRowCount / totalRows) * 100 : 0;

  const columns: ColumnProfile[] = [];
  const issues: DataQualityIssue[] = [];

  if (duplicateRowCount > 0) {
    issues.push({
      id: "issue-duplicate-rows",
      severity: duplicatePercent > 5 ? "high" : "medium",
      category: "Duplicate Rows",
      summary: `Detected ${duplicateRowCount.toLocaleString()} exact duplicate rows (${duplicatePercent.toFixed(1)}% of dataset).`,
      impact:
        "Duplicate records inflate sample weights, bias summary statistics, and cause train/validation data leakage if identical rows split across folds.",
      preprocessingStep:
        "Deduplicate records prior to splitting while verifying whether duplicates represent legitimate repeated events or ingestion retries.",
      codeHint: "df = df.drop_duplicates().reset_index(drop=True)",
    });
  }

  for (const colName of headers) {
    let missingCount = 0;
    const nonNullValues: unknown[] = [];
    const uniqueStrings = new Set<string>();
    const freqMap = new Map<string, number>();

    let numericCount = 0;
    let boolCount = 0;
    let dateCount = 0;
    let textOtherCount = 0;
    const numericValues: number[] = [];
    const dateValues: Date[] = [];
    const nonNumericSamples: string[] = [];
    let totalStringLength = 0;
    let totalWordCount = 0;

    for (let r = 0; r < totalRows; r++) {
      const raw = rows[r][colName];
      if (isMissingValue(raw)) {
        missingCount++;
        continue;
      }
      nonNullValues.push(raw);
      const strVal = stringifyCell(raw);
      uniqueStrings.add(strVal);
      freqMap.set(strVal, (freqMap.get(strVal) ?? 0) + 1);
      totalStringLength += strVal.length;
      totalWordCount += strVal.split(/\s+/).filter(Boolean).length;

      if (isBooleanCandidate(raw)) {
        boolCount++;
      } else {
        const num = parseNumericCandidate(raw);
        if (num !== null) {
          numericCount++;
          numericValues.push(num);
        } else {
          const dt = parseDateCandidate(raw);
          if (dt !== null) {
            dateCount++;
            dateValues.push(dt);
          } else {
            textOtherCount++;
            if (nonNumericSamples.length < 4 && !nonNumericSamples.includes(strVal)) {
              nonNumericSamples.push(strVal);
            }
          }
        }
      }
    }

    const nonNullCount = nonNullValues.length;
    const missingPercent = totalRows > 0 ? (missingCount / totalRows) * 100 : 0;
    const uniqueCount = uniqueStrings.size;
    const cardinalityRatio = nonNullCount > 0 ? uniqueCount / nonNullCount : 0;
    const isConstant = nonNullCount > 0 && uniqueCount <= 1;
    const avgTextLength = nonNullCount > 0 ? totalStringLength / nonNullCount : 0;
    const avgWords = nonNullCount > 0 ? totalWordCount / nonNullCount : 0;

    // Infer column type
    let inferredType: InferredType = "Categorical";
    let mixedTypeDetected = false;
    let mixedTypeSummary: string | undefined;

    if (nonNullCount === 0) {
      inferredType = "Text";
    } else {
      const numRatio = numericCount / nonNullCount;
      const boolRatio = boolCount / nonNullCount;
      const dateRatio = dateCount / nonNullCount;

      if (boolRatio >= 0.9) {
        inferredType = "Boolean";
        if (boolRatio < 1) {
          mixedTypeDetected = true;
          mixedTypeSummary = `${(boolRatio * 100).toFixed(0)}% boolean tokens mixed with ${nonNullCount - boolCount} non-boolean entries.`;
        }
      } else if (numRatio >= 0.8) {
        inferredType = "Numeric";
        if (numRatio < 1) {
          mixedTypeDetected = true;
          mixedTypeSummary = `${(numRatio * 100).toFixed(0)}% numeric values mixed with ${nonNullCount - numericCount} non-numeric strings (e.g., ${nonNumericSamples
            .slice(0, 2)
            .map((s) => `"${s}"`)
            .join(", ")}).`;
        }
      } else if (dateRatio >= 0.8) {
        inferredType = "Datetime";
        if (dateRatio < 1) {
          mixedTypeDetected = true;
          mixedTypeSummary = `${(dateRatio * 100).toFixed(0)}% valid dates mixed with ${nonNullCount - dateCount} unparseable values.`;
        }
      } else {
        // Mixed numeric + string with substantial share of both
        if (numericCount > 0 && textOtherCount > 0 && numRatio >= 0.25) {
          mixedTypeDetected = true;
          mixedTypeSummary = `Contains mixed data types: ${(numRatio * 100).toFixed(0)}% numeric and ${((1 - numRatio) * 100).toFixed(0)}% text/categorical tokens.`;
        }

        const looksLikeFreeText =
          avgTextLength > 45 || (avgWords >= 3 && cardinalityRatio > 0.45 && uniqueCount > 25);

        if (looksLikeFreeText) {
          inferredType = "Text";
        } else {
          inferredType = "Categorical";
        }
      }
    }

    const isHighCardinality =
      (inferredType === "Categorical" || inferredType === "Text") &&
      uniqueCount > 30 &&
      cardinalityRatio > 0.45;

    // Top values
    const sortedFreq = Array.from(freqMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map<TopCategoryValue>(([value, count]) => ({
        value,
        count,
        percent: nonNullCount > 0 ? (count / nonNullCount) * 100 : 0,
      }));

    const colProfile: ColumnProfile = {
      name: colName,
      inferredType,
      nonNullCount,
      missingCount,
      missingPercent,
      uniqueCount,
      cardinalityRatio,
      isConstant,
      isHighCardinality,
      mixedTypeDetected,
      mixedTypeSummary,
      topValue: sortedFreq[0]?.value,
      topValueCount: sortedFreq[0]?.count,
      topValues: sortedFreq,
      avgTextLength: Number(avgTextLength.toFixed(1)),
      sampleValues: Array.from(uniqueStrings).slice(0, 5),
    };

    if (inferredType === "Numeric" && numericValues.length > 0) {
      const sorted = [...numericValues].sort((a, b) => a - b);
      const n = sorted.length;
      const sum = sorted.reduce((acc, v) => acc + v, 0);
      const mean = sum / n;
      const median = n % 2 === 0 ? (sorted[n / 2 - 1] + sorted[n / 2]) / 2 : sorted[Math.floor(n / 2)];
      const variance = sorted.reduce((acc, v) => acc + (v - mean) ** 2, 0) / n;
      const stdDev = Math.sqrt(variance);

      colProfile.min = sorted[0];
      colProfile.max = sorted[n - 1];
      colProfile.mean = mean;
      colProfile.median = median;
      colProfile.stdDev = stdDev;

      // Outlier / heavy skew check
      if (n >= 10 && stdDev > 0) {
        const q1 = sorted[Math.floor(n * 0.25)];
        const q3 = sorted[Math.floor(n * 0.75)];
        const iqr = q3 - q1;
        const maxZ = Math.max(Math.abs(sorted[n - 1] - mean), Math.abs(sorted[0] - mean)) / stdDev;
        if (iqr > 0 && (sorted[n - 1] > q3 + 3 * iqr || sorted[0] < q1 - 3 * iqr || maxZ > 5)) {
          issues.push({
            id: `issue-outliers-${colName}`,
            severity: "low",
            category: "Potential Outliers & Skew",
            column: colName,
            summary: `Extreme values detected in "${colName}" (range ${sorted[0].toLocaleString()} to ${sorted[n - 1].toLocaleString()}, median ${median.toLocaleString(undefined, { maximumFractionDigits: 2 })}).`,
            impact:
              "Extreme tails distort linear models, distance-based clustering (K-Means), and mean-based scalers.",
            preprocessingStep:
              "Inspect tail values for sensor/entry errors; apply RobustScaler, log1p transformation, or percentile clipping (Winsorization) if skew is genuine.",
            codeHint: `df["${colName}_log"] = np.log1p(df["${colName}"].clip(lower=0))`,
          });
        }
      }
    }

    if (inferredType === "Datetime" && dateValues.length > 0) {
      const sortedDates = [...dateValues].sort((a, b) => a.getTime() - b.getTime());
      colProfile.minDate = sortedDates[0].toISOString().split("T")[0];
      colProfile.maxDate = sortedDates[sortedDates.length - 1].toISOString().split("T")[0];
    }

    columns.push(colProfile);

    // Quality Issue Checks per column
    if (missingCount > 0) {
      const sev = missingPercent >= 30 ? "high" : missingPercent >= 5 ? "medium" : "low";
      const rec =
        missingPercent >= 50
          ? `Consider dropping "${colName}" unless missingness itself carries domain signal (in which case retain a binary missingness flag).`
          : inferredType === "Numeric"
          ? `Impute "${colName}" using median or model-based iterative imputation inside cross-validation folds, and add a missingness indicator column.`
          : `Impute "${colName}" with a dedicated "Unknown" category or mode inside the training pipeline to prevent leakage.`;

      issues.push({
        id: `issue-missing-${colName}`,
        severity: sev,
        category: "Missing Values",
        column: colName,
        summary: `"${colName}" is missing ${missingCount.toLocaleString()} values (${missingPercent.toFixed(1)}%).`,
        impact:
          "Many statistical routines and scikit-learn estimators fail on NaNs, and naive row deletion can severely shrink sample size or introduce selection bias.",
        preprocessingStep: rec,
        codeHint:
          inferredType === "Numeric"
            ? `SimpleImputer(strategy="median", add_indicator=True)`
            : `SimpleImputer(strategy="constant", fill_value="Unknown")`,
      });
    }

    if (isConstant || nonNullCount === 0) {
      issues.push({
        id: `issue-constant-${colName}`,
        severity: "medium",
        category: "Constant Column",
        column: colName,
        summary:
          nonNullCount === 0
            ? `"${colName}" is completely empty (100% missing).`
            : `"${colName}" has zero variance (single unique value: "${colProfile.topValue}").`,
        impact:
          "Zero-variance features carry zero predictive information and cause singular matrices in linear/covariance calculations.",
        preprocessingStep: `Drop "${colName}" from the modeling feature matrix before training.`,
        codeHint: `df = df.drop(columns=["${colName}"])`,
      });
    }

    if (mixedTypeDetected && mixedTypeSummary) {
      issues.push({
        id: `issue-mixed-${colName}`,
        severity: "high",
        category: "Mixed Types",
        column: colName,
        summary: `"${colName}" has inconsistent data formatting: ${mixedTypeSummary}`,
        impact:
          "Mixed types force parsers to treat numeric or date columns as opaque strings, breaking aggregations and model pipelines.",
        preprocessingStep: `Standardize formatting in "${colName}" (strip symbols/whitespace, map sentinel strings to NaN, and coerce explicitly to ${inferredType}).`,
        codeHint:
          inferredType === "Numeric"
            ? `df["${colName}"] = pd.to_numeric(df["${colName}"].astype(str).str.replace(r"[^0-9.-]", "", regex=True), errors="coerce")`
            : `df["${colName}"] = df["${colName}"].astype(str).str.strip()`,
      });
    }

    const looksLikeIdName = /(^id$|_id$|uuid|guid|code$|key$|account_no|invoice_no)/i.test(colName);
    if (nonNullCount >= 15 && cardinalityRatio >= 0.95 && (looksLikeIdName || inferredType === "Categorical")) {
      issues.push({
        id: `issue-id-${colName}`,
        severity: "medium",
        category: "Identifier Column",
        column: colName,
        summary: `"${colName}" has ${(cardinalityRatio * 100).toFixed(1)}% unique values (${uniqueCount.toLocaleString()} distinct) and behaves like a record identifier.`,
        impact:
          "Including unique identifiers as features causes severe overfitting and memorization in tree and neural models.",
        preprocessingStep: `Exclude "${colName}" from model predictors (retain only as a join/tracking key, or check if ordering leaks target sequence).`,
        codeHint: `feature_cols = [c for c in df.columns if c != "${colName}"]`,
      });
    } else if (isHighCardinality) {
      issues.push({
        id: `issue-cardinality-${colName}`,
        severity: "medium",
        category: "High Cardinality",
        column: colName,
        summary: `"${colName}" contains ${uniqueCount.toLocaleString()} unique values across ${nonNullCount.toLocaleString()} rows (${(cardinalityRatio * 100).toFixed(1)}% unique).`,
        impact:
          "Standard one-hot encoding will explode dimensionality into sparse matrices, slowing training and degrading generalization.",
        preprocessingStep:
          inferredType === "Text"
            ? `Extract structured text features (TF-IDF, sentence embeddings, or length/keyword flags) from "${colName}".`
            : `Use out-of-fold Target Encoding, Frequency Encoding, or CatBoost native categorical handling instead of one-hot encoding.`,
        codeHint: `TargetEncoder(smooth="auto").fit_transform(X[["${colName}"]], y)`,
      });
    }
  }

  // Sort issues by severity: high -> medium -> low
  const severityWeight: Record<string, number> = { high: 0, medium: 1, low: 2 };
  issues.sort((a, b) => severityWeight[a.severity] - severityWeight[b.severity]);

  const sampleRows = rows.slice(0, 10).map((row) => {
    const cleanRow: Record<string, string | number | boolean | null> = {};
    for (const h of headers) {
      cleanRow[h] = formatCellForSample(row[h]);
    }
    return cleanRow;
  });

  return {
    fileName: parsed.fileName,
    fileFormat: parsed.fileFormat,
    fileSizeBytes: parsed.fileSizeBytes,
    sheetName: parsed.sheetName,
    availableSheets: parsed.availableSheets,
    totalRows,
    totalColumns,
    duplicateRowCount,
    duplicatePercent,
    estimatedMemoryBytes,
    columns,
    issues,
    sampleRows,
    rawHeaders: headers,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}
