import React, { useState } from "react";
import { X, Check, Sparkles, HelpCircle, FileText, ArrowRight } from "lucide-react";
import { HeaderMapping, SubsidiaryFile } from "../types";

interface HeaderMappingModalProps {
  file: SubsidiaryFile | null;
  isOpen: boolean;
  onClose: () => void;
  onSaveMapping: (fileId: string, updatedMapping: HeaderMapping) => void;
}

export const HeaderMappingModal: React.FC<HeaderMappingModalProps> = ({
  file,
  isOpen,
  onClose,
  onSaveMapping,
}) => {
  if (!isOpen || !file) return null;

  const [mapping, setMapping] = useState<HeaderMapping>({ ...file.mapping });
  const [isAiLoading, setIsAiLoading] = useState(false);

  const rawHeaders = file.rawHeaders || [];
  const sampleRow = file.rawRows?.[0] || {};

  const handleFieldChange = (targetField: keyof HeaderMapping, rawHeaderValue: string) => {
    setMapping((prev) => ({
      ...prev,
      [targetField]: rawHeaderValue || undefined,
    }));
  };

  const handleAiReDetect = async () => {
    setIsAiLoading(true);
    try {
      const res = await fetch("/api/suggest-mapping", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headers: rawHeaders,
          sampleRows: file.rawRows.slice(0, 3),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.mapping) {
          setMapping(data.mapping);
        }
      }
    } catch (e) {
      console.error("AI header re-detect failed", e);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleSave = () => {
    onSaveMapping(file.id, mapping);
    onClose();
  };

  const fieldsConfig: { key: keyof HeaderMapping; label: string; desc: string; required?: boolean }[] = [
    { key: "date", label: "거래일자 (Transaction Date)", desc: "예: Booking Date, Buchungstag, 交易日期, 日付", required: true },
    { key: "description", label: "적요내용 (Description)", desc: "예: Verwendungszweck, Particulars, 摘要, 내용", required: true },
    { key: "withdrawal", label: "출금액 (Withdrawal / Debit)", desc: "예: Debit Amount, Soll, 出金金額, Tiền ra" },
    { key: "deposit", label: "입금액 (Deposit / Credit)", desc: "예: Credit Amount, Habe, 入金金額, Tiền vào" },
    { key: "amount", label: "순금액 (Net Amount)", desc: "입/출금이 하나의 컬럼에 부호로 표시된 경우" },
    { key: "balance", label: "거래후 잔액 (Balance)", desc: "예: Saldo, Ending Balance, 残高, 余额" },
    { key: "reference", label: "참조/전표번호 (Reference ID)", desc: "예: Belegnummer, Ref No, 振込番号" },
  ];

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full border border-slate-200 overflow-hidden my-8">
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-600/30 rounded-lg border border-blue-500/30 text-blue-400">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">헤더 매핑 설정 (Header Mapping)</h3>
              <p className="text-xs text-slate-400">
                {file.subsidiaryName} • {file.fileName}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
          {/* AI Auto Detect bar */}
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Sparkles className="w-5 h-5 text-blue-600 animate-pulse" />
              <div>
                <p className="text-xs font-semibold text-blue-900">AI 지능형 헤더 분석기</p>
                <p className="text-[11px] text-blue-700">
                  해외 은행 엑셀 컬럼을 한국어 자금일보 표준 필드로 자동 인식합니다.
                </p>
              </div>
            </div>
            <button
              onClick={handleAiReDetect}
              disabled={isAiLoading}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-lg transition-colors flex items-center space-x-1 shadow-sm disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isAiLoading ? "AI 분석 중..." : "AI 재인식 실행"}</span>
            </button>
          </div>

          {/* Mapping Grid */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              표준 필드 매핑 지정
            </h4>
            <div className="space-y-3">
              {fieldsConfig.map((field) => {
                const currentVal = mapping[field.key] || "";
                const sampleVal = currentVal ? sampleRow[currentVal] : null;

                return (
                  <div
                    key={field.key}
                    className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-blue-300 transition-colors"
                  >
                    <div className="sm:w-1/2">
                      <div className="flex items-center space-x-1.5">
                        <span className="text-xs font-bold text-slate-800">{field.label}</span>
                        {field.required && (
                          <span className="text-red-500 font-bold text-xs">*</span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">{field.desc}</p>
                    </div>

                    <div className="sm:w-1/2 flex items-center space-x-2">
                      <select
                        value={currentVal}
                        onChange={(e) => handleFieldChange(field.key, e.target.value)}
                        className="w-full text-xs bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">-- 매핑 안 함 --</option>
                        {rawHeaders.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                      {sampleVal !== undefined && sampleVal !== null && (
                        <span
                          className="text-[10px] bg-slate-200 text-slate-700 px-2 py-1 rounded max-w-[120px] truncate"
                          title={`샘플 값: ${sampleVal}`}
                        >
                          {String(sampleVal)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="bg-slate-50 px-6 py-3.5 border-t border-slate-200 flex items-center justify-end space-x-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-300 rounded-lg transition-colors"
          >
            취소
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors flex items-center space-x-1.5 shadow-sm"
          >
            <Check className="w-4 h-4" />
            <span>매핑 저장 및 즉시 반영</span>
          </button>
        </div>
      </div>
    </div>
  );
};
