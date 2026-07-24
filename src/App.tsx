import React, { useState, useEffect } from "react";
import {
  Upload,
  Tag,
  Sliders,
  BarChart3,
  Download,
  Building2,
  Globe2,
  Sparkles,
  Layers,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import {
  ClassificationRule,
  FxRatesState,
  HeaderMapping,
  SubsidiaryFile,
  TargetCurrency,
  Transaction,
} from "./types";
import { DEFAULT_RULES } from "./data/presetRules";
import { DEFAULT_FX_RATES, DEMO_FILES } from "./data/demoFiles";
import { standardizeTransactions } from "./utils/classifierEngine";
import { generateMasterWorkbook } from "./utils/excelExporter";

// UI Components
import { Header } from "./components/Header";
import { DataIngestionTab } from "./components/DataIngestionTab";
import { ClassifierTab } from "./components/ClassifierTab";
import { RulesManagerTab } from "./components/RulesManagerTab";
import { DashboardTab } from "./components/DashboardTab";
import { ExportTab } from "./components/ExportTab";
import { HeaderMappingModal } from "./components/HeaderMappingModal";

type ActiveTab = "INGESTION" | "CLASSIFIER" | "RULES" | "DASHBOARD" | "EXPORT";

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("CLASSIFIER");
  const [targetCurrency, setTargetCurrency] = useState<TargetCurrency>("KRW");
  const [files, setFiles] = useState<SubsidiaryFile[]>([]);
  const [rules, setRules] = useState<ClassificationRule[]>(DEFAULT_RULES);
  const [fxRates, setFxRates] = useState<FxRatesState>(DEFAULT_FX_RATES);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [mappingModalFile, setMappingModalFile] = useState<SubsidiaryFile | null>(null);

  // Load FX rates from server on mount
  useEffect(() => {
    fetch("/api/fx-rates")
      .then((res) => res.json())
      .then((data) => {
        if (data && data.rates) {
          setFxRates({
            baseCurrency: "KRW",
            lastUpdated: data.lastUpdated,
            ratesToKRW: data.rates,
            ratesToUSD: {
              KRW: 1 / (data.rates.USD || 1380),
              USD: 1.0,
              EUR: (data.rates.EUR || 1495) / (data.rates.USD || 1380),
              JPY: (data.rates.JPY || 9.15) / (data.rates.USD || 1380),
              VND: (data.rates.VND || 0.054) / (data.rates.USD || 1380),
              GBP: (data.rates.GBP || 1780) / (data.rates.USD || 1380),
              CNY: (data.rates.CNY || 191) / (data.rates.USD || 1380),
            },
          });
        }
      })
      .catch((err) => console.log("FX rates fallback loaded", err));
  }, []);

  // Initialize with Demo Files on first load for immediate rich experience
  useEffect(() => {
    setFiles(DEMO_FILES);
  }, []);

  // Re-standardize transactions whenever files, rules, or FX rates change
  useEffect(() => {
    if (files.length === 0) {
      setTransactions([]);
      return;
    }

    let allTxns: Transaction[] = [];
    files.forEach((file) => {
      const fileTxns = standardizeTransactions(file, rules, fxRates);
      allTxns = [...allTxns, ...fileTxns];
    });

    setTransactions(allTxns);
  }, [files, rules, fxRates]);

  // Handlers for File management
  const handleAddFiles = (newFiles: SubsidiaryFile[]) => {
    setFiles((prev) => [...prev, ...newFiles]);
  };

  const handleRemoveFile = (fileId: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== fileId));
  };

  const handleSaveHeaderMapping = (fileId: string, updatedMapping: HeaderMapping) => {
    setFiles((prev) =>
      prev.map((f) => (f.id === fileId ? { ...f, mapping: updatedMapping } : f))
    );
  };

  const handleLoadDemoData = () => {
    setFiles(DEMO_FILES);
  };

  // Handlers for Transaction edits
  const handleUpdateTransaction = (updatedTxn: Transaction) => {
    setTransactions((prev) =>
      prev.map((t) => (t.id === updatedTxn.id ? updatedTxn : t))
    );
  };

  const handleBatchUpdateCategory = (txnIds: string[], category: string) => {
    setTransactions((prev) =>
      prev.map((t) =>
        txnIds.includes(t.id)
          ? {
              ...t,
              category,
              status: "MANUAL_EDITED",
              confidence: "HIGH",
              confidenceScore: 100,
              reasoning: "일괄 처리로 사용자가 지정함",
            }
          : t
      )
    );
  };

  const handleUpdateAllTransactions = (updatedList: Transaction[]) => {
    setTransactions(updatedList);
  };

  // Handlers for Rules management
  const handleAddRule = (newRule: ClassificationRule) => {
    setRules((prev) => [newRule, ...prev]);
  };

  const handleRemoveRule = (ruleId: string) => {
    setRules((prev) => prev.filter((r) => r.id !== ruleId));
  };

  const handleResetDefaultRules = () => {
    setRules(DEFAULT_RULES);
  };

  const handleExportMaster = () => {
    if (transactions.length === 0) return;
    generateMasterWorkbook(transactions, targetCurrency);
  };

  const needsReviewCount = transactions.filter(
    (t) => t.status === "NEEDS_REVIEW" || t.confidence === "NEEDS_REVIEW"
  ).length;

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] flex flex-col font-sans">
      {/* Top Header */}
      <Header
        targetCurrency={targetCurrency}
        onCurrencyChange={setTargetCurrency}
        onLoadDemoData={handleLoadDemoData}
        onExportMaster={handleExportMaster}
        totalFiles={files.length}
        totalTxns={transactions.length}
        needsReviewCount={needsReviewCount}
      />

      {/* Navigation Sub-Header */}
      <nav className="bg-[#E4E3E0] border-b-2 border-[#141414] sticky top-0 z-30 py-3">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-2 overflow-x-auto pb-1">
            {/* Tab 1: Ingestion */}
            <button
              id="tab-ingestion"
              onClick={() => setActiveTab("INGESTION")}
              className={`px-4 py-2 text-xs font-black uppercase tracking-wider border-2 border-[#141414] transition-all flex items-center space-x-2 shrink-0 cursor-pointer ${
                activeTab === "INGESTION"
                  ? "bg-[#141414] text-[#E4E3E0] shadow-[3px_3px_0px_0px_#141414]"
                  : "bg-white text-[#141414] hover:bg-[#DCDAD7]"
              }`}
            >
              <Upload className="w-4 h-4" />
              <span>1. 수집 & 매핑 ({files.length})</span>
            </button>

            {/* Tab 2: Classifier */}
            <button
              id="tab-classifier"
              onClick={() => setActiveTab("CLASSIFIER")}
              className={`px-4 py-2 text-xs font-black uppercase tracking-wider border-2 border-[#141414] transition-all flex items-center space-x-2 shrink-0 relative cursor-pointer ${
                activeTab === "CLASSIFIER"
                  ? "bg-[#141414] text-[#E4E3E0] shadow-[3px_3px_0px_0px_#141414]"
                  : "bg-white text-[#141414] hover:bg-[#DCDAD7]"
              }`}
            >
              <Tag className="w-4 h-4" />
              <span>2. 지능형 분류 & 검토</span>
              {needsReviewCount > 0 && (
                <span className="bg-red-600 text-white font-mono font-bold text-[10px] px-2 py-0.5 ml-1 animate-pulse">
                  {needsReviewCount}
                </span>
              )}
            </button>

            {/* Tab 3: Rules Manager */}
            <button
              id="tab-rules"
              onClick={() => setActiveTab("RULES")}
              className={`px-4 py-2 text-xs font-black uppercase tracking-wider border-2 border-[#141414] transition-all flex items-center space-x-2 shrink-0 cursor-pointer ${
                activeTab === "RULES"
                  ? "bg-[#141414] text-[#E4E3E0] shadow-[3px_3px_0px_0px_#141414]"
                  : "bg-white text-[#141414] hover:bg-[#DCDAD7]"
              }`}
            >
              <Sliders className="w-4 h-4" />
              <span>3. 규칙 관리자</span>
            </button>

            {/* Tab 4: Dashboard */}
            <button
              id="tab-dashboard"
              onClick={() => setActiveTab("DASHBOARD")}
              className={`px-4 py-2 text-xs font-black uppercase tracking-wider border-2 border-[#141414] transition-all flex items-center space-x-2 shrink-0 cursor-pointer ${
                activeTab === "DASHBOARD"
                  ? "bg-[#141414] text-[#E4E3E0] shadow-[3px_3px_0px_0px_#141414]"
                  : "bg-white text-[#141414] hover:bg-[#DCDAD7]"
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>4. 자금일보 현황판</span>
            </button>

            {/* Tab 5: Export */}
            <button
              id="tab-export"
              onClick={() => setActiveTab("EXPORT")}
              className={`px-4 py-2 text-xs font-black uppercase tracking-wider border-2 border-[#141414] transition-all flex items-center space-x-2 shrink-0 cursor-pointer ${
                activeTab === "EXPORT"
                  ? "bg-[#141414] text-emerald-400 border-emerald-400 shadow-[3px_3px_0px_0px_#141414]"
                  : "bg-emerald-100 text-[#141414] hover:bg-emerald-200"
              }`}
            >
              <Download className="w-4 h-4" />
              <span>5. 마스터 엑셀 & SAP 출력</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Main Workspace Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === "INGESTION" && (
          <DataIngestionTab
            files={files}
            onAddFiles={handleAddFiles}
            onRemoveFile={handleRemoveFile}
            onOpenMappingModal={(f) => setMappingModalFile(f)}
            onLoadDemoFiles={handleLoadDemoData}
          />
        )}

        {activeTab === "CLASSIFIER" && (
          <ClassifierTab
            transactions={transactions}
            onUpdateTransaction={handleUpdateTransaction}
            onBatchUpdateCategory={handleBatchUpdateCategory}
            onUpdateAllTransactions={handleUpdateAllTransactions}
            targetCurrency={targetCurrency}
          />
        )}

        {activeTab === "RULES" && (
          <RulesManagerTab
            rules={rules}
            onAddRule={handleAddRule}
            onRemoveRule={handleRemoveRule}
            onResetDefaultRules={handleResetDefaultRules}
          />
        )}

        {activeTab === "DASHBOARD" && (
          <DashboardTab
            transactions={transactions}
            targetCurrency={targetCurrency}
            onNavigateToClassifier={() => setActiveTab("CLASSIFIER")}
          />
        )}

        {activeTab === "EXPORT" && (
          <ExportTab
            transactions={transactions}
            targetCurrency={targetCurrency}
            onCurrencyChange={setTargetCurrency}
          />
        )}
      </main>

      {/* Header Mapping Modal */}
      <HeaderMappingModal
        file={mappingModalFile}
        isOpen={!!mappingModalFile}
        onClose={() => setMappingModalFile(null)}
        onSaveMapping={handleSaveHeaderMapping}
      />

      {/* Footer */}
      <footer className="bg-[#DCDAD7] border-t-2 border-[#141414] py-6 text-xs font-mono uppercase tracking-wider text-[#141414]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="font-bold">
            © 2026 GLOBAL CASH AUTOMATOR • FINANCIAL OPERATIONS PHASE 04
          </p>
          <div className="flex items-center space-x-4 opacity-80 font-bold">
            <span>SECURE EXECUTION</span>
            <span>•</span>
            <span>SAP B1 COMPATIBLE</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
