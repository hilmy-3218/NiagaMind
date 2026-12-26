export interface DailyDemandPoint {
  date: string; // YYYY-MM-DD
  quantity: number;
}

export interface MovingAveragePoint {
  date: string;
  actual: number;
  forecast: number | null;
  absoluteError: number | null;
}

export interface AlgorithmExplanationBlock {
  algorithmName: string;
  algorithmVersion: string;
  calculationResult: string;
  inputDataUsed: string;
  simpleExplanation: string;
  rationale: string;
  recommendedAction: string;
}

export interface MovingAverageResult {
  algorithmName: string;
  algorithmVersion: string;
  period: 7;
  methodNote: string;
  series: MovingAveragePoint[];
  nextPeriodForecast: number;
  averageDailyDemand: number;
  mae: number | null;
  evaluatedPoints: number;
  hasSufficientData: boolean;
  explanation: AlgorithmExplanationBlock;
}

export interface EOQResult {
  algorithmName: string;
  algorithmVersion: string;
  isValid: boolean;
  reason?: string;
  usesDefaultCostEstimate: boolean;
  costEstimationNotice: string;
  annualDemand: number;
  orderingCost: number;
  holdingCostPerUnit: number;
  eoqExact: number;
  eoqUnits: number;
  expectedOrdersPerYear: number;
  orderCycleDays: number;
  annualOrderingCost: number;
  annualHoldingCost: number;
  totalInventoryCost: number;
  explanation: AlgorithmExplanationBlock;
}

export type ROPUrgency = "CRITICAL" | "WARNING" | "SAFE";

export interface ROPResult {
  algorithmName: string;
  algorithmVersion: string;
  dailyDemand: number;
  leadTimeDays: number;
  leadTimeSource: "SUPPLIER" | "SYSTEM_DEFAULT";
  supplierName: string | null;
  safetyStock: number;
  safetyStockPolicy: string;
  currentStock: number;
  ropExact: number;
  ropUnits: number;
  needsRestock: boolean;
  deficitUnits: number;
  daysUntilStockout: number | null;
  urgency: ROPUrgency;
  explanation: AlgorithmExplanationBlock;
}

export type ABCClass = "A" | "B" | "C";

export interface ABCInputItem {
  productId: string;
  productName: string;
  sku: string;
  categoryName: string;
  totalUnitsSold: number;
  totalValue: number;
}

export interface ABCClassifiedItem extends ABCInputItem {
  contributionPercentage: number;
  cumulativePercentage: number;
  classification: ABCClass;
  managementPriority: string;
  simpleExplanation: string;
  recommendedAction: string;
}

export interface ABCAnalysisResult {
  algorithmName: string;
  algorithmVersion: string;
  totalValue: number;
  thresholdA: 80;
  thresholdB: 95;
  thresholdC: 100;
  items: ABCClassifiedItem[];
  summary: {
    A: { count: number; valueShare: number };
    B: { count: number; valueShare: number };
    C: { count: number; valueShare: number };
  };
  explanation: AlgorithmExplanationBlock;
}

export type RecommendationSeverity = "HIGH" | "MEDIUM" | "LOW";

export interface BusinessRecommendation {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  severity: RecommendationSeverity;
  ruleCode: "RESTOCK_ROP" | "DEMAND_SURGE" | "DEMAND_DECLINE" | "ABC_CLASS_A" | "SLOW_MOVING";
  algorithmName: string;
  algorithmVersion: string;
  conditionDetected: string;
  calculationResult: string;
  inputDataUsed: string;
  simpleExplanation: string;
  rationale: string;
  recommendedAction: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
