import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Building2,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Coins,
  ShieldAlert,
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
} from "lucide-react";
import { TargetCurrency, Transaction } from "../types";

interface DashboardTabProps {
  transactions: Transaction[];
  targetCurrency: TargetCurrency;
  onNavigateToClassifier: () => void;
}

const COLOR_PALETTE = [
  "#2563eb", // blue
  "#10b981", // emerald
  "#f59e0b", // amber
  "#8b5cf6", // purple
  "#ec4899", // pink
  "#06b6d4", // cyan
  "#f97316", // orange
  "#64748b", // slate
];

export const DashboardTab: React.FC<DashboardTabProps> = ({
  transactions,
  targetCurrency,
  onNavigateToClassifier,
}) => {
  // Aggregate data by Subsidiary
  const subDataMap = new Map<string, { subsidiary: string; inflow: number; outflow: number; net: number }>();

  transactions.forEach((t) => {
    const existing = subDataMap.get(t.subsidiary) || {
      subsidiary: t.subsidiary,
      inflow: 0,
      outflow: 0,
      net: 0,
    };

    const inflowVal = targetCurrency === "KRW" ? t.convertedAmountKRW : t.convertedAmountUSD;
    const isOutflow = t.debit > 0;

    if (isOutflow) {
      existing.outflow += Math.abs(inflowVal);
    } else {
      existing.inflow += Math.abs(inflowVal);
    }
    existing.net = existing.inflow - existing.outflow;
    subDataMap.set(t.subsidiary, existing);
  });

  const subChartData = Array.from(subDataMap.values());

  // Aggregate data by Category
  const catDataMap = new Map<string, number>();
  transactions.forEach((t) => {
    const amt = targetCurrency === "KRW" ? Math.abs(t.convertedAmountKRW) : Math.abs(t.convertedAmountUSD);
    const curr = catDataMap.get(t.category) || 0;
    catDataMap.set(t.category, curr + amt);
  });

  const catPieData = Array.from(catDataMap.entries()).map(([name, value]) => ({
    name,
    value,
  }));

  // Totals
  const totalInflow = transactions
    .filter((t) => t.credit > 0)
    .reduce((acc, t) => acc + (targetCurrency === "KRW" ? t.convertedAmountKRW : t.convertedAmountUSD), 0);

  const totalOutflow = transactions
    .filter((t) => t.debit > 0)
    .reduce((acc, t) => acc + (targetCurrency === "KRW" ? Math.abs(t.convertedAmountKRW) : Math.abs(t.convertedAmountUSD)), 0);

  const netBalance = totalInflow - totalOutflow;

  const needsReviewTxns = transactions.filter(
    (t) => t.status === "NEEDS_REVIEW" || t.confidence === "NEEDS_REVIEW"
  );

  return (
    <div id="dashboard-section" className="space-y-6">
      {/* Executive Summary Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 font-mono">
        {/* Total Inflow */}
        <div className="bg-white p-6 border-2 border-[#141414] shadow-[4px_4px_0px_0px_#141414] flex items-center justify-between">
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-[#141414]">
              TOTAL INFLOW (RECEIPTS)
            </p>
            <p className="text-3xl font-black text-emerald-600 mt-1">
              {targetCurrency === "KRW" ? "₩" : "$"}
              {Math.round(totalInflow).toLocaleString()}
            </p>
            <p className="text-[11px] font-bold text-emerald-800 flex items-center gap-1 mt-1 uppercase">
              <ArrowUpRight className="w-3.5 h-3.5" /> REVENUE & COLLECTIONS
            </p>
          </div>
          <div className="w-12 h-12 bg-emerald-500 text-slate-950 border-2 border-[#141414] flex items-center justify-center">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        {/* Total Outflow */}
        <div className="bg-white p-6 border-2 border-[#141414] shadow-[4px_4px_0px_0px_#141414] flex items-center justify-between">
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-[#141414]">
              TOTAL OUTFLOW (DISBURSEMENTS)
            </p>
            <p className="text-3xl font-black text-red-600 mt-1">
              {targetCurrency === "KRW" ? "₩" : "$"}
              {Math.round(totalOutflow).toLocaleString()}
            </p>
            <p className="text-[11px] font-bold text-red-800 flex items-center gap-1 mt-1 uppercase">
              <ArrowDownRight className="w-3.5 h-3.5" /> PAYROLL & EXPENSES
            </p>
          </div>
          <div className="w-12 h-12 bg-red-600 text-white border-2 border-[#141414] flex items-center justify-center">
            <TrendingDown className="w-6 h-6" />
          </div>
        </div>

        {/* Net Cash Flow */}
        <div className="bg-[#141414] text-[#E4E3E0] p-6 border-2 border-[#141414] shadow-[4px_4px_0px_0px_#141414] flex items-center justify-between">
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-[#E4E3E0] opacity-80">
              NET CASH POSITION
            </p>
            <p className={`text-3xl font-black mt-1 ${netBalance >= 0 ? "text-emerald-400" : "text-amber-400"}`}>
              {targetCurrency === "KRW" ? "₩" : "$"}
              {Math.round(netBalance).toLocaleString()}
            </p>
            <p className="text-[11px] font-bold text-[#E4E3E0] opacity-70 mt-1 uppercase">
              CONSOLIDATED OVERSEAS BALANCE
            </p>
          </div>
          <div className="w-12 h-12 bg-[#E4E3E0] text-[#141414] border-2 border-[#141414] flex items-center justify-center">
            <Wallet className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Urgent Action Alert if Needs Review exists */}
      {needsReviewTxns.length > 0 && (
        <div className="bg-red-100 border-2 border-red-600 p-4 font-mono flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[4px_4px_0px_0px_#dc2626]">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-red-600 text-white border border-[#141414]">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-black uppercase text-red-900">
                ACTION REQUIRED: {needsReviewTxns.length} UNVERIFIED TRANSACTIONS PENDING
              </p>
              <p className="text-[11px] font-bold text-red-800">
                자금일보 및 SAP 업로드 마스터 시트 생성을 위해 검토를 수행하세요.
              </p>
            </div>
          </div>
          <button
            onClick={onNavigateToClassifier}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-black uppercase tracking-wider border border-[#141414] transition-colors shrink-0 cursor-pointer shadow-[2px_2px_0px_0px_#141414]"
          >
            GO TO CLASSIFIER
          </button>
        </div>
      )}

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Subsidiary Flow Bar Chart */}
        <div className="bg-white p-6 border-2 border-[#141414] shadow-[4px_4px_0px_0px_#141414] space-y-4">
          <h3 className="text-xs font-black uppercase tracking-widest text-[#141414] flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#141414]" />
            CASH FLOW BY SUBSIDIARY ({targetCurrency})
          </h3>
          <div className="h-72 w-full font-mono text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subChartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#141414" />
                <XAxis dataKey="subsidiary" tick={{ fontSize: 11, fontWeight: "bold", fill: "#141414" }} />
                <YAxis tick={{ fontSize: 10, fontWeight: "bold", fill: "#141414" }} />
                <Tooltip formatter={(value: any) => [`${targetCurrency} ${Number(value).toLocaleString()}`, ""]} />
                <Legend wrapperStyle={{ fontSize: 11, fontWeight: "bold" }} />
                <Bar dataKey="inflow" name="INFLOW" fill="#10b981" />
                <Bar dataKey="outflow" name="OUTFLOW" fill="#ef4444" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Distribution Pie Chart */}
        <div className="bg-white p-6 border-2 border-[#141414] shadow-[4px_4px_0px_0px_#141414] space-y-4">
          <h3 className="text-xs font-black uppercase tracking-widest text-[#141414] flex items-center gap-2">
            <Coins className="w-4 h-4 text-[#141414]" />
            DISBURSEMENT BY CATEGORY ({targetCurrency})
          </h3>
          <div className="h-72 w-full font-mono text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={catPieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={90}
                  paddingAngle={2}
                  dataKey="value"
                  label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                >
                  {catPieData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLOR_PALETTE[index % COLOR_PALETTE.length]} stroke="#141414" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: any) => [`${targetCurrency} ${Number(value).toLocaleString()}`, "SHARE"]} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
