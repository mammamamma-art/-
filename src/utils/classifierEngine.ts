import {
  ClassificationRule,
  FxRatesState,
  SubsidiaryFile,
  Transaction,
} from "../types";
import { SAP_ACCOUNT_MAP } from "../data/presetRules";

/**
 * Standardize raw rows from a subsidiary file into structured Transactions
 */
export function standardizeTransactions(
  file: SubsidiaryFile,
  rules: ClassificationRule[],
  fxRates: FxRatesState
): Transaction[] {
  const mapping = file.mapping;
  const currency = file.defaultCurrency || "USD";
  const rateToKRW = fxRates.ratesToKRW[currency] || 1380.0;
  const rateToUSD = fxRates.ratesToUSD[currency] || 1.0;

  return file.rawRows.map((row, idx) => {
    const rawDate = String(row[mapping.date || ""] || new Date().toISOString().substring(0, 10));
    const description = String(
      row[mapping.description || ""] || row["Description"] || row["Details"] || "No Description"
    ).trim();

    let deposit = 0;
    let withdrawal = 0;

    if (mapping.deposit && row[mapping.deposit] !== undefined) {
      deposit = Math.abs(parseFloat(String(row[mapping.deposit]).replace(/,/g, "")) || 0);
    }
    if (mapping.withdrawal && row[mapping.withdrawal] !== undefined) {
      withdrawal = Math.abs(parseFloat(String(row[mapping.withdrawal]).replace(/,/g, "")) || 0);
    }
    if (mapping.amount && row[mapping.amount] !== undefined && deposit === 0 && withdrawal === 0) {
      const amt = parseFloat(String(row[mapping.amount]).replace(/,/g, "")) || 0;
      if (amt >= 0) deposit = amt;
      else withdrawal = Math.abs(amt);
    }

    const netAmount = deposit - withdrawal;
    const balance = parseFloat(String(row[mapping.balance || ""] || 0).replace(/,/g, "")) || 0;
    const refNo = String(row[mapping.reference || ""] || `REF-${idx + 1}`);

    // Classify using rules engine
    const match = classifyText(description, rules);

    const convertedAmountKRW = Math.round(netAmount * rateToKRW);
    const convertedAmountUSD = parseFloat((netAmount * rateToUSD).toFixed(2));

    let status: Transaction["status"] = "AUTO_MATCHED";
    let confidence = match.confidence;

    if (match.category === "기타/Unclassified" || match.confidenceScore < 60) {
      status = "NEEDS_REVIEW";
      confidence = "NEEDS_REVIEW";
    }

    return {
      id: `txn-${file.id}-${idx}-${Date.now()}`,
      fileId: file.id,
      subsidiary: file.subsidiaryName,
      rawDate,
      date: formatDateString(rawDate),
      description,
      debit: withdrawal,
      credit: deposit,
      amount: netAmount,
      rawCurrency: currency,
      fxRateToKRW: rateToKRW,
      fxRateToUSD: rateToUSD,
      convertedAmountKRW,
      convertedAmountUSD,
      balance,
      category: match.category,
      subCategory: match.subCategory,
      sapAccountCode: SAP_ACCOUNT_MAP[match.category] || "9900100",
      confidence,
      confidenceScore: match.confidenceScore,
      status,
      matchedRuleId: match.ruleId,
      matchedPattern: match.pattern,
      reasoning: match.reasoning,
      referenceNo: refNo,
    };
  });
}

/**
 * Fast client-side keyword and pattern classifier
 */
export function classifyText(
  description: string,
  rules: ClassificationRule[]
): {
  category: string;
  subCategory: string;
  confidence: Transaction["confidence"];
  confidenceScore: number;
  ruleId?: string;
  pattern?: string;
  reasoning: string;
} {
  const upperDesc = description.toUpperCase();

  // Sort rules by priority
  const sortedRules = [...rules].sort((a, b) => a.priority - b.priority);

  for (const rule of sortedRules) {
    const patterns = rule.pattern.split("|").map((p) => p.trim().toUpperCase());
    const matchedKeyword = patterns.find((p) => p && upperDesc.includes(p));

    if (matchedKeyword) {
      return {
        category: rule.category,
        subCategory: rule.subCategory,
        confidence: "HIGH",
        confidenceScore: 92,
        ruleId: rule.id,
        pattern: matchedKeyword,
        reasoning: `키워드 '${matchedKeyword}' 패턴 일치 (${rule.category})`,
      };
    }
  }

  // Fallback heuristic rules
  if (upperDesc.includes("PAY") || upperDesc.includes("SALARY") || upperDesc.includes("GEHALT")) {
    return {
      category: "인건비/Payroll",
      subCategory: "급여",
      confidence: "MEDIUM",
      confidenceScore: 75,
      reasoning: "휴리스틱 패턴 일치 (PAY/SALARY)",
    };
  }

  if (upperDesc.includes("INV") || upperDesc.includes("VENDOR") || upperDesc.includes("BILL")) {
    return {
      category: "외주비/원자재비",
      subCategory: "외주매입",
      confidence: "MEDIUM",
      confidenceScore: 70,
      reasoning: "휴리스틱 패턴 일치 (INV/VENDOR)",
    };
  }

  if (upperDesc.includes("FEE") || upperDesc.includes("CHARGE") || upperDesc.includes("INT")) {
    return {
      category: "금융수익/비용",
      subCategory: "금융수수료",
      confidence: "MEDIUM",
      confidenceScore: 68,
      reasoning: "휴리스틱 패턴 일치 (FEE/INT)",
    };
  }

  return {
    category: "기타/Unclassified",
    subCategory: "미분류 항목",
    confidence: "NEEDS_REVIEW",
    confidenceScore: 35,
    reasoning: "일치하는 키워드가 없어 담당자 검토가 필요합니다.",
  };
}

/**
 * Call Gemini AI Server endpoint for deep transaction classification
 */
export async function classifyWithGeminiAi(
  transactions: Transaction[]
): Promise<Transaction[]> {
  try {
    const payload = transactions.map((t) => ({
      id: t.id,
      description: t.description,
      amount: t.amount,
      currency: t.rawCurrency,
      subsidiary: t.subsidiary,
    }));

    const response = await fetch("/api/classify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: payload }),
    });

    if (!response.ok) {
      throw new Error("AI classification server endpoint error");
    }

    const data = await response.json();
    if (!data.classifications || !Array.isArray(data.classifications)) {
      return transactions;
    }

    const classMap = new Map<string, any>();
    data.classifications.forEach((c: any) => classMap.set(c.id, c));

    return transactions.map((t) => {
      const aiMatch = classMap.get(t.id);
      if (!aiMatch) return t;

      const category = aiMatch.category || t.category;
      const subCategory = aiMatch.subCategory || t.subCategory;
      const score = Math.round(aiMatch.confidenceScore || 85);
      const sapCode = SAP_ACCOUNT_MAP[category] || "9900100";

      let confidence: Transaction["confidence"] = "HIGH";
      if (score < 60) confidence = "NEEDS_REVIEW";
      else if (score < 80) confidence = "MEDIUM";

      return {
        ...t,
        category,
        subCategory,
        sapAccountCode: sapCode,
        confidence,
        confidenceScore: score,
        status: confidence === "NEEDS_REVIEW" ? "NEEDS_REVIEW" : "AUTO_MATCHED",
        reasoning: `AI 분석: ${aiMatch.reasoning || "Gemini 지능형 적요 추론"}`,
      };
    });
  } catch (error) {
    console.error("Gemini AI classification failed, using local rules", error);
    return transactions;
  }
}

function formatDateString(rawDate: string): string {
  if (!rawDate) return new Date().toISOString().substring(0, 10);
  // Try parsing date formats like 2026-07-15, 07/15/2026, 15.07.2026
  const clean = rawDate.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(clean)) {
    return clean.substring(0, 10);
  }
  const dateObj = new Date(clean);
  if (!isNaN(dateObj.getTime())) {
    return dateObj.toISOString().substring(0, 10);
  }
  return clean;
}
