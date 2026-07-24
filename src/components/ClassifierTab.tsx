import React, { useState } from "react";
import {
  Sparkles,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Search,
  CheckSquare,
  Square,
  Edit3,
  HelpCircle,
  Tag,
  ArrowUpDown,
  RefreshCw,
  Building,
} from "lucide-react";
import { TargetCurrency, Transaction, TransactionStatus } from "../types";
import { ALL_CATEGORIES, SAP_ACCOUNT_MAP } from "../data/presetRules";
import { classifyWithGeminiAi } from "../utils/classifierEngine";

interface ClassifierTabProps {
  transactions: Transaction[];
  onUpdateTransaction: (updatedTxn: Transaction) => void;
  onBatchUpdateCategory: (txnIds: string[], category: string) => void;
  onUpdateAllTransactions: (txns: Transaction[]) => void;
  targetCurrency: TargetCurrency;
}

export const ClassifierTab: React.FC<ClassifierTabProps> = ({
  transactions,
  onUpdateTransaction,
  onBatchUpdateCategory,
  onUpdateAllTransactions,
  targetCurrency,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [filterNeedsReview, setFilterNeedsReview] = useState(false);
  const [selectedSubsidiary, setSelectedSubsidiary] = useState<string>("ALL");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [batchCategory, setBatchCategory] = useState<string>(ALL_CATEGORIES[0]);
  const [isAiRunning, setIsAiRunning] = useState(false);

  // Get unique subsidiaries
  const subsidiaries = Array.from(new Set(transactions.map((t) => t.subsidiary)));

  // Filtered transactions
  const filteredTxns = transactions.filter((t) => {
    if (filterNeedsReview && t.status !== "NEEDS_REVIEW" && t.confidence !== "NEEDS_REVIEW") {
      return false;
    }
    if (selectedSubsidiary !== "ALL" && t.subsidiary !== selectedSubsidiary) {
      return false;
    }
    if (selectedCategory !== "ALL" && t.category !== selectedCategory) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const descMatch = t.description.toLowerCase().includes(q);
      const subMatch = t.subsidiary.toLowerCase().includes(q);
      const refMatch = (t.referenceNo || "").toLowerCase().includes(q);
      if (!descMatch && !subMatch && !refMatch) return false;
    }
    return true;
  });

  // Metrics
  const totalCount = transactions.length;
  const needsReviewCount = transactions.filter(
    (t) => t.status === "NEEDS_REVIEW" || t.confidence === "NEEDS_REVIEW"
  ).length;
  const verifiedCount = transactions.filter((t) => t.status === "VERIFIED").length;
  const highConfidenceCount = transactions.filter((t) => t.confidence === "HIGH").length;
  const matchRate = totalCount > 0 ? Math.round((highConfidenceCount / totalCount) * 100) : 0;

  // Batch actions
  const handleSelectAll = () => {
    if (selectedIds.length === filteredTxns.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredTxns.map((t) => t.id));
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleApplyBatchCategory = () => {
    if (selectedIds.length === 0) return;
    onBatchUpdateCategory(selectedIds, batchCategory);
    setSelectedIds([]);
  };

  const handleRunAiClassification = async () => {
    setIsAiRunning(true);
    // Target unclassified/needs review transactions, or selected transactions
    const targets = selectedIds.length > 0
      ? transactions.filter((t) => selectedIds.includes(t.id))
      : transactions.filter((t) => t.status === "NEEDS_REVIEW" || t.confidence === "NEEDS_REVIEW");

    if (targets.length === 0) {
      setIsAiRunning(false);
      return;
    }

    const aiResults = await classifyWithGeminiAi(targets);
    const aiResultMap = new Map(aiResults.map((t) => [t.id, t]));

    const updated = transactions.map((t) => aiResultMap.get(t.id) || t);
    onUpdateAllTransactions(updated);
    setIsAiRunning(false);
    setSelectedIds([]);
  };

  const handleCategoryChange = (txn: Transaction, newCategory: string) => {
    const updated: Transaction = {
      ...txn,
      category: newCategory,
      sapAccountCode: SAP_ACCOUNT_MAP[newCategory] || "9900100",
      status: "MANUAL_EDITED",
      confidence: "HIGH",
      confidenceScore: 100,
      reasoning: "사용자가 웹 화면에서 직접 카테고리를 지정 및 확정함",
    };
    onUpdateTransaction(updated);
  };

  const handleMarkVerified = (txn: Transaction) => {
    const updated: Transaction = {
      ...txn,
      status: "VERIFIED",
      reasoning: "사용자가 검토 후 최종 확정함",
    };
    onUpdateTransaction(updated);
  };

  return (
    <div id="classifier-section" className="space-y-6">
      {/* Top Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Stats */}
        <div className="bg-white p-5 border-2 border-[#141414] shadow-[3px_3px_0px_0px_#141414] flex items-center justify-between">
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-[#141414] opacity-70">TOTAL TRANSACTIONS</p>
            <p className="text-3xl font-black font-mono text-[#141414] mt-1">
              {totalCount.toLocaleString()} <span className="text-xs font-normal opacity-60">ROWS</span>
            </p>
          </div>
          <div className="w-10 h-10 bg-[#141414] text-[#E4E3E0] flex items-center justify-center border border-[#141414]">
            <Building className="w-5 h-5" />
          </div>
        </div>

        {/* High Confidence Match Rate */}
        <div className="bg-white p-5 border-2 border-[#141414] shadow-[3px_3px_0px_0px_#141414] flex items-center justify-between">
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-[#141414] opacity-70">AUTO-MATCH RATE</p>
            <p className="text-3xl font-black font-mono text-[#141414] mt-1">{matchRate}%</p>
          </div>
          <div className="w-10 h-10 bg-emerald-500 text-white flex items-center justify-center border border-[#141414]">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        {/* Needs Review Highlighted */}
        <div
          onClick={() => setFilterNeedsReview(!filterNeedsReview)}
          className={`p-5 border-2 border-[#141414] cursor-pointer transition-all flex items-center justify-between ${
            needsReviewCount > 0
              ? "bg-red-100 border-red-600 shadow-[3px_3px_0px_0px_#dc2626]"
              : "bg-white shadow-[3px_3px_0px_0px_#141414]"
          }`}
        >
          <div>
            <div className="flex items-center space-x-1.5">
              <p className="text-[11px] font-black uppercase tracking-wider text-red-600 underline">REVIEW REQUIRED</p>
              {filterNeedsReview && (
                <span className="bg-red-600 text-white font-mono text-[9px] px-1 py-0.2 uppercase">FILTERED</span>
              )}
            </div>
            <p className="text-3xl font-black font-mono text-red-600 mt-1">
              {needsReviewCount.toLocaleString()}{" "}
              <span className="text-xs font-normal opacity-80">ROWS</span>
            </p>
          </div>
          <div className="w-10 h-10 bg-red-600 text-white flex items-center justify-center border border-[#141414]">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        {/* Verified Count */}
        <div className="bg-white p-5 border-2 border-[#141414] shadow-[3px_3px_0px_0px_#141414] flex items-center justify-between">
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-[#141414] opacity-70">VERIFIED BY USER</p>
            <p className="text-3xl font-black font-mono text-blue-600 mt-1">
              {verifiedCount.toLocaleString()}{" "}
              <span className="text-xs font-normal text-slate-500">ROWS</span>
            </p>
          </div>
          <div className="w-10 h-10 bg-blue-600 text-white flex items-center justify-center border border-[#141414]">
            <Edit3 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Classifier Bar & Filter */}
      <div className="bg-white border-2 border-[#141414] shadow-[4px_4px_0px_0px_#141414] overflow-hidden">
        {/* Filter Controls Header */}
        <div className="p-4 sm:p-5 border-b-2 border-[#141414] bg-[#DCDAD7] space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center space-x-2">
              <Tag className="w-5 h-5 text-[#141414]" />
              <h3 className="text-xs font-black uppercase tracking-widest text-[#141414]">
                PHASE 02: INTELLIGENT CLASSIFICATION & AUDIT TABLE
              </h3>
            </div>

            {/* AI Re-classify Action */}
            <button
              onClick={handleRunAiClassification}
              disabled={isAiRunning || totalCount === 0}
              className="px-5 py-2 bg-[#141414] hover:bg-blue-600 text-[#E4E3E0] hover:text-white border-2 border-[#141414] text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center space-x-2 disabled:opacity-50 cursor-pointer shadow-[2px_2px_0px_0px_#141414]"
            >
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <span>
                {isAiRunning
                  ? "GEMINI AI INFERRING..."
                  : selectedIds.length > 0
                  ? `RUN AI FOR SELECTED (${selectedIds.length})`
                  : "RUN GEMINI AI FOR UNCLASSIFIED"}
              </span>
            </button>
          </div>

          {/* Filter Bar Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-[#141414] absolute left-3 top-2.5 opacity-60" />
              <input
                type="text"
                placeholder="SEARCH DESCRIPTION, ENTITY, REF..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs font-mono bg-white border-2 border-[#141414] focus:outline-none uppercase font-bold"
              />
            </div>

            {/* Subsidiary Filter */}
            <select
              value={selectedSubsidiary}
              onChange={(e) => setSelectedSubsidiary(e.target.value)}
              className="text-xs font-mono font-bold uppercase bg-white border-2 border-[#141414] px-3 py-1.5 focus:outline-none text-[#141414]"
            >
              <option value="ALL">ALL SUBSIDIARIES ({subsidiaries.length})</option>
              {subsidiaries.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            {/* Category Filter */}
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="text-xs font-mono font-bold uppercase bg-white border-2 border-[#141414] px-3 py-1.5 focus:outline-none text-[#141414]"
            >
              <option value="ALL">ALL CATEGORIES</option>
              {ALL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            {/* Toggle Needs Review Filter */}
            <button
              onClick={() => setFilterNeedsReview(!filterNeedsReview)}
              className={`px-3 py-1.5 text-xs font-black uppercase tracking-wider border-2 border-[#141414] transition-colors flex items-center justify-center space-x-1.5 cursor-pointer ${
                filterNeedsReview
                  ? "bg-red-600 text-white border-red-600"
                  : "bg-white text-[#141414] hover:bg-[#E4E3E0]"
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>REVIEW REQUIRED ({needsReviewCount})</span>
            </button>
          </div>
        </div>

        {/* Batch Action Toolbar when items selected */}
        {selectedIds.length > 0 && (
          <div className="bg-[#141414] text-[#E4E3E0] px-5 py-3 border-b-2 border-[#141414] flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono">
            <div className="flex items-center space-x-2 text-xs font-bold uppercase">
              <CheckSquare className="w-4 h-4 text-emerald-400" />
              <span>{selectedIds.length} ROWS SELECTED</span>
            </div>

            <div className="flex items-center space-x-2">
              <select
                value={batchCategory}
                onChange={(e) => setBatchCategory(e.target.value)}
                className="text-xs font-mono font-bold uppercase bg-[#E4E3E0] text-[#141414] border-2 border-[#141414] px-3 py-1 focus:outline-none"
              >
                {ALL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <button
                onClick={handleApplyBatchCategory}
                className="px-4 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase border-2 border-[#141414] transition-colors cursor-pointer"
              >
                APPLY BATCH
              </button>
            </div>
          </div>
        )}

        {/* Transactions Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse font-mono">
            <thead>
              <tr className="bg-[#141414] text-[#E4E3E0] text-[10px] font-black uppercase tracking-widest border-b border-[#141414]">
                <th className="py-3 px-3 text-center">
                  <button onClick={handleSelectAll} className="p-0.5 cursor-pointer">
                    {selectedIds.length === filteredTxns.length && filteredTxns.length > 0 ? (
                      <CheckSquare className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Square className="w-4 h-4 opacity-50" />
                    )}
                  </button>
                </th>
                <th className="py-3 px-3">STATUS</th>
                <th className="py-3 px-3">ENTITY</th>
                <th className="py-3 px-3">DATE</th>
                <th className="py-3 px-3 min-w-[220px]">DESCRIPTION (RAW)</th>
                <th className="py-3 px-3 text-right">LOCAL AMT</th>
                <th className="py-3 px-3 text-right">CONVERTED ({targetCurrency})</th>
                <th className="py-3 px-3 min-w-[160px]">CLASSIFICATION</th>
                <th className="py-3 px-3">SAP CODE</th>
                <th className="py-3 px-3 text-right">CONFIRM</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#141414] text-xs text-[#141414]">
              {filteredTxns.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center font-bold opacity-60">
                    NO TRANSACTIONS MATCHING THE CRITERIA
                  </td>
                </tr>
              ) : (
                filteredTxns.map((t) => {
                  const isSelected = selectedIds.includes(t.id);
                  const isOutflow = t.debit > 0;
                  const isNeedsReview = t.status === "NEEDS_REVIEW" || t.confidence === "NEEDS_REVIEW";

                  return (
                    <tr
                      key={t.id}
                      className={`hover:bg-[#E4E3E0] transition-colors ${
                        isSelected ? "bg-blue-100" : isNeedsReview ? "bg-red-100 font-bold" : "bg-white"
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="py-3 px-3 text-center">
                        <button onClick={() => handleToggleSelect(t.id)} className="p-0.5 cursor-pointer">
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-[#141414]" />
                          ) : (
                            <Square className="w-4 h-4 opacity-30" />
                          )}
                        </button>
                      </td>

                      {/* Status & Confidence Badge */}
                      <td className="py-3 px-3">
                        {isNeedsReview ? (
                          <span
                            className="inline-flex items-center space-x-1 px-2 py-0.5 text-[10px] font-black uppercase bg-red-600 text-white border border-[#141414]"
                            title={t.reasoning || "담당자 확인 필요"}
                          >
                            <AlertTriangle className="w-3 h-3 text-white" />
                            <span>REVIEW REQUIRED</span>
                          </span>
                        ) : t.status === "VERIFIED" ? (
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 text-[10px] font-black uppercase bg-blue-600 text-white border border-[#141414]">
                            <CheckCircle2 className="w-3 h-3 text-white" />
                            <span>VERIFIED</span>
                          </span>
                        ) : (
                          <span
                            className="inline-flex items-center space-x-1 px-2 py-0.5 text-[10px] font-black uppercase bg-green-500 text-slate-950 border border-[#141414]"
                            title={t.reasoning}
                          >
                            <CheckCircle2 className="w-3 h-3 text-slate-950" />
                            <span>MATCHED ({t.confidenceScore}%)</span>
                          </span>
                        )}
                      </td>

                      {/* Subsidiary */}
                      <td className="py-3 px-3 font-bold uppercase">{t.subsidiary}</td>

                      {/* Date */}
                      <td className="py-3 px-3 font-mono">{t.date}</td>

                      {/* Description */}
                      <td className="py-3 px-3 font-mono">
                        <p className="font-bold line-clamp-1">{t.description}</p>
                        {t.matchedPattern && (
                          <p className="text-[10px] opacity-60">RULE: {t.matchedPattern}</p>
                        )}
                      </td>

                      {/* Local Amount */}
                      <td className={`py-3 px-3 text-right font-black font-mono ${isOutflow ? "text-red-600" : "text-emerald-700"}`}>
                        {isOutflow ? "-" : "+"}
                        {t.rawCurrency} {Math.abs(t.amount).toLocaleString()}
                      </td>

                      {/* Converted Amount */}
                      <td className={`py-3 px-3 text-right font-black font-mono ${isOutflow ? "text-[#141414]" : "text-blue-600"}`}>
                        {targetCurrency === "KRW"
                          ? `₩${Math.abs(t.convertedAmountKRW).toLocaleString()}`
                          : `$${Math.abs(t.convertedAmountUSD).toLocaleString()}`}
                      </td>

                      {/* Category Selector */}
                      <td className="py-3 px-3">
                        <select
                          value={t.category}
                          onChange={(e) => handleCategoryChange(t, e.target.value)}
                          className={`w-full text-xs font-mono font-bold uppercase border-2 border-[#141414] px-2 py-1 focus:outline-none ${
                            t.category === "기타/Unclassified"
                              ? "bg-red-200 text-red-900 border-red-600"
                              : "bg-white text-[#141414]"
                          }`}
                        >
                          {ALL_CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* SAP Account Code */}
                      <td className="py-3 px-3 font-mono text-xs font-black text-[#141414]">
                        {t.sapAccountCode}
                      </td>

                      {/* Verify Action */}
                      <td className="py-3 px-3 text-right">
                        {t.status !== "VERIFIED" ? (
                          <button
                            onClick={() => handleMarkVerified(t)}
                            className="px-2.5 py-1 bg-white hover:bg-[#141414] hover:text-[#E4E3E0] border border-[#141414] text-[11px] font-black uppercase transition-colors cursor-pointer"
                          >
                            FIX
                          </button>
                        ) : (
                          <span className="text-[10px] text-blue-600 font-black uppercase">✓ VERIFIED</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
