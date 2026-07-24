export type ConfidenceLevel = 'HIGH' | 'MEDIUM' | 'LOW' | 'NEEDS_REVIEW';

export type TransactionStatus = 'AUTO_MATCHED' | 'NEEDS_REVIEW' | 'VERIFIED' | 'MANUAL_EDITED';

export type TargetCurrency = 'KRW' | 'USD';

export interface Transaction {
  id: string;
  fileId: string;
  subsidiary: string; // e.g. "US Inc.", "EU GmbH", "Japan KK", "Vietnam Co."
  rawDate: string;
  date: string; // YYYY-MM-DD
  description: string;
  debit: number; // Outflow / Withdrawal (positive number or 0)
  credit: number; // Inflow / Deposit (positive number or 0)
  amount: number; // Net signed amount (+ for deposit, - for withdrawal)
  rawCurrency: string; // "USD", "EUR", "JPY", "VND", etc.
  fxRateToKRW: number;
  fxRateToUSD: number;
  convertedAmountKRW: number;
  convertedAmountUSD: number;
  balance: number;
  category: string; // e.g., "인건비/Payroll", "외주비/원자재비", "금융수익/비용", etc.
  subCategory?: string;
  sapAccountCode: string; // e.g. "5100100"
  confidence: ConfidenceLevel;
  confidenceScore: number; // 0 to 100
  status: TransactionStatus;
  matchedRuleId?: string;
  matchedPattern?: string;
  reasoning?: string;
  notes?: string;
  referenceNo?: string;
}

export interface HeaderMapping {
  date?: string;
  description?: string;
  amount?: string;
  deposit?: string;
  withdrawal?: string;
  balance?: string;
  currency?: string;
  reference?: string;
  [key: string]: string | undefined;
}

export interface SubsidiaryFile {
  id: string;
  fileName: string;
  subsidiaryName: string;
  defaultCurrency: string;
  uploadTime: string;
  rowCount: number;
  rawHeaders: string[];
  mapping: HeaderMapping;
  isAiMapped?: boolean;
  rawRows: Record<string, any>[];
  totalInflow: number;
  totalOutflow: number;
  endingBalance: number;
}

export interface ClassificationRule {
  id: string;
  category: string;
  subCategory: string;
  type: 'KEYWORD' | 'REGEX' | 'EXACT';
  pattern: string; // pipe-separated keywords like "PAYROLL|SALARY|급여"
  sapAccountCode: string;
  priority: number; // 1 = highest
  isDefault?: boolean;
}

export interface FxRatesState {
  baseCurrency: string;
  lastUpdated: string;
  ratesToKRW: Record<string, number>;
  ratesToUSD: Record<string, number>;
}

export interface ExecutiveSummary {
  totalBalanceKRW: number;
  totalBalanceUSD: number;
  totalInflowKRW: number;
  totalOutflowKRW: number;
  needsReviewCount: number;
  verifiedCount: number;
  totalCount: number;
  subsidiariesCount: number;
}
