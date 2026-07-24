import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "20mb" }));

// Initialize Gemini Client server-side
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
};

// API: Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", geminiConfigured: !!process.env.GEMINI_API_KEY });
});

// API: AI Transaction Classification fallback
app.post("/api/classify", async (req, res) => {
  try {
    const { items } = req.body; // Array of { id, description, amount, currency, subsidiary }
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "No transaction items provided" });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(500).json({ error: "Gemini API key is not configured" });
    }

    const prompt = `You are an expert corporate treasury accountant for a multinational corporation.
Analyze the following bank transaction items from overseas subsidiaries and categorize each into the standard accounting categories:

Allowed Categories & Standard Codes:
1. "인건비/Payroll" (SAP Code: 5100100) - Salary, wage, bonus, payroll tax, social security, pension
2. "외주비/원자재비" (SAP Code: 5200100) - Vendor, supplier invoice, raw materials, outsourcing, subcontracting
3. "금융수익/비용" (SAP Code: 7100100) - Interest expense, interest income, bank service fees, loan fee, WIRE fee
4. "임차료/Rent" (SAP Code: 5300100) - Office rent, warehouse lease, facility rent
5. "세금/공과금" (SAP Code: 5400100) - Corporate tax, VAT, property tax, municipal fees, customs duty
6. "복리후생비/Benefits" (SAP Code: 5500100) - Staff welfare, meals, health insurance, team event
7. "유틸리티/Utilities" (SAP Code: 5600100) - Electricity, water, gas, telecom, internet, cloud server (AWS/GCP)
8. "차입/상환" (SAP Code: 2100100) - Principal loan disbursement or loan repayment, intercompany funding
9. "기타/Unclassified" (SAP Code: 9900100) - Items that cannot be confidently classified

Input Transactions:
${JSON.stringify(items.slice(0, 50), null, 2)}

Return a JSON array where each object has:
- id: matching transaction ID
- category: one of the exact category names above
- subCategory: short descriptive subcategory (e.g. "Software License", "Bank Wire Fee", "Employee Salary")
- confidenceScore: number from 0 to 100
- reasoning: brief 1-sentence Korean explanation of why this category was assigned.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              category: { type: Type.STRING },
              subCategory: { type: Type.STRING },
              confidenceScore: { type: Type.NUMBER },
              reasoning: { type: Type.STRING },
            },
            required: ["id", "category", "confidenceScore"],
          },
        },
      },
    });

    const text = response.text || "[]";
    const classifications = JSON.parse(text);
    return res.json({ success: true, classifications });
  } catch (error: any) {
    console.error("Classification error:", error);
    return res.status(500).json({ error: error.message || "Failed to classify transactions" });
  }
});

// API: AI Auto Header Mapping for foreign bank formats
app.post("/api/suggest-mapping", async (req, res) => {
  try {
    const { headers, sampleRows } = req.body;
    if (!headers || !Array.isArray(headers)) {
      return res.status(400).json({ error: "Missing headers array" });
    }

    const ai = getGeminiClient();
    if (!ai) {
      // Basic fallback if no AI key
      const fallbackMapping: Record<string, string> = {};
      headers.forEach((h: string) => {
        const lower = h.toLowerCase();
        if (lower.includes("date") || lower.includes("tag") || lower.includes("일자") || lower.includes("datum")) {
          fallbackMapping[h] = "date";
        } else if (lower.includes("desc") || lower.includes("text") || lower.includes("memo") || lower.includes("적요") || lower.includes("verwendungszweck") || lower.includes("details")) {
          fallbackMapping[h] = "description";
        } else if (lower.includes("amt") || lower.includes("betrag") || lower.includes("amount") || lower.includes("금액")) {
          fallbackMapping[h] = "amount";
        } else if (lower.includes("bal") || lower.includes("saldo") || lower.includes("잔액")) {
          fallbackMapping[h] = "balance";
        } else if (lower.includes("dep") || lower.includes("credit") || lower.includes("입금") || lower.includes("habe")) {
          fallbackMapping[h] = "deposit";
        } else if (lower.includes("with") || lower.includes("debit") || lower.includes("출금") || lower.includes("soll")) {
          fallbackMapping[h] = "withdrawal";
        }
      });
      return res.json({ success: true, mapping: fallbackMapping, source: "rule" });
    }

    const prompt = `You are an automated treasury data parser.
Analyze these raw bank excel column headers and sample data rows from an overseas subsidiary bank statement.
Map each column header to one of the target standard fields:
- "date": Transaction Date (e.g. Booking Date, Value Date, Buchungstag, 交易日期, 日付, Ngày)
- "description": Description / Narrative / Memo / Verwendungszweck / 摘要 / 摘要内容 / 적요
- "amount": Net Amount (signed or overall amount)
- "deposit": Deposit / Credit / Inflow / Habe / 存入 / 貸方 / Tiền vào
- "withdrawal": Withdrawal / Debit / Outflow / Soll / 支出 / 借方 / Tiền ra
- "balance": Account Running Balance / Saldo / 余额 / 残高 / Số dư
- "currency": Currency Code (e.g. USD, EUR, JPY)
- "reference": Ref / Txn ID / Check No / Reference Number
- "ignore": Any irrelevant column (e.g. Page No, Branch Code, Status)

Headers: ${JSON.stringify(headers)}
Sample Rows: ${JSON.stringify(sampleRows || []).slice(0, 500)}

Return a JSON object where keys are the exact raw headers and values are the mapped field names.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const mapping = JSON.parse(response.text || "{}");
    return res.json({ success: true, mapping, source: "ai" });
  } catch (error: any) {
    console.error("Header mapping error:", error);
    res.status(500).json({ error: error.message || "Mapping failed" });
  }
});

// API: FX exchange rates endpoint
app.get("/api/fx-rates", (_req, res) => {
  // Pre-configured realistic corporate reference exchange rates
  const rates = {
    baseCurrency: "KRW",
    lastUpdated: new Date().toISOString(),
    rates: {
      KRW: 1.0,
      USD: 1380.5,
      EUR: 1495.2,
      JPY: 9.15, // 100 JPY = 915 KRW => 1 JPY = 9.15 KRW
      CNY: 191.8,
      GBP: 1780.0,
      VND: 0.054, // 100 VND ~ 5.4 KRW
      SGD: 1025.4,
      AUD: 910.2,
      CAD: 1005.1,
      HKD: 176.8,
    },
  };
  res.json(rates);
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Global Cash Automator Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
