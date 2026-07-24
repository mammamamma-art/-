import React, { useState } from "react";
import { Plus, Trash2, Edit2, Play, Check, RotateCcw, Sliders, Hash } from "lucide-react";
import { ClassificationRule } from "../types";
import { ALL_CATEGORIES, DEFAULT_RULES, SAP_ACCOUNT_MAP } from "../data/presetRules";
import { classifyText } from "../utils/classifierEngine";

interface RulesManagerTabProps {
  rules: ClassificationRule[];
  onAddRule: (rule: ClassificationRule) => void;
  onRemoveRule: (ruleId: string) => void;
  onResetDefaultRules: () => void;
}

export const RulesManagerTab: React.FC<RulesManagerTabProps> = ({
  rules,
  onAddRule,
  onRemoveRule,
  onResetDefaultRules,
}) => {
  const [newCategory, setNewCategory] = useState<string>(ALL_CATEGORIES[0]);
  const [newSubCategory, setNewSubCategory] = useState<string>("");
  const [newPattern, setNewPattern] = useState<string>("");
  const [testDescription, setTestDescription] = useState<string>("AWS CLOUD MONTHLY BILLING INVOICE");

  const handleCreateRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPattern.trim()) return;

    const rule: ClassificationRule = {
      id: `rule-${Date.now()}`,
      category: newCategory,
      subCategory: newSubCategory || newCategory,
      type: "KEYWORD",
      pattern: newPattern.trim().toUpperCase(),
      sapAccountCode: SAP_ACCOUNT_MAP[newCategory] || "9900100",
      priority: rules.length + 1,
    };

    onAddRule(rule);
    setNewPattern("");
    setNewSubCategory("");
  };

  const testResult = classifyText(testDescription, rules);

  return (
    <div id="rules-manager-section" className="space-y-6">
      {/* Overview */}
      <div className="bg-[#DCDAD7] text-[#141414] border-2 border-[#141414] p-6 shadow-[4px_4px_0px_0px_#141414]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-black uppercase tracking-widest text-[#141414] flex items-center gap-2">
              <Sliders className="w-5 h-5 text-[#141414]" />
              KEYWORD & CLASSIFICATION RULE MANAGER
            </h3>
            <p className="text-xs font-mono text-[#141414] mt-1">
              자주 발생하는 적요 패턴(급여, 임차료, SWIFT, AWS 등)의 정규식 및 키워드를 등록하면 수집 시 자동 매핑됩니다.
            </p>
          </div>
          <button
            onClick={onResetDefaultRules}
            className="px-3.5 py-2 text-xs font-black uppercase tracking-wider text-[#E4E3E0] bg-[#141414] hover:bg-blue-600 border-2 border-[#141414] transition-colors flex items-center space-x-1.5 self-start cursor-pointer shadow-[2px_2px_0px_0px_#141414]"
          >
            <RotateCcw className="w-3.5 h-3.5 text-white" />
            <span>RESET DEFAULTS</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Create New Rule Form & Test Simulator */}
        <div className="space-y-6">
          {/* Add New Rule Form */}
          <div className="bg-white p-5 border-2 border-[#141414] shadow-[4px_4px_0px_0px_#141414] space-y-4">
            <h4 className="text-xs font-black text-[#141414] uppercase tracking-widest flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-[#141414]" /> ADD NEW RULE
            </h4>
            <form onSubmit={handleCreateRule} className="space-y-3 font-mono">
              <div>
                <label className="text-[11px] font-black uppercase text-[#141414] block mb-1">
                  CATEGORY
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full text-xs font-bold uppercase bg-white border-2 border-[#141414] p-2 text-[#141414] focus:outline-none"
                >
                  {ALL_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c} (SAP: {SAP_ACCOUNT_MAP[c]})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-black uppercase text-[#141414] block mb-1">
                  SUB-CATEGORY (OPTIONAL)
                </label>
                <input
                  type="text"
                  placeholder="E.G., CLOUD SERVER, SALARY"
                  value={newSubCategory}
                  onChange={(e) => setNewSubCategory(e.target.value)}
                  className="w-full text-xs font-bold bg-white border-2 border-[#141414] p-2 uppercase focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-black uppercase text-[#141414] block mb-1">
                  MATCH PATTERN (PIPE '|' SEPARATED)
                </label>
                <input
                  type="text"
                  placeholder="AWS|GCP|AZURE|SERVER"
                  value={newPattern}
                  onChange={(e) => setNewPattern(e.target.value)}
                  className="w-full text-xs font-bold bg-white border-2 border-[#141414] p-2 font-mono uppercase focus:outline-none"
                  required
                />
                <p className="text-[10px] text-[#141414] opacity-60 mt-1">
                  여러 키워드는 '|' 로 연결합니다.
                </p>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-[#141414] hover:bg-emerald-500 hover:text-slate-950 text-[#E4E3E0] font-black text-xs uppercase tracking-wider border-2 border-[#141414] transition-colors flex items-center justify-center space-x-1 cursor-pointer shadow-[2px_2px_0px_0px_#141414]"
              >
                <Plus className="w-4 h-4" />
                <span>SAVE RULE</span>
              </button>
            </form>
          </div>

          {/* Live Simulator Test Box */}
          <div className="bg-[#141414] text-[#E4E3E0] p-5 border-2 border-[#141414] shadow-[4px_4px_0px_0px_#141414] space-y-3 font-mono">
            <h4 className="text-xs font-black text-emerald-400 uppercase tracking-widest flex items-center gap-1.5">
              <Play className="w-3.5 h-3.5" /> RULE SIMULATOR
            </h4>
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-bold block">INPUT DESCRIPTION TO TEST:</label>
              <input
                type="text"
                value={testDescription}
                onChange={(e) => setTestDescription(e.target.value)}
                className="w-full text-xs bg-white text-[#141414] font-bold border-2 border-[#141414] p-2 font-mono uppercase focus:outline-none"
              />
            </div>

            <div className="bg-[#E4E3E0] text-[#141414] p-3 border-2 border-[#141414] space-y-1 text-xs">
              <div className="flex justify-between font-bold">
                <span>CATEGORY:</span>
                <span className="text-emerald-700">{testResult.category}</span>
              </div>
              <div className="flex justify-between font-bold">
                <span>CONFIDENCE:</span>
                <span className="text-blue-700">{testResult.confidenceScore}%</span>
              </div>
              <div className="flex justify-between font-mono">
                <span>REASONING:</span>
                <span className="text-[11px] truncate max-w-[180px] font-bold" title={testResult.reasoning}>
                  {testResult.reasoning}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Active Rules List Table */}
        <div className="lg:col-span-2 bg-white border-2 border-[#141414] shadow-[4px_4px_0px_0px_#141414] overflow-hidden">
          <div className="p-4 border-b-2 border-[#141414] bg-[#DCDAD7] flex items-center justify-between">
            <h4 className="text-xs font-black uppercase tracking-widest text-[#141414]">
              ACTIVE CLASSIFICATION RULES ({rules.length} ACTIVE)
            </h4>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-mono">
              <thead>
                <tr className="bg-[#141414] text-[#E4E3E0] text-[10px] font-black uppercase tracking-widest border-b border-[#141414]">
                  <th className="py-3 px-4">PRIORITY</th>
                  <th className="py-3 px-4">CATEGORY</th>
                  <th className="py-3 px-4">PATTERN</th>
                  <th className="py-3 px-4">SAP CODE</th>
                  <th className="py-3 px-4 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141414] text-xs text-[#141414]">
                {rules.map((r, idx) => (
                  <tr key={r.id} className="hover:bg-[#E4E3E0] transition-colors">
                    <td className="py-3 px-4">
                      <span className="w-6 h-6 border border-[#141414] bg-[#141414] text-[#E4E3E0] font-black inline-flex items-center justify-center text-[10px]">
                        {idx + 1}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-black uppercase">{r.category}</td>
                    <td className="py-3 px-4 font-mono font-bold max-w-[280px] truncate" title={r.pattern}>
                      {r.pattern}
                    </td>
                    <td className="py-3 px-4 font-mono font-black text-blue-600">
                      {r.sapAccountCode}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {!r.isDefault ? (
                        <button
                          onClick={() => onRemoveRule(r.id)}
                          className="p-1 text-red-600 hover:bg-red-600 hover:text-white border border-red-600 transition-colors cursor-pointer"
                          title="삭제"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      ) : (
                        <span className="text-[10px] text-[#141414] opacity-50 font-bold uppercase">PRESET</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
