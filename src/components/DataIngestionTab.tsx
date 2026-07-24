import React, { useRef, useState } from "react";
import {
  Upload,
  FileSpreadsheet,
  Trash2,
  Settings2,
  CheckCircle2,
  AlertCircle,
  Plus,
  Globe,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { SubsidiaryFile } from "../types";
import { parseExcelFile } from "../utils/excelParser";

interface DataIngestionTabProps {
  files: SubsidiaryFile[];
  onAddFiles: (newFiles: SubsidiaryFile[]) => void;
  onRemoveFile: (fileId: string) => void;
  onOpenMappingModal: (file: SubsidiaryFile) => void;
  onLoadDemoFiles: () => void;
}

export const DataIngestionTab: React.FC<DataIngestionTabProps> = ({
  files,
  onAddFiles,
  onRemoveFile,
  onOpenMappingModal,
  onLoadDemoFiles,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    await processFiles(Array.from(e.target.files));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const processFiles = async (fileList: File[]) => {
    setIsLoading(true);
    setErrorMsg(null);
    const parsedList: SubsidiaryFile[] = [];

    for (const file of fileList) {
      try {
        const result = await parseExcelFile(file);
        parsedList.push(result.file);
      } catch (err: any) {
        console.error(`Failed to parse ${file.name}:`, err);
        setErrorMsg(`'${file.name}' 파싱 실패: ${err.message || "파일 형식 확인 필요"}`);
      }
    }

    if (parsedList.length > 0) {
      onAddFiles(parsedList);
    }
    setIsLoading(false);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await processFiles(Array.from(e.dataTransfer.files));
    }
  };

  return (
    <div id="data-ingestion-section" className="space-y-6">
      {/* Overview Banner */}
      <div className="bg-[#DCDAD7] text-[#141414] border-2 border-[#141414] p-6 shadow-[4px_4px_0px_0px_#141414]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-black uppercase tracking-widest text-[#141414] flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-[#141414]" /> PHASE 01: SMART DATA INGESTION
            </span>
            <h2 className="text-2xl font-black tracking-tight uppercase text-[#141414]">
              해외 법인별 엑셀 명세서 통합 수집 (ACTIVE BATCH)
            </h2>
            <p className="text-xs font-mono text-[#141414] max-w-2xl leading-relaxed">
              미국, 유럽, 일본, 베트남 등 해외 법인의 엑셀/CSV 명세서를 드래그 앤 드롭 하세요.
              AI 엔진이 비표준 컬럼 헤더(SWIFT, Local, SAP)를 자동으로 매핑합니다.
            </p>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={onLoadDemoFiles}
              className="px-4 py-2 bg-[#141414] text-[#E4E3E0] hover:bg-blue-600 hover:text-white border-2 border-[#141414] text-xs font-black uppercase tracking-wider transition-all flex items-center space-x-1.5 cursor-pointer shadow-[2px_2px_0px_0px_#141414]"
            >
              <Sparkles className="w-4 h-4" />
              <span>4개국 샘플 로드</span>
            </button>
          </div>
        </div>
      </div>

      {/* Upload Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed p-8 text-center cursor-pointer transition-all ${
          isDragging
            ? "border-[#141414] bg-[#E4E3E0] scale-[1.01]"
            : "border-[#141414] bg-white hover:bg-[#DCDAD7]/50"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".xlsx, .xls, .csv"
          onChange={handleFileChange}
          className="hidden"
        />
        <div className="max-w-md mx-auto space-y-3">
          <div className="w-12 h-12 bg-[#141414] text-[#E4E3E0] flex items-center justify-center mx-auto border-2 border-[#141414]">
            <Upload className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-black uppercase tracking-wider text-[#141414]">
              DRAG & DROP XLSX / CSV BANK STATEMENTS
            </p>
            <p className="text-xs font-mono text-[#141414] opacity-70 mt-1">
              지원 규격: .xlsx, .xls, .csv (Chase, Deutsche Bank, MUFG, Vietcombank)
            </p>
          </div>
          <div className="pt-2 flex items-center justify-center space-x-3 text-[11px] font-mono font-bold text-[#141414]">
            <span>• US Chase (USD)</span>
            <span>• DE Deutsche (EUR)</span>
            <span>• JP MUFG (JPY)</span>
            <span>• VN Vietcombank (VND)</span>
          </div>
        </div>
      </div>

      {isLoading && (
        <div className="p-4 bg-[#141414] text-[#E4E3E0] text-xs font-mono uppercase font-bold flex items-center space-x-2 animate-pulse">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <span>ANALYZING FILE STRUCTURE & MAPPING COLUMNS VIA AI ENGINE...</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-red-100 border-2 border-red-600 text-red-900 text-xs font-mono font-bold flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Uploaded Files Table */}
      <div className="bg-white border-2 border-[#141414] shadow-[4px_4px_0px_0px_#141414] overflow-hidden">
        <div className="p-4 border-b-2 border-[#141414] bg-[#DCDAD7] flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <FileSpreadsheet className="w-5 h-5 text-[#141414]" />
            <h3 className="text-xs font-black uppercase tracking-widest text-[#141414]">
              FILE QUEUE ({files.length} FILES LOADED)
            </h3>
          </div>
          {files.length > 0 && (
            <span className="text-xs text-white font-mono font-bold bg-[#141414] px-3 py-1 border border-[#141414]">
              ✓ READY FOR CLASSIFICATION
            </span>
          )}
        </div>

        {files.length === 0 ? (
          <div className="p-12 text-center text-[#141414]">
            <FileSpreadsheet className="w-10 h-10 mx-auto opacity-40 mb-2" />
            <p className="text-xs font-black uppercase tracking-wider">FILE QUEUE IS EMPTY</p>
            <p className="text-[11px] font-mono opacity-70 mt-1">
              상단 업로드 박스를 누르거나 '4개국 샘플 로드' 버튼을 클릭하세요.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#141414] text-[#E4E3E0] text-[10px] font-black uppercase tracking-widest border-b border-[#141414]">
                  <th className="py-3 px-4">SUBSIDIARY</th>
                  <th className="py-3 px-4">FILE NAME</th>
                  <th className="py-3 px-4">CURRENCY</th>
                  <th className="py-3 px-4 text-right">ROW COUNT</th>
                  <th className="py-3 px-4 text-right">ENDING BAL</th>
                  <th className="py-3 px-4 text-center">MAPPING STATUS</th>
                  <th className="py-3 px-4 text-right">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141414] text-xs text-[#141414] font-mono">
                {files.map((f) => (
                  <tr key={f.id} className="hover:bg-[#E4E3E0] transition-colors">
                    <td className="py-3 px-4 font-black text-sm uppercase">{f.subsidiaryName}</td>
                    <td className="py-3 px-4 font-mono max-w-[200px] truncate" title={f.fileName}>
                      {f.fileName}
                    </td>
                    <td className="py-3 px-4">
                      <span className="bg-[#141414] text-[#E4E3E0] font-bold px-2 py-0.5 text-[10px]">
                        {f.defaultCurrency}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-bold">{f.rowCount.toLocaleString()} ROWS</td>
                    <td className="py-3 px-4 text-right font-bold">
                      {f.defaultCurrency} {f.endingBalance.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex items-center space-x-1 text-emerald-800 bg-emerald-100 border border-emerald-600 px-2.5 py-0.5 font-bold text-[10px]">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>AUTO MAPPED</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        onClick={() => onOpenMappingModal(f)}
                        className="px-2.5 py-1 bg-white hover:bg-[#141414] hover:text-[#E4E3E0] border border-[#141414] font-bold text-[11px] uppercase transition-colors inline-flex items-center space-x-1 cursor-pointer"
                        title="컬럼 헤더 수정"
                      >
                        <Settings2 className="w-3 h-3" />
                        <span>HEADER</span>
                      </button>
                      <button
                        onClick={() => onRemoveFile(f.id)}
                        className="p-1 text-red-600 hover:bg-red-600 hover:text-white border border-red-600 transition-colors cursor-pointer"
                        title="삭제"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
