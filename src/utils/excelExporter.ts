import * as XLSX from "xlsx";
import { TargetCurrency, Transaction } from "../types";

export function generateMasterWorkbook(
  transactions: Transaction[],
  targetCurrency: TargetCurrency = "KRW"
) {
  const wb = XLSX.utils.book_new();

  // 1. Sheet 1: Master Consolidated Table (통합 자금일보 마스터)
  const masterRows = transactions.map((t, idx) => ({
    "NO": idx + 1,
    "거래일자 (Date)": t.date,
    "해외법인명 (Subsidiary)": t.subsidiary,
    "통화 (Currency)": t.rawCurrency,
    "현지통화 입금 (Inflow)": t.credit,
    "현지통화 출금 (Outflow)": t.debit,
    "적용 환율 (FX Rate)": targetCurrency === "KRW" ? t.fxRateToKRW : t.fxRateToUSD,
    [`환산금액 (${targetCurrency})`]: targetCurrency === "KRW" ? t.convertedAmountKRW : t.convertedAmountUSD,
    "계정분류 (Category)": t.category,
    "세부항목 (SubCategory)": t.subCategory || "",
    "SAP 계정코드 (GL Account)": t.sapAccountCode,
    "신뢰도 (Confidence)": `${t.confidenceScore}% (${t.confidence})`,
    "검토상태 (Status)": t.status === "VERIFIED" ? "확인완료" : t.status === "NEEDS_REVIEW" ? "검토필요" : "자동분류",
    "적요내용 (Description)": t.description,
    "참조번호 (Ref No)": t.referenceNo || "",
  }));

  const wsMaster = XLSX.utils.json_to_sheet(masterRows);
  XLSX.utils.book_append_sheet(wb, wsMaster, "통합자금일보_마스터");

  // 2. Sheet 2: SAP Batch Upload Format (SAP 전표 업로드 양식)
  const sapRows = transactions.map((t) => {
    const isOutflow = t.debit > 0;
    const docAmount = isOutflow ? t.debit : t.credit;
    const localAmount = targetCurrency === "KRW" ? Math.abs(t.convertedAmountKRW) : Math.abs(t.convertedAmountUSD);
    const postingKey = isOutflow ? "50" : "40"; // SAP Standard Credit 50 / Debit 40

    return {
      "Pstng Date": t.date.replace(/-/g, ""),
      "Doc Date": t.date.replace(/-/g, ""),
      "Doc Type": "SA",
      "Company Code": t.subsidiary.includes("US") ? "1000" : t.subsidiary.includes("EU") ? "2000" : t.subsidiary.includes("Japan") ? "3000" : "4000",
      "Currency": t.rawCurrency,
      "PstKey": postingKey,
      "G/L Account": t.sapAccountCode,
      "Amount in Doc Curr": docAmount,
      "Amount in Local Curr": localAmount,
      "Cost Center": "CC-TREASURY",
      "Text / Item Text": t.description.slice(0, 50),
      "Bus Area": "GLOBAL",
      "Ref Key": t.referenceNo || "",
    };
  });

  const wsSap = XLSX.utils.json_to_sheet(sapRows);
  XLSX.utils.book_append_sheet(wb, wsSap, "SAP_전표업로드_양식");

  // 3. Sheet 3: Cash Balance by Subsidiary (법인별 자금 현황)
  const subsidiaryMap = new Map<string, { currency: string; inflow: number; outflow: number; net: number; count: number }>();

  transactions.forEach((t) => {
    const existing = subsidiaryMap.get(t.subsidiary) || {
      currency: t.rawCurrency,
      inflow: 0,
      outflow: 0,
      net: 0,
      count: 0,
    };
    existing.inflow += t.credit;
    existing.outflow += t.debit;
    existing.net += t.amount;
    existing.count += 1;
    subsidiaryMap.set(t.subsidiary, existing);
  });

  const summaryRows = Array.from(subsidiaryMap.entries()).map(([sub, data]) => ({
    "해외법인명": sub,
    "기본통화": data.currency,
    "총 입금액 (Local)": data.inflow,
    "총 출금액 (Local)": data.outflow,
    "순자금 흐름 (Local)": data.net,
    "건수": data.count,
  }));

  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, wsSummary, "법인별_자금요약");

  // Generate Excel binary & download
  const dateStr = new Date().toISOString().substring(0, 10).replace(/-/g, "");
  const fileName = `Global_Cash_Master_Report_${dateStr}_${targetCurrency}.xlsx`;

  XLSX.writeFile(wb, fileName);
}
