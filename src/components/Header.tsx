import React from "react";
import {
  Building2,
  Download,
  Sparkles,
  Globe2,
  Coins,
} from "lucide-react";
import { TargetCurrency } from "../types";

interface HeaderProps {
  targetCurrency: TargetCurrency;
  onCurrencyChange: (curr: TargetCurrency) => void;
  onLoadDemoData: () => void;
  onExportMaster: () => void;
  totalFiles: number;
  totalTxns: number;
  needsReviewCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  targetCurrency,
  onCurrencyChange,
  onLoadDemoData,
  onExportMaster,
  totalFiles,
  totalTxns,
  needsReviewCount,
}) => {
  const classifiedCount = totalTxns - needsReviewCount;
  const classifiedRatio = totalTxns > 0 ? ((classifiedCount / totalTxns) * 100).toFixed(1) : "100.0";

  return (
    <header id="main-header" className="border-b-2 border-[#141414] p-4 sm:p-6 lg:p-8 bg-[#E4E3E0] text-[#141414]">
      <div className="max-w-7xl mx-auto flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
        {/* Title & Eyebrow */}
        <div className="flex flex-col">
          <p className="text-xs font-bold uppercase tracking-widest text-[#141414] opacity-70 mb-2 flex items-center gap-2">
            <span>Financial Operations</span> • <span>Phase 04</span>
            <span className="bg-[#141414] text-[#E4E3E0] text-[10px] px-2 py-0.5 font-mono font-bold uppercase">
              AI Powered
            </span>
          </p>
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black leading-none tracking-tighter uppercase text-[#141414]">
            Global Cash Automator
          </h1>
          <p className="text-xs font-mono text-[#141414] opacity-80 mt-2">
            글로벌 해외법인 자금 통합 및 AI 자동 분류 시스템 (Daily Cash Report & SAP Master)
          </p>
        </div>

        {/* Stats & Quick Actions */}
        <div className="flex flex-wrap items-end gap-6 sm:gap-10">
          {/* Stat 1: Auto Classified */}
          <div className="flex flex-col">
            <span className="text-[11px] font-bold uppercase tracking-wider opacity-60">Auto-Classified</span>
            <span className="text-3xl sm:text-4xl font-black font-mono leading-none text-[#141414]">
              {classifiedRatio}%
            </span>
          </div>

          {/* Stat 2: Review Required */}
          <div className="flex flex-col">
            <span className="text-[11px] font-bold uppercase tracking-wider text-red-600 underline underline-offset-2">
              Review Required
            </span>
            <span className={`text-3xl sm:text-4xl font-black font-mono leading-none ${needsReviewCount > 0 ? "text-red-600 animate-pulse" : "text-[#141414]"}`}>
              {needsReviewCount}
            </span>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Currency Toggle */}
            <div className="flex border-2 border-[#141414] bg-white p-0.5 font-mono text-xs">
              <button
                id="currency-krw-btn"
                onClick={() => onCurrencyChange("KRW")}
                className={`px-3 py-1 font-extrabold uppercase transition-colors ${
                  targetCurrency === "KRW"
                    ? "bg-[#141414] text-[#E4E3E0]"
                    : "text-[#141414] hover:bg-slate-200"
                }`}
              >
                KRW ₩
              </button>
              <button
                id="currency-usd-btn"
                onClick={() => onCurrencyChange("USD")}
                className={`px-3 py-1 font-extrabold uppercase transition-colors ${
                  targetCurrency === "USD"
                    ? "bg-[#141414] text-[#E4E3E0]"
                    : "text-[#141414] hover:bg-slate-200"
                }`}
              >
                USD $
              </button>
            </div>

            {/* Demo Load */}
            <button
              id="load-demo-btn"
              onClick={onLoadDemoData}
              className="px-3 py-2 border-2 border-[#141414] bg-[#DCDAD7] hover:bg-[#141414] hover:text-[#E4E3E0] font-bold text-xs uppercase tracking-wider transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Globe2 className="w-3.5 h-3.5" />
              <span>데모 로드</span>
            </button>

            {/* Export Master */}
            <button
              id="export-master-header-btn"
              onClick={onExportMaster}
              disabled={totalTxns === 0}
              className={`px-4 py-2 border-2 border-[#141414] font-black text-xs uppercase tracking-wider transition-colors flex items-center gap-1.5 ${
                totalTxns > 0
                  ? "bg-[#141414] text-[#E4E3E0] hover:bg-emerald-600 hover:text-white cursor-pointer"
                  : "bg-slate-300 text-slate-500 border-slate-400 cursor-not-allowed"
              }`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>엑셀 다운로드</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

