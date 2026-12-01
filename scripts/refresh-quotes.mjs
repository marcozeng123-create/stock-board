// GitHub Actions: 刷新看板行情快照 -> quotes.json
// 数据源：TradingView 公开扫描接口（主）+ 腾讯行情（A股补充）
import fs from "node:fs/promises";

const ROOT = new URL("../", import.meta.url);
const symbols = JSON.parse(await fs.readFile(new URL("symbols.json", ROOT), "utf8"));
const all = symbols.map((x) => x.s);
const COLS = ["name", "close", "change", "change_abs"];

const out = {};
let ok = 0, missing = [];

async function scan(endpoint, tickers) {
  const res = await fetch(`https://scanner.tradingview.com/${endpoint}/scan`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ symbols: { tickers, query: { types: [] } }, columns: COLS }),
  });
  if (!res.ok) throw new Error(`${endpoint} ${res.status}`);
  return res.json();
}

// 1) TradingView 扫描
const batches = [];
for (let i = 0; i < all.length; i += 100) batches.push(all.slice(i, i + 100));
for (let i = 0; i < batches.length; i++) {
  try {
    const j = await scan("global", batches[i]);
    for (const row of j.data || []) {
      const d = row.d;
      if (d && d[1] != null) {
        out[row.s] = { last: d[1], pct: d[2] ?? null, chg: d[3] ?? null };
        ok++;
      }
    }
  } catch (e) {
    console.error("batch", i, "failed:", e.message);
  }
  if (i % 4 === 0) await new Promise((r) => setTimeout(r, 300));
}

missing = all.filter((s) => !out[s]);

// 2) 腾讯行情补充（A股指数/ETF/个股）
const toTencent = (sym) => {
  const [ex, code] = sym.split(":");
  if (ex === "SSE") return "sh" + code;
  if (ex === "SZSE") return "sz" + code;
  return null;
};
const cnMissing = missing.map(toTencent).filter(Boolean);
for (let i = 0; i < cnMissing.length; i += 50) {
  const chunk = cnMissing.slice(i, i + 50);
  try {
    const res = await fetch("https://qt.gtimg.cn/q=" + chunk.join(","), {
      headers: { referer: "https://finance.qq.com/", "user-agent": "Mozilla/5.0" },
    });
    const buf = Buffer.from(await res.arrayBuffer());
    const text = new TextDecoder("gbk").decode(buf);
    for (const line of text.split(";")) {
      const m = line.match(/v_([a-z]{2}\d{6})="([^"]*)"/);
      if (!m) continue;
      const parts = m[2].split("~");
      const last = parseFloat(parts[3]);
      const pct = parseFloat(parts[32]);
      const chg = parseFloat(parts[31]);
      if (!isFinite(last)) continue;
      const sym = (m[1].startsWith("sh") ? "SSE:" : "SZSE:") + m[1].slice(2);
      if (!out[sym]) { out[sym] = { last, pct: isFinite(pct) ? pct : null, chg: isFinite(chg) ? chg : null }; ok++; }
    }
  } catch (e) {
    console.error("tencent batch", i, "failed:", e.message);
  }
  await new Promise((r) => setTimeout(r, 200));
}

missing = all.filter((s) => !out[s]);
const payload = {
  updatedAt: new Date().toISOString(),
  source: "TradingView scanner + Tencent",
  total: all.length,
  count: ok,
  data: out,
};
await fs.writeFile(new URL("quotes.json", ROOT), JSON.stringify(payload), "utf8");
console.log(`quotes: ${ok}/${all.length}, missing: ${missing.length}`);
console.log("missing sample:", missing.slice(0, 30).join(" "));
