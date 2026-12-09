export type InferredType = 'Numeric' | 'Categorical' | 'Datetime' | 'Boolean' | 'Text';

export interface TopCategoryValue {
  value: string;
  count: number;
  percent: number;
}

export interface ColumnProfile {
  name: string;
  inferredType: InferredType;
  nonNullCount: number;
  missingCount: number;
  missingPercent: number;
  uniqueCount: number;
  cardinalityRatio: number;
  isConstant: boolean;
  isHighCardinality: boolean;
  mixedTypeDetected: boolean;
  mixedTypeSummary?: string;
  // Numeric statistics
  min?: number;
  max?: number;
  mean?: number;
  median?: number;
  stdDev?: number;
  // Datetime statistics
  minDate?: string;
  maxDate?: string;
  // Categorical / Boolean / Text statistics
  topValue?: string;
  topValueCount?: number;
  topValues?: TopCategoryValue[];
  avgTextLength?: number;
  sampleValues: string[];
}

export type IssueSeverity = 'high' | 'medium' | 'low';

export type IssueCategory =
  | 'Missing Values'
  | 'Constant Column'
  | 'High Cardinality'
  | 'Mixed Types'
  | 'Duplicate Rows'
  | 'Potential Outliers & Skew'
  | 'Identifier Column';

export interface DataQualityIssue {
  id: string;
  severity: IssueSeverity;
  category: IssueCategory;
  column?: string;
  summary: string;
  impact: string;
  preprocessingStep: string;
  codeHint?: string;
}

export interface DatasetProfile {
  fileName: string;
  fileFormat: 'CSV' | 'XLSX' | 'XLS';
  fileSizeBytes: number;
  sheetName?: string;
  availableSheets?: string[];
  totalRows: number;
  totalColumns: number;
  duplicateRowCount: number;
  duplicatePercent: number;
  estimatedMemoryBytes: number;
  columns: ColumnProfile[];
  issues: DataQualityIssue[];
  sampleRows: Record<string, string | number | boolean | null>[];
  rawHeaders: string[];
}

export interface FeatureRoleItem {
  feature: string;
  role: 'Primary Predictor' | 'Contextual / Interaction' | 'Derived Feature Candidate' | 'Exclude / Leak Risk';
  rationale: string;
}

export interface AnalyticalObjective {
  id: string;
  title: string;
  objectiveType: string;
  description: string;
  targetVariable: string;
  targetRationale: string;
  keyInputFeatures: FeatureRoleItem[];
  evaluationMetrics: string[];
}

export interface RankedAlgorithm {
  rank: number;
  algorithmName: string;
  family: string;
  fitAssessment: string;
  strengths: string[];
  tradeOffs: string[];
  hyperparameterFocus: string;
}

export interface ObjectiveAlgorithmPlan {
  objectiveTitle: string;
  bestSuitedAlgorithm: string;
  bestSuitedJustification: string;
  rankedAlgorithms: RankedAlgorithm[];
}

export interface StatisticalTechnique {
  techniqueName: string;
  category: string;
  applicableColumns: string[];
  purpose: string;
  hypothesisOrMethod: string;
  interpretationGuide: string;
}

export interface BusinessApplication {
  useCase: string;
  stakeholder: string;
  expectedOutcome: string;
  kpiImpact: string;
}

export interface LimitationAndRisk {
  riskTitle: string;
  severity: 'High' | 'Medium' | 'Low';
  description: string;
  mitigationStrategy: string;
}

export interface GeminiAnalysisReport {
  datasetDomain: string;
  executiveSummary: string;
  objectives: AnalyticalObjective[];
  algorithmRankings: ObjectiveAlgorithmPlan[];
  statisticalTechniques: StatisticalTechnique[];
  businessApplications: BusinessApplication[];
  limitationsAndRisks: LimitationAndRisk[];
}
