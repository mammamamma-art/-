import * as XLSX from "xlsx";
import { HeaderMapping, SubsidiaryFile } from "../types";

export interface ParseResult {
  file: SubsidiaryFile;
  rawRows: Record<string, any>[];
}

// Multi-language common header dictionaries
const DATE_KEYWORDS = ["date", "posting", "value", "datum", "buchung", "tag", "日", "日付", "일자", "일시", "ngày", "fecha"];
const DESC_KEYWORDS = ["desc", "detail", "particular", "narrative", "text", "memo", "verwendungszweck", "摘要", "内容", "적요", "내역", "nội dung"];
const AMOUNT_KEYWORDS = ["amount", "net", "betrag", "금액", "수량", "số tiền"];
const DEPOSIT_KEYWORDS = ["deposit", "credit", "inflow", "in", "habe", "입금", "入金", "存入", "tiền vào"];
const WITHDRAWAL_KEYWORDS = ["withdrawal", "debit", "outflow", "out", "soll", "출금", "出金", "支出", "tiền ra"];
const BALANCE_KEYWORDS = ["balance", "ending", "saldo", "잔액", "残高", "余额", "số dư"];
const CURRENCY_KEYWORDS = ["curr", "currency", "währung", "통화", "통화코드"];
const REF_KEYWORDS = ["ref", "id", "check", "chk", "beleg", "번호", "番号", "mã"];

/**
 * Fuzzy header matcher to detect standard column roles
 */
export function autoDetectHeaders(headers: string[]): HeaderMapping {
  const mapping: HeaderMapping = {};

  headers.forEach((h) => {
    const lower = h.toLowerCase().trim();

    if (!mapping.date && DATE_KEYWORDS.some((k) => lower.includes(k))) {
      mapping.date = h;
    } else if (!mapping.balance && BALANCE_KEYWORDS.some((k) => lower.includes(k))) {
      mapping.balance = h;
    } else if (!mapping.deposit && DEPOSIT_KEYWORDS.some((k) => lower.includes(k))) {
      mapping.deposit = h;
    } else if (!mapping.withdrawal && WITHDRAWAL_KEYWORDS.some((k) => lower.includes(k))) {
      mapping.withdrawal = h;
    } else if (!mapping.amount && AMOUNT_KEYWORDS.some((k) => lower.includes(k))) {
      mapping.amount = h;
    } else if (!mapping.description && DESC_KEYWORDS.some((k) => lower.includes(k))) {
      mapping.description = h;
    } else if (!mapping.currency && CURRENCY_KEYWORDS.some((k) => lower.includes(k))) {
      mapping.currency = h;
    } else if (!mapping.reference && REF_KEYWORDS.some((k) => lower.includes(k))) {
      mapping.reference = h;
    }
  });

  return mapping;
}

/**
 * Parse uploaded Excel/CSV file using XLSX
 */
export async function parseExcelFile(
  file: File,
  subsidiaryName?: string,
  defaultCurrency: string = "USD"
): Promise<ParseResult> {
  const arrayBuffer = await file.arrayBuffer();
  const workbook = XLSX.read(arrayBuffer, { type: "array", cellDates: true });

  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];

  // Convert worksheet to raw JSON objects
  const rawData: Record<string, any>[] = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

  if (!rawData || rawData.length === 0) {
    throw new Error("엑셀 파일에 데이터가 존재하지 않습니다.");
  }

  // Extract raw header names from first row object
  const rawHeaders = Object.keys(rawData[0]);

  // Try auto-mapping headers
  let mapping = autoDetectHeaders(rawHeaders);

  // If auto mapping missing key fields, call server endpoint for AI detection if possible
  try {
    const aiResponse = await fetch("/api/suggest-mapping", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        headers: rawHeaders,
        sampleRows: rawData.slice(0, 3),
      }),
    });
    if (aiResponse.ok) {
      const data = await aiResponse.json();
      if (data.mapping && Object.keys(data.mapping).length > 0) {
        // Merge AI mapping suggestions
        mapping = { ...mapping, ...data.mapping };
      }
    }
  } catch (e) {
    console.warn("Server AI mapping fallback to local rule mapping", e);
  }

  // Calculate quick stats
  let totalInflow = 0;
  let totalOutflow = 0;
  let endingBalance = 0;

  rawData.forEach((row, idx) => {
    let dep = 0;
    let withD = 0;

    if (mapping.deposit && row[mapping.deposit] !== undefined) {
      dep = parseFloat(String(row[mapping.deposit]).replace(/,/g, "")) || 0;
    }
    if (mapping.withdrawal && row[mapping.withdrawal] !== undefined) {
      withD = parseFloat(String(row[mapping.withdrawal]).replace(/,/g, "")) || 0;
    }
    if (mapping.amount && row[mapping.amount] !== undefined && dep === 0 && withD === 0) {
      const amt = parseFloat(String(row[mapping.amount]).replace(/,/g, "")) || 0;
      if (amt >= 0) dep = amt;
      else withD = Math.abs(amt);
    }

    totalInflow += dep;
    totalOutflow += withD;

    if (idx === rawData.length - 1 && mapping.balance && row[mapping.balance] !== undefined) {
      endingBalance = parseFloat(String(row[mapping.balance]).replace(/,/g, "")) || 0;
    }
  });

  const subName = subsidiaryName || file.name.replace(/\.[^/.]+$/, "").replace(/_/g, " ");

  const subsidiaryFile: SubsidiaryFile = {
    id: `file-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    fileName: file.name,
    subsidiaryName: subName,
    defaultCurrency,
    uploadTime: new Date().toISOString().replace("T", " ").substring(0, 16),
    rowCount: rawData.length,
    rawHeaders,
    mapping,
    isAiMapped: true,
    totalInflow,
    totalOutflow,
    endingBalance,
    rawRows: rawData,
  };

  return { file: subsidiaryFile, rawRows: rawData };
}
