import React, { useState } from "react";
import { Download, FileSpreadsheet, CheckCircle2, FileText, Sparkles, Filter, Building } from "lucide-react";
import { TargetCurrency, Transaction } from "../types";
import { generateMasterWorkbook } from "../utils/excelExporter";

interface ExportTabProps {
  transactions: Transaction[];
  targetCurrency: TargetCurrency;
  onCurrencyChange: (curr: TargetCurrency) => void;
}

export const ExportTab: React.FC<ExportTabProps> = ({
  transactions,
  targetCurrency,
  onCurrencyChange,
}) => {
  const [includeUnverified, setIncludeUnverified] = useState(true);
  const [activePreviewTab, setActivePreviewTab] = useState<"MASTER" | "SAP">("MASTER");

  const filteredTxns = transactions.filter((t) => {
    if (!includeUnverified && (t.status === "NEEDS_REVIEW" || t.confidence === "NEEDS_REVIEW")) {
      return false;
    }
    return true;
  });

  const handleDownload = () => {
    if (filteredTxns.length === 0) return;
    generateMasterWorkbook(filteredTxns, targetCurrency);
  };

  return (
    <div id="export-section" className="space-y-6">
      {/* Overview Banner */}
      <div className="bg-[#DCDAD7] text-[#141414] border-2 border-[#141414] p-6 shadow-[4px_4px_0px_0px_#141414]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-black text-[#141414] uppercase tracking-widest flex items-center gap-1.5">
              <FileSpreadsheet className="w-4 h-4" /> PHASE 03: CONSOLIDATED MASTER EXCEL EXPORT
            </span>
            <h2 className="text-2xl font-black uppercase tracking-tight text-[#141414]">
              자금일보 및 SAP 전표 업로드 마스터 출력
            </h2>
            <p className="text-xs font-mono text-[#141414] max-w-2xl leading-relaxed">
              정제 및 카테고리 분류가 완결된 자금 내역을 자금일보 보고서용 마스터 시트와 SAP 전표 표준 규격 양식으로 엑셀 출력합니다.
            </p>
          </div>

          <button
            onClick={handleDownload}
            disabled={filteredTxns.length === 0}
            className="px-6 py-3.5 bg-[#141414] hover:bg-emerald-500 hover:text-slate-950 text-[#E4E3E0] font-black text-xs uppercase tracking-wider border-2 border-[#141414] transition-all flex items-center space-x-2 shrink-0 disabled:opacity-50 cursor-pointer shadow-[3px_3px_0px_0px_#141414]"
          >
            <Download className="w-5 h-5 text-emerald-400" />
            <span>EXPORT WORKBOOK (.XLSX)</span>
          </button>
        </div>
      </div>

      {/* Export Options Control Panel */}
      <div className="bg-white p-5 border-2 border-[#141414] shadow-[4px_4px_0px_0px_#141414] space-y-4">
        <h3 className="text-xs font-black text-[#141414] uppercase tracking-widest">
          EXPORT CONFIGURATION & PARAMETERS
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-1 font-mono">
          {/* Target Currency Selection */}
          <div className="p-3 bg-white border-2 border-[#141414]">
            <label className="text-[11px] font-black uppercase text-[#141414] block mb-1">
              CONSOLIDATED TARGET CURRENCY
            </label>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => onCurrencyChange("KRW")}
                className={`flex-1 py-1.5 text-xs font-black uppercase border-2 border-[#141414] transition-all cursor-pointer ${
                  targetCurrency === "KRW"
                    ? "bg-[#141414] text-[#E4E3E0]"
                    : "bg-white text-[#141414] hover:bg-[#E4E3E0]"
                }`}
              >
                KRW (₩ 원화)
              </button>
              <button
                onClick={() => onCurrencyChange("USD")}
                className={`flex-1 py-1.5 text-xs font-black uppercase border-2 border-[#141414] transition-all cursor-pointer ${
                  targetCurrency === "USD"
                    ? "bg-[#141414] text-[#E4E3E0]"
                    : "bg-white text-[#141414] hover:bg-[#E4E3E0]"
                }`}
              >
                USD ($ 달러)
              </button>
            </div>
          </div>

          {/* Include/Exclude Unverified */}
          <div className="p-3 bg-white border-2 border-[#141414] flex items-center justify-between">
            <div>
              <label className="text-[11px] font-black uppercase text-[#141414] block">
                INCLUDE UNVERIFIED ROWS
              </label>
              <p className="text-[10px] font-mono text-[#141414] opacity-70 mt-0.5">
                체크 해제 시 VERIFIED 내역만 출력
              </p>
            </div>
            <input
              type="checkbox"
              checked={includeUnverified}
              onChange={(e) => setIncludeUnverified(e.target.checked)}
              className="w-5 h-5 border-2 border-[#141414] text-[#141414] cursor-pointer"
            />
          </div>

          {/* Export Rows Count Info */}
          <div className="p-3 bg-[#141414] text-[#E4E3E0] border-2 border-[#141414] flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider opacity-70">EXPORT QUEUE COUNT</p>
              <p className="text-xl font-black text-emerald-400 mt-0.5">
                {filteredTxns.length.toLocaleString()} <span className="text-xs font-normal">ROWS</span>
              </p>
            </div>
            <CheckCircle2 className="w-8 h-8 text-emerald-400" />
          </div>
        </div>
      </div>

      {/* Preview Section */}
      <div className="bg-white border-2 border-[#141414] shadow-[4px_4px_0px_0px_#141414] overflow-hidden">
        {/* Preview Tabs */}
        <div className="p-4 border-b-2 border-[#141414] bg-[#DCDAD7] flex items-center justify-between font-mono">
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setActivePreviewTab("MASTER")}
              className={`px-4 py-2 text-xs font-black uppercase border-2 border-[#141414] transition-all cursor-pointer ${
                activePreviewTab === "MASTER"
                  ? "bg-[#141414] text-[#E4E3E0]"
                  : "bg-white text-[#141414] hover:bg-[#E4E3E0]"
              }`}
            >
              1. MASTER WORKBOOK PREVIEW
            </button>
            <button
              onClick={() => setActivePreviewTab("SAP")}
              className={`px-4 py-2 text-xs font-black uppercase border-2 border-[#141414] transition-all cursor-pointer ${
                activePreviewTab === "SAP"
                  ? "bg-[#141414] text-[#E4E3E0]"
                  : "bg-white text-[#141414] hover:bg-[#E4E3E0]"
              }`}
            >
              2. SAP UPLOAD FORMAT PREVIEW
            </button>
          </div>

          <span className="text-xs font-bold text-[#141414] uppercase">
            PREVIEWING TOP 10 ROWS
          </span>
        </div>

        {/* Table Preview */}
        <div className="overflow-x-auto">
          {activePreviewTab === "MASTER" ? (
            <table className="w-full text-left border-collapse font-mono">
              <thead>
                <tr className="bg-[#141414] text-[#E4E3E0] text-[10px] font-black uppercase tracking-widest border-b border-[#141414]">
                  <th className="py-3 px-3">NO</th>
                  <th className="py-3 px-3">DATE</th>
                  <th className="py-3 px-3">ENTITY</th>
                  <th className="py-3 px-3">CURR</th>
                  <th className="py-3 px-3 text-right">CREDIT (IN)</th>
                  <th className="py-3 px-3 text-right">DEBIT (OUT)</th>
                  <th className="py-3 px-3 text-right">CONVERTED ({targetCurrency})</th>
                  <th className="py-3 px-3">CATEGORY</th>
                  <th className="py-3 px-3">SAP CODE</th>
                  <th className="py-3 px-3 min-w-[200px]">DESCRIPTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141414] text-xs text-[#141414]">
                {filteredTxns.slice(0, 10).map((t, idx) => (
                  <tr key={t.id} className="hover:bg-[#E4E3E0] transition-colors">
                    <td className="py-2.5 px-3 font-bold opacity-60">{idx + 1}</td>
                    <td className="py-2.5 px-3 font-mono">{t.date}</td>
                    <td className="py-2.5 px-3 font-black uppercase">{t.subsidiary}</td>
                    <td className="py-2.5 px-3 font-bold">{t.rawCurrency}</td>
                    <td className="py-2.5 px-3 text-right text-emerald-700 font-black">
                      {t.credit > 0 ? t.credit.toLocaleString() : "-"}
                    </td>
                    <td className="py-2.5 px-3 text-right text-red-600 font-black">
                      {t.debit > 0 ? t.debit.toLocaleString() : "-"}
                    </td>
                    <td className="py-2.5 px-3 text-right font-black">
                      {targetCurrency === "KRW"
                        ? `₩${Math.abs(t.convertedAmountKRW).toLocaleString()}`
                        : `$${Math.abs(t.convertedAmountUSD).toLocaleString()}`}
                    </td>
                    <td className="py-2.5 px-3 font-bold uppercase text-blue-700">{t.category}</td>
                    <td className="py-2.5 px-3 font-bold">{t.sapAccountCode}</td>
                    <td className="py-2.5 px-3 font-mono truncate max-w-[200px]" title={t.description}>
                      {t.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left border-collapse font-mono">
              <thead>
                <tr className="bg-[#141414] text-[#E4E3E0] text-[10px] font-black uppercase tracking-widest border-b border-[#141414]">
                  <th className="py-3 px-3">PSTNG DATE</th>
                  <th className="py-3 px-3">DOC TYPE</th>
                  <th className="py-3 px-3">COMP CODE</th>
                  <th className="py-3 px-3">CURR</th>
                  <th className="py-3 px-3">PSTKEY</th>
                  <th className="py-3 px-3">G/L ACCT</th>
                  <th className="py-3 px-3 text-right">AMT DOC CURR</th>
                  <th className="py-3 px-3 text-right">AMT LOCAL CURR</th>
                  <th className="py-3 px-3">ITEM TEXT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141414] text-xs text-[#141414]">
                {filteredTxns.slice(0, 10).map((t) => {
                  const isOutflow = t.debit > 0;
                  const docAmt = isOutflow ? t.debit : t.credit;
                  const localAmt = targetCurrency === "KRW" ? Math.abs(t.convertedAmountKRW) : Math.abs(t.convertedAmountUSD);

                  return (
                    <tr key={t.id} className="hover:bg-[#E4E3E0] transition-colors">
                      <td className="py-2.5 px-3 font-mono">{t.date.replace(/-/g, "")}</td>
                      <td className="py-2.5 px-3 font-black">SA</td>
                      <td className="py-2.5 px-3 font-black text-blue-700">
                        {t.subsidiary.includes("US") ? "1000" : t.subsidiary.includes("EU") ? "2000" : "3000"}
                      </td>
                      <td className="py-2.5 px-3 font-bold">{t.rawCurrency}</td>
                      <td className="py-2.5 px-3 font-black">{isOutflow ? "50" : "40"}</td>
                      <td className="py-2.5 px-3 font-black text-emerald-700">{t.sapAccountCode}</td>
                      <td className="py-2.5 px-3 text-right font-black">{docAmt.toLocaleString()}</td>
                      <td className="py-2.5 px-3 text-right font-black">{localAmt.toLocaleString()}</td>
                      <td className="py-2.5 px-3 font-mono truncate max-w-[200px]" title={t.description}>
                        {t.description.slice(0, 35)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
