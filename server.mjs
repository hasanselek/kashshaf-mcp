#!/usr/bin/env node
// Kashshaf MCP server — klasik Arapça metin aramasi (api.kashshaf.com)
// Bagimlilik yok; stdio uzerinden JSON-RPC 2.0.

import readline from "node:readline";

const BASE = process.env.KASHSHAF_API || "https://api.kashshaf.com";
const UA = "kashshaf-mcp/1.0 (+opencode)";

let cache = { books: null, authors: null, genres: null };

function toolText(s) { return { content: [{ type: "text", text: s }] }; }
function errText(s) { return { content: [{ type: "text", text: s }], isError: true }; }

async function api(path, opts = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 30000);
  try {
    const res = await fetch(BASE + path, {
      ...opts,
      signal: ctrl.signal,
      headers: { "user-agent": UA, accept: "application/json", ...(opts.headers || {}) },
    });
    const text = await res.text();
    if (!res.ok) throw new Error(path + " -> HTTP " + res.status + " " + text.slice(0, 200));
    return JSON.parse(text);
  } finally { clearTimeout(timer); }
}

const q = (o) => Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== "")
  .map(([k, v]) => k + "=" + encodeURIComponent(String(v))).join("&");

function clip(s, n) { s = String(s ?? "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n) + " ..." : s; }

function fmtHits(d) {
  const lines = ["sorgu: " + d.query + " | mod: " + d.mode + " | toplam: " + d.total_hits + " | süre: " + d.elapsed_ms + "ms"];
  if (!d.results.length) return lines.concat("(sonuç yok)").join("\n");
  d.results.forEach((h, i) => {
    lines.push("");
    lines.push((i + 1) + ") kitap_id=" + h.id + " part_index=" + h.part_index + " page_id=" + h.page_id +
      (h.part_label ? " cilt=" + h.part_label : "") + (h.page_number ? " sayfa=" + h.page_number : "") +
      (h.death_ah != null ? " vefat=" + h.death_ah + "H" : ""));
    lines.push(clip(h.body, 600));
  });
  return lines.join("\n");
}

async function ensureCatalog() {
  if (!cache.books) {
    const [books, authors, genres] = await Promise.all([api("/books"), api("/authors"), api("/genres")]);
    cache.books = books;
    cache.authors = new Map(authors.map(([id, name]) => [id, name]));
    cache.genres = new Map(genres.map(([id, name]) => [id, name]));
  }
  return cache;
}

const TERM = { type: "object", properties: { query: { type: "string" }, mode: { type: "string", enum: ["lemma", "root", "surface"] } }, required: ["query"] };

const TOOLS = [
  {
    name: "kashshaf_search",
    description: "Klasik Arapça metinlerde (7.199 eser, ~1 milyar kelime, 1930 oncesi) arama yapar. mode: lemma (kelimenin tum çekimleri), root (kokun tum türevleri), surface (birebir bicim). Sonuçta kitap_id, sayfa kimlikleri ve metin parcasi doner; tam sayfa için kashshaf_page kullan.",
    inputSchema: { type: "object", properties: {
      q: { type: "string", description: "Arapça arama ifadesi (harekesiz yazılabilir)" },
      mode: { type: "string", enum: ["lemma", "root", "surface"], description: "Arama modu (varsayılan lemma)" },
      limit: { type: "integer", description: "Sonuç sayısı 1-20 (varsayılan 5)" },
      offset: { type: "integer", description: "Sayfalama başlangıcı" },
      book_ids: { type: "string", description: "Virgülle ayrılmış kitap id listesi (isteğe bağlı filtre)" } },
      required: ["q"] },
  },
  {
    name: "kashshaf_search_combined",
    description: "Boolean arama: and_terms hepsi ayni sayfada, or_terms en az biri. Her terim {query, mode} nesnesidir.",
    inputSchema: { type: "object", properties: {
      and_terms: { type: "array", items: TERM },
      or_terms: { type: "array", items: TERM },
      book_ids: { type: "array", items: { type: "integer" }, description: "İsteğe bağlı kitap filtresi" },
      limit: { type: "integer" } } },
  },
  {
    name: "kashshaf_proximity",
    description: "Yakınlık araması: terimler birbirine en fazla distance kelime mesafede geçsin. ordered=true ise sıra korunur.",
    inputSchema: { type: "object", properties: {
      terms: { type: "array", items: TERM, description: "2-3 terim" },
      distance: { type: "integer", description: "Aradaki en çok kelime sayisi (varsayılan 5)" },
      ordered: { type: "boolean", description: "Sıra korunsun mu (varsayılan false)" },
      limit: { type: "integer" } },
      required: ["terms"] },
  },
  {
    name: "kashshaf_wildcard",
    description: "Joker araması: Önek için ab*, sonek için *rf, iç için ah*md biçimi.",
    inputSchema: { type: "object", properties: { q: { type: "string" }, limit: { type: "integer" }, offset: { type: "integer" } }, required: ["q"] },
  },
  {
    name: "kashshaf_page",
    description: "Bir sayfanin tam metnini getirir. Kimlikler arama sonucundan gelir (kitap_id, part_index, page_id).",
    inputSchema: { type: "object", properties: {
      id: { type: "integer", description: "kitap_id" },
      part_index: { type: "integer", description: "cilt indeksi (0 tabanlı)" },
      page_id: { type: "integer", description: "sayfa kimliği" },
      max_chars: { type: "integer", description: "Metin sınırı (varsayılan 5000)" } },
      required: ["id", "part_index", "page_id"] },
  },
  {
    name: "kashshaf_page_tokens",
    description: "Bir sayfanin kelime kelime morfolojik çözümlemesi: yüzey biçim, lemma, kok, tür (POS), özellikler.",
    inputSchema: { type: "object", properties: {
      id: { type: "integer" }, part_index: { type: "integer" }, page_id: { type: "integer" },
      limit: { type: "integer", description: "En çok kelime (varsayılan 60)" } },
      required: ["id", "part_index", "page_id"] },
  },
  {
    name: "kashshaf_toc",
    description: "Kitabin içindekiler tablosu (bolum başlıklari ve sayfa kimlikleri).",
    inputSchema: { type: "object", properties: { id: { type: "integer", description: "kitap_id" } }, required: ["id"] },
  },
  {
    name: "kashshaf_book",
    description: "Kitap künyesi: başlık, müellif, vefat yili, tür, sayfa ve kelime sayisi, kaynak koleksiyon.",
    inputSchema: { type: "object", properties: { id: { type: "integer", description: "kitap_id" } }, required: ["id"] },
  },
  {
    name: "kashshaf_catalog",
    description: "Katalogda kitap arar: başlık, müellif adi veya tür uzerinden. Sonuç kitap_id listesi doner.",
    inputSchema: { type: "object", properties: {
      query: { type: "string", description: "Başlık/müellif/tür içinde geçen metin (Arapça veya latin harf)" },
      limit: { type: "integer", description: "En çok sonuc (varsayılan 15)" } },
      required: ["query"] },
  },
  {
    name: "kashshaf_stats",
    description: "Korpüs durumu: surum, belge sayısı, dizin bilgisi.",
    inputSchema: { type: "object", properties: {} },
  },
];

const HANDLERS = {
  async kashshaf_search(a) {
    const d = await api("/search?" + q({ q: a.q, mode: a.mode || "lemma", limit: Math.min(a.limit || 5, 20), offset: a.offset, book_ids: a.book_ids }));
    return fmtHits(d);
  },
  async kashshaf_search_combined(a) {
    const body = {
      and_terms: (a.and_terms || []).map(t => ({ query: t.query, mode: t.mode || "lemma" })),
      or_terms: (a.or_terms || []).map(t => ({ query: t.query, mode: t.mode || "lemma" })),
      limit: Math.min(a.limit || 5, 20),
    };
    if (a.book_ids && a.book_ids.length) body.filters = { book_ids: a.book_ids };
    const d = await api("/search/combined", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    return fmtHits({ ...d, query: body.and_terms.concat(body.or_terms).map(t => t.query).join(" & ") || "(bos)", mode: "combined" });
  },
  async kashshaf_proximity(a) {
    const terms = (a.terms || []).map(t => ({ query: t.query, mode: t.mode || "lemma" }));
    const dist = Math.max(1, a.distance || 5);
    const body = {
      terms,
      distances: Array(Math.max(0, terms.length - 1)).fill(dist),
      ordered: !!a.ordered,
      and_terms: [],
      limit: Math.min(a.limit || 5, 20),
    };
    if (a.book_ids && a.book_ids.length) body.filters = { book_ids: a.book_ids };
    const d = await api("/search/proximity", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    return fmtHits({ ...d, query: terms.map(t => t.query).join(" ~" + dist + " "), mode: "proximity" });
  },
  async kashshaf_wildcard(a) {
    const d = await api("/search/wildcard?" + q({ q: a.q, limit: Math.min(a.limit || 5, 20), offset: a.offset }));
    return fmtHits({ ...d, mode: "wildcard" });
  },
  async kashshaf_page(a) {
    const d = await api("/page?" + q({ id: a.id, part_index: a.part_index, page_id: a.page_id }));
    const cap = a.max_chars || 5000;
    const body = d.body || "";
    return [
      "kitap_id=" + d.id + " part_index=" + d.part_index + " page_id=" + d.page_id +
        (d.part_label ? " cilt=" + d.part_label : "") + (d.page_number ? " sayfa=" + d.page_number : ""),
      "uzunluk: " + body.length + " karakter" + (body.length > cap ? " (kırpıldı)" : ""),
      "",
      body.slice(0, cap),
    ].join("\n");
  },
  async kashshaf_page_tokens(a) {
    const d = await api("/page/tokens?" + q({ id: a.id, part_index: a.part_index, page_id: a.page_id }));
    const lim = Math.min(a.limit || 60, 400);
    const rows = d.slice(0, lim).map(t =>
      t.idx + ". " + t.surface + " | lemma=" + (t.lemma || "-") + " | kök=" + (t.root || "-") +
      " | " + (t.pos || "-") + (t.features && t.features.length ? " [" + t.features.join(",") + "]" : ""));
    return rows.join("\n") + (d.length > lim ? "\n... toplam " + d.length + " kelime" : "");
  },
  async kashshaf_toc(a) {
    const d = await api("/book/" + a.id + "/toc");
    const show = (nodes, depth) => nodes.flatMap(n => {
      const row = "  ".repeat(depth) + "- " + clip(n.title, 90) + "  [part_index=" + n.part_index + " page_id=" + n.page_id + (n.page_number ? " sayfa=" + n.page_number : "") + "]";
      return [row].concat(n.children && n.children.length ? show(n.children, depth + 1) : []);
    });
    const lines = show(d, 0);
    return lines.slice(0, 120).join("\n") + (lines.length > 120 ? "\n... " + (lines.length - 120) + " satır daha" : "");
  },
  async kashshaf_book(a) {
    const d = await api("/book/" + a.id);
    return [
      "kitap_id: " + d.id,
      "başlık: " + (d.title || "-"),
      "müellif_id: " + (d.author_id ?? "-"),
      "vefat: " + (d.death_ah != null ? (d.death_ah >= 0 ? d.death_ah + "H (miladi ~" + (d.death_ah + 622) + ")" : (-d.death_ah) + "H (m.ö. ~" + Math.abs(d.death_ah + 622) + ")") : "-"),
      "tür_id: " + (d.genre_id ?? "-") + "  yüzyıl: " + (d.century_ah ?? "-"),
      "sayfa: " + (d.page_count ?? "-") + "  kelime: " + (d.token_count ?? "-") + "  cilt: " + (d.parts ?? "-"),
      "koleksiyon: " + (d.corpus || "-") + (d.original_id ? "  kaynak_id: " + d.original_id : ""),
    ].join("\n");
  },
  async kashshaf_catalog(a) {
    const c = await ensureCatalog();
    const norm = (s) => String(s || "").toLowerCase().replace(/[\u064b-\u0652]/g, "").replace(/[\u0623\u0625\u0622]/g, "\u0627").replace(/\u0649/g, "\u064a").replace(/\u0629/g, "\u0647");
    const n = norm(a.query);
    const out = [];
    for (const b of c.books) {
      const author = c.authors.get(b.author_id) || "";
      const genre = c.genres.get(b.genre_id) || "";
      if (norm(b.title).includes(n) || norm(author).includes(n) || norm(genre).includes(n)) {
        out.push("kitap_id=" + b.id + " | " + clip(b.title, 70) + " | " + clip(author, 30) +
          (b.death_ah != null ? " (o. " + b.death_ah + "H)" : "") + " | " + b.page_count + " s.");
        if (out.length >= Math.min(a.limit || 15, 50)) break;
      }
    }
    return out.length ? out.join("\n") : "(eşleşme yok)";
  },
  async kashshaf_stats() {
    const d = await api("/health");
    return "durum: " + d.status + "  sürüm: " + d.version + "  belge: " + d.index_docs +
      "  korpüs: " + d.corpus_version + "  şema: " + d.db_schema_version;
  },
};

async function callTool(name, args) {
  const fn = HANDLERS[name];
  if (!fn) return errText("bilinmeyen araç: " + name);
  try { return toolText(await fn(args || {})); }
  catch (e) { return errText("kashshaf hatasi: " + (e && e.message ? e.message : String(e))); }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
function send(obj) { process.stdout.write(JSON.stringify(obj) + "\n"); }

rl.on("line", async (line) => {
  line = line.trim();
  if (!line) return;
  let msg;
  try { msg = JSON.parse(line); } catch { return; }
  const id = msg.id, method = msg.method, params = msg.params;
  try {
    if (method === "initialize") {
      send({ jsonrpc: "2.0", id, result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "kashshaf", version: "1.0.0" },
        instructions: "Klasik Arapça metin aramasi. Once kashshaf_search ile ara, sonra kashshaf_page ile sayfayi ac. Sonuçları künyeyle (kitap_id, cilt, sayfa) aktar.",
      }});
    } else if (method === "tools/list") {
      send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
    } else if (method === "tools/call") {
      send({ jsonrpc: "2.0", id, result: await callTool(params && params.name, params && params.arguments) });
    } else if (method === "ping") {
      send({ jsonrpc: "2.0", id, result: {} });
    } else if (id !== undefined) {
      send({ jsonrpc: "2.0", id, error: { code: -32601, message: "method not found: " + method } });
    }
  } catch (e) {
    if (id !== undefined) send({ jsonrpc: "2.0", id, error: { code: -32603, message: String(e && e.message ? e.message : e) } });
  }
});

rl.on("close", () => process.exit(0));
