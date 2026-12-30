import "dotenv/config";
import express, { Request, Response } from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const TEXT_MODEL = "gemini-helium";

const ALLOWED_SHOP_HOSTS = [
  "flipkart.com",
  "meesho.com",
  "myntra.com",
  "ajio.com",
  "amazon.in",
  "amzn.in",
  "hm.com",
  "zara.com",
  "tatacliq.com",
];

const ALLOWED_IMAGE_HOST_PATTERNS = [
  /(^|\.)flixcart\.com$/i,
  /(^|\.)flipkart\.com$/i,
  /(^|\.)meesho\.com$/i,
  /(^|\.)myntassets\.com$/i,
  /(^|\.)ajio\.com$/i,
  /(^|\.)media-amazon\.com$/i,
  /(^|\.)images-amazon\.com$/i,
  /(^|\.)ssl-images-amazon\.com$/i,
  /(^|\.)tatacliq\.com$/i,
  /(^|\.)hm\.com$/i,
  /(^|\.)zara\.net$/i,
  /(^|\.)zara\.com$/i,
];

const STORE_DOMAINS: Record<string, string> = {
  Flipkart: "site:flipkart.com",
  Meesho: "site:meesho.com",
  Myntra: "site:myntra.com",
  Ajio: "site:ajio.com",
  "Amazon India": "site:amazon.in",
  "H&M": "site:www2.hm.com/en_in",
  Zara: "site:zara.com/in",
  "Tata CLiQ": "site:tatacliq.com",
};

const feedCache = new Map<string, { ts: number; data: unknown }>();
const CACHE_TTL_MS = 10 * 60 * 1000;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { "User-Agent": "aistudio-build" },
    },
  });
}

function isSafeHttpsUrl(raw: string): boolean {
  try {
    const u = new URL(raw.trim());
    return u.protocol === "https:";
  } catch {
    return false;
  }
}

function isAllowedShopHost(raw: string): boolean {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "https:") return false;
    const host = u.hostname.toLowerCase();
    return ALLOWED_SHOP_HOSTS.some((d) => host === d || host.endsWith(`.${d}`));
  } catch {
    return false;
  }
}

function isAllowedImageHost(raw: string): boolean {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "https:") return false;
    return ALLOWED_IMAGE_HOST_PATTERNS.some((re) => re.test(u.hostname));
  } catch {
    return false;
  }
}

function detectStoreName(rawUrl: string): string {
  const lower = rawUrl.toLowerCase();
  if (lower.includes("flipkart.com")) return "Flipkart";
  if (lower.includes("meesho.com")) return "Meesho";
  if (lower.includes("myntra.com")) return "Myntra";
  if (lower.includes("ajio.com")) return "Ajio";
  if (lower.includes("amazon.in") || lower.includes("amzn.in")) return "Amazon India";
  if (lower.includes("hm.com")) return "H&M";
  if (lower.includes("zara.com")) return "Zara";
  if (lower.includes("tatacliq.com")) return "Tata CLiQ";
  return "Web";
}

function parseApiError(err: unknown): {
  status: number;
  message: string;
  code: string;
} {
  const errorObj = err as { status?: number; message?: string; code?: string } | undefined;
  const rawMessage = errorObj?.message || "Unexpected upstream error.";
  const lower = rawMessage.toLowerCase();
  let status =
    typeof errorObj?.status === "number" && errorObj.status >= 400 && errorObj.status < 600
      ? errorObj.status
      : 500;
  let code = errorObj?.code || "UPSTREAM_ERROR";
  let message = rawMessage;

  if (lower.includes("429") || lower.includes("resource_exhausted") || lower.includes("quota")) {
    status = 429;
    code = "RESOURCE_EXHAUSTED";
    message = "Live search quota exceeded on the current API key. Try again shortly or check Settings > Secrets.";
  } else if (lower.includes("403") || lower.includes("permission_denied")) {
    status = 403;
    code = "PERMISSION_DENIED";
    message = "The current API key lacks permission for this request. Check Settings > Secrets.";
  } else if (lower.includes("api_key_invalid") || lower.includes("invalid api key")) {
    status = 400;
    code = "API_KEY_INVALID";
    message = "The configured Gemini API key is invalid. Please check Settings > Secrets.";
  }

  return { status, message, code };
}

function inferCategoryAndGender(text: string): {
  category: string;
  gender: string;
} {
  const lower = text.toLowerCase();
  let category = "Tops & Shirts";
  if (
    lower.includes("kurta") ||
    lower.includes("kurti") ||
    lower.includes("saree") ||
    lower.includes("anarkali") ||
    lower.includes("ethnic") ||
    lower.includes("lehenga")
  ) {
    category = "Ethnic & Resort";
  } else if (
    lower.includes("blazer") ||
    lower.includes("coat") ||
    lower.includes("jacket") ||
    lower.includes("trench") ||
    lower.includes("shrug") ||
    lower.includes("bomber")
  ) {
    category = "Outerwear";
  } else if (
    lower.includes("dress") ||
    lower.includes("midi") ||
    lower.includes("maxi") ||
    lower.includes("gown") ||
    lower.includes("jumpsuit")
  ) {
    category = "Dresses";
  } else if (
    lower.includes("sweater") ||
    lower.includes("knit") ||
    lower.includes("cardigan") ||
    lower.includes("hoodie") ||
    lower.includes("sweatshirt") ||
    lower.includes("pullover")
  ) {
    category = "Knitwear";
  } else if (
    lower.includes("trouser") ||
    lower.includes("pant") ||
    lower.includes("palazzo") ||
    lower.includes("chino") ||
    lower.includes("jeans") ||
    lower.includes("jogger") ||
    lower.includes("skirt")
  ) {
    category = "Bottoms";
  }

  let gender = "Unisex";
  if (
    lower.includes("women") ||
    lower.includes("kurti") ||
    lower.includes("dress") ||
    lower.includes("saree") ||
    lower.includes("ladies") ||
    lower.includes("girls") ||
    lower.includes("lehenga")
  ) {
    gender = "Women";
  } else if (
    lower.includes("men's") ||
    lower.includes(" mens ") ||
    lower.includes("for men") ||
    lower.startsWith("men ")
  ) {
    gender = "Men";
  }

  return { category, gender };
}

function extractPriceInr(text: string): number | null {
  const match = text.match(/(?:₹|Rs\.?|INR)\s*([0-9][0-9,]{1,6})/i);
  if (!match) return null;
  const num = Number(match[1].replace(/,/g, ""));
  if (Number.isNaN(num) || num < 99 || num > 150000) return null;
  return Math.round(num);
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

function extractMetaTag(html: string, keys: string[]): string | null {
  for (const key of keys) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const patterns = [
      new RegExp(`<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']`, "i"),
      new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["']`, "i"),
    ];
    for (const re of patterns) {
      const m = html.match(re);
      if (m?.[1]) return decodeHtmlEntities(m[1]);
    }
  }
  return null;
}

async function fetchProductOgMetadata(pageUrl: string): Promise<{
  imageUrl: string | null;
  title: string | null;
  description: string | null;
  price: number | null;
}> {
  if (!isAllowedShopHost(pageUrl)) {
    return { imageUrl: null, title: null, description: null, price: null };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);
  try {
    const resp = await fetch(pageUrl, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; VerveAtelierBot/1.0; +https://verve-atelier.local)",
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "en-IN,en;q=0.9",
      },
    });
    if (!resp.ok) {
      return { imageUrl: null, title: null, description: null, price: null };
    }
    const contentType = resp.headers.get("content-type") || "";
    if (!contentType.includes("text/html")) {
      return { imageUrl: null, title: null, description: null, price: null };
    }
    const html = (await resp.text()).slice(0, 180_000);
    const rawImg = extractMetaTag(html, ["og:image:secure_url", "og:image", "twitter:image"]);
    const validImg = rawImg && isSafeHttpsUrl(rawImg) ? rawImg : null;
    const title = extractMetaTag(html, ["og:title", "twitter:title"]);
    const description = extractMetaTag(html, ["og:description", "description"]);
    const metaPrice = extractMetaTag(html, [
      "product:price:amount",
      "og:price:amount",
      "twitter:data1",
    ]);
    let price: number | null = null;
    if (metaPrice) {
      const numeric = Number(metaPrice.replace(/[^0-9.]/g, ""));
      if (!Number.isNaN(numeric) && numeric >= 99 && numeric <= 150000) {
        price = Math.round(numeric);
      }
    }
    if (!price && description) {
      price = extractPriceInr(description);
    }

    return {
      imageUrl: validImg && isAllowedImageHost(validImg) ? validImg : null,
      title,
      description,
      price,
    };
  } catch {
    return { imageUrl: null, title: null, description: null, price: null };
  } finally {
    clearTimeout(timeout);
  }
}

const app = express();
app.use(express.json({ limit: "4mb" }));

app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ ok: true, hasKey: Boolean(process.env.GEMINI_API_KEY?.trim()) });
});

// Safe proxy for verified shopping site product images (avoids hotlink blocking)
app.get("/api/image-proxy", async (req: Request, res: Response) => {
  const rawUrl = typeof req.query.url === "string" ? req.query.url : "";
  if (!rawUrl || !isAllowedImageHost(rawUrl)) {
    res.status(400).send("Disallowed or invalid image URL.");
    return;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const upstream = await fetch(rawUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; VerveAtelierBot/1.0)",
        Accept: "image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8",
      },
    });
    if (!upstream.ok) {
      res.status(502).send("Upstream image unavailable.");
      return;
    }
    const contentType = upstream.headers.get("content-type") || "image/jpeg";
    if (!contentType.startsWith("image/")) {
      res.status(415).send("Not an image.");
      return;
    }
    const buffer = Buffer.from(await upstream.arrayBuffer());
    res.setHeader("Content-Type", contentType);
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.send(buffer);
  } catch {
    res.status(502).send("Image fetch failed.");
  } finally {
    clearTimeout(timeout);
  }
});

app.post("/api/search-real-clothes", async (req: Request, res: Response) => {
  try {
    const { query, stores, maxPrice } = req.body ?? {};
    const cleanQuery =
      typeof query === "string" && query.trim()
        ? query.trim().slice(0, 140)
        : "trending cotton kurta shirt dress jeans jacket India";

    const requestedStores = Array.isArray(stores)
      ? stores.filter((s): s is string => typeof s === "string" && s in STORE_DOMAINS)
      : [];

    const cacheKey = JSON.stringify({
      q: cleanQuery.toLowerCase(),
      s: requestedStores.sort(),
      m: typeof maxPrice === "number" ? Math.round(maxPrice) : null,
    });
    const hit = feedCache.get(cacheKey);
    if (hit && Date.now() - hit.ts < CACHE_TTL_MS) {
      res.json(hit.data);
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: "GEMINI_API_KEY is not configured. Please check Settings > Secrets.",
        code: "MISSING_API_KEY",
      });
      return;
    }

    const storeFilter =
      requestedStores.length > 0
        ? `(${requestedStores.map((s) => STORE_DOMAINS[s]).join(" OR ")})`
        : `(${Object.values(STORE_DOMAINS).slice(0, 6).join(" OR ")})`;

    const priceHint =
      typeof maxPrice === "number" && maxPrice > 0 && maxPrice < 10000
        ? ` under ₹${Math.round(maxPrice)}`
        : "";

    const prompt = `Search real live Indian fashion shopping websites ${storeFilter} for real clothing product listings matching "${cleanQuery}"${priceHint}. Include diverse stores (Flipkart, Meesho, Myntra, Ajio, Amazon India, H&M, Zara, Tata CLiQ). Return a clear bullet list containing each real item's exact title, store name, and exact price in ₹ if shown in search results.`;

    const interaction = await ai.interactions.create({
      model: TEXT_MODEL,
      input: prompt,
      tools: [{ type: "google_search" }],
      store: false,
    });

    const summaryText = interaction.output_text?.trim() || "";

    const sourcesByUrl = new Map<string, { url: string; title: string; store: string }>();
    for (const step of interaction.steps ?? []) {
      if (step.type === "model_output") {
        for (const block of step.content ?? []) {
          if (block.type === "text" && Array.isArray(block.annotations)) {
            for (const ann of block.annotations) {
              if (ann.type === "url_citation" && ann.url && isSafeHttpsUrl(ann.url)) {
                const cleanUrl = ann.url.trim();
                const store = detectStoreName(cleanUrl);
                if (store !== "Web" && !sourcesByUrl.has(cleanUrl)) {
                  sourcesByUrl.set(cleanUrl, {
                    url: cleanUrl,
                    title: (ann.title || cleanQuery).trim(),
                    store,
                  });
                }
              }
            }
          }
        }
      }
    }

    const sources = Array.from(sourcesByUrl.values()).slice(0, 12);
    const summaryLines = summaryText
      .split(/\n+/)
      .map((l) => l.replace(/^[-*•\d.]+\s*/, "").trim())
      .filter((l) => l.length > 8);

    // Try fetching real OpenGraph product photos & prices in parallel (best-effort, fast timeout)
    const ogResults = await Promise.all(
      sources.map((src) => fetchProductOgMetadata(src.url))
    );

    const listings = sources.map((src, idx) => {
      const og = ogResults[idx];
      const storeLower = src.store.toLowerCase();
      const titleWords = src.title
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length > 3)
        .slice(0, 4);

      const matchedLine =
        summaryLines.find((line) => {
          const ll = line.toLowerCase();
          return ll.includes(storeLower) && titleWords.some((w) => ll.includes(w));
        }) ||
        summaryLines.find((line) => line.toLowerCase().includes(storeLower)) ||
        "";

      const rawTitle = (og.title || src.title)
        .replace(/\s*[-|–]\s*(Flipkart|Meesho|Myntra|Ajio|Amazon\.in|H&M|Zara|Tata CLiQ).*$/i, "")
        .replace(/^Buy\s+/i, "")
        .trim()
        .slice(0, 100);

      const combinedText = `${rawTitle} ${og.description || ""} ${matchedLine}`;
      const inferred = inferCategoryAndGender(combinedText);
      const price = og.price ?? extractPriceInr(combinedText);

      return {
        id: `real-${Date.now()}-${idx}`,
        title: rawTitle || `${src.store} Listing`,
        price,
        category: inferred.category,
        gender: inferred.gender,
        description:
          (og.description || matchedLine).slice(0, 180) ||
          `Real listing from ${src.store}.`,
        sourceStore: src.store,
        sourceUrl: src.url,
        imageUrl: og.imageUrl
          ? `/api/image-proxy?url=${encodeURIComponent(og.imageUrl)}`
          : null,
        isLiveResult: true,
      };
    });

    const payload = {
      query: cleanQuery,
      summary: summaryText,
      listings,
      sources,
    };

    if (listings.length > 0) {
      feedCache.set(cacheKey, { ts: Date.now(), data: payload });
    }

    res.json(payload);
  } catch (err) {
    const parsed = parseApiError(err);
    const { query, stores } = req.body ?? {};
    const cleanQuery =
      typeof query === "string" && query.trim()
        ? query.trim().slice(0, 140)
        : "trending clothes";
    const displayLabel =
      cleanQuery === "trending cotton kurta shirt dress jeans jacket India"
        ? "Trending Fashion"
        : cleanQuery;
    const storeEntries: Array<{ store: string; url: string; desc: string }> = [
      {
        store: "Flipkart",
        url: `https://www.flipkart.com/search?q=${encodeURIComponent(cleanQuery)}`,
        desc: `Open live "${displayLabel}" listings directly on Flipkart.`,
      },
      {
        store: "Meesho",
        url: `https://www.meesho.com/search?q=${encodeURIComponent(cleanQuery)}`,
        desc: `Open affordable live "${displayLabel}" listings directly on Meesho.`,
      },
      {
        store: "Myntra",
        url: `https://www.myntra.com/${encodeURIComponent(
          cleanQuery
            .toLowerCase()
            .replace(/[^a-z0-9\s]+/g, "")
            .trim()
            .replace(/\s+/g, "-")
        )}`,
        desc: `Browse verified "${displayLabel}" fashion styles on Myntra.`,
      },
      {
        store: "Ajio",
        url: `https://www.ajio.com/search/?text=${encodeURIComponent(cleanQuery)}`,
        desc: `Explore curated "${displayLabel}" listings live on Ajio.`,
      },
      {
        store: "Amazon India",
        url: `https://www.amazon.in/s?k=${encodeURIComponent(cleanQuery)}`,
        desc: `Compare real "${displayLabel}" prices and reviews on Amazon India.`,
      },
      {
        store: "H&M",
        url: `https://www2.hm.com/en_in/search-results.html?q=${encodeURIComponent(cleanQuery)}`,
        desc: `Browse current "${displayLabel}" arrivals directly on H&M India.`,
      },
      {
        store: "Zara",
        url: `https://www.zara.com/in/en/search?searchTerm=${encodeURIComponent(cleanQuery)}`,
        desc: `View seasonal "${displayLabel}" styles directly on Zara India.`,
      },
      {
        store: "Tata CLiQ",
        url: `https://www.tatacliq.com/search/?searchCategory=all&text=${encodeURIComponent(cleanQuery)}`,
        desc: `Shop authentic brand "${displayLabel}" listings on Tata CLiQ.`,
      },
    ];

    const requestedSet =
      Array.isArray(stores) && stores.length > 0
        ? new Set(stores.filter((s): s is string => typeof s === "string"))
        : null;

    const inferred = inferCategoryAndGender(cleanQuery);
    const directoryListings = storeEntries
      .filter((e) => !requestedSet || requestedSet.has(e.store))
      .map((e, idx) => ({
        id: `dir-${e.store.toLowerCase().replace(/[^a-z0-9]/g, "")}-${idx}`,
        title: `${displayLabel} on ${e.store}`,
        price: null,
        category: inferred.category,
        gender: inferred.gender,
        description: e.desc,
        sourceStore: e.store,
        sourceUrl: e.url,
        imageUrl: null,
        isLiveResult: false,
      }));

    res.status(200).json({
      query: cleanQuery,
      source: "directory",
      notice: parsed.message,
      listings: directoryListings,
      sources: directoryListings.map((d) => ({
        url: d.sourceUrl,
        title: d.title,
        store: d.sourceStore,
      })),
    });
  }
});

app.post("/api/import-real-link", async (req: Request, res: Response) => {
  try {
    const { url } = req.body ?? {};
    if (typeof url !== "string" || !isSafeHttpsUrl(url)) {
      res.status(400).json({
        error: "Please paste a valid https:// product link from Flipkart, Meesho, Myntra, Ajio, Amazon India, H&M, Zara, or Tata CLiQ.",
        code: "INVALID_URL",
      });
      return;
    }

    const cleanUrl = url.trim();
    const storeName = detectStoreName(cleanUrl);
    const og = await fetchProductOgMetadata(cleanUrl);

    if (og.title) {
      const cleanTitle = og.title
        .replace(/\s*[-|–]\s*(Flipkart|Meesho|Myntra|Ajio|Amazon\.in|H&M|Zara|Tata CLiQ).*$/i, "")
        .replace(/^Buy\s+/i, "")
        .trim()
        .slice(0, 100);
      const inferred = inferCategoryAndGender(`${cleanTitle} ${og.description || ""}`);
      res.json({
        item: {
          id: `real-link-${Date.now()}`,
          title: cleanTitle,
          price: og.price,
          category: inferred.category,
          gender: inferred.gender,
          description: (og.description || `Imported from ${storeName}.`).slice(0, 300),
          sourceStore: storeName,
          sourceUrl: cleanUrl,
          imageUrl: og.imageUrl
            ? `/api/image-proxy?url=${encodeURIComponent(og.imageUrl)}`
            : null,
          isLiveResult: true,
        },
      });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: "Could not read that page directly and GEMINI_API_KEY is not configured.",
        code: "MISSING_API_KEY",
      });
      return;
    }

    const interaction = await ai.interactions.create({
      model: TEXT_MODEL,
      input: `Extract real product details from ${cleanUrl} as JSON: title, price (number in INR or null if unavailable), category (Outerwear, Dresses, Tops & Shirts, Knitwear, Bottoms, or Ethnic & Resort), gender (Women, Men, or Unisex), description.`,
      tools: [{ type: "url_context" }],
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            title: { type: "string" },
            price: { type: "number" },
            category: {
              type: "string",
              enum: [
                "Outerwear",
                "Dresses",
                "Tops & Shirts",
                "Knitwear",
                "Bottoms",
                "Ethnic & Resort",
              ],
            },
            gender: { type: "string", enum: ["Women", "Men", "Unisex"] },
            description: { type: "string" },
          },
          required: ["title", "category", "gender", "description"],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({
        error: "Could not read product details from that link. Try searching for the item name instead.",
        code: "EMPTY_URL_CONTEXT",
      });
      return;
    }

    const parsed = JSON.parse(rawText);
    const inferred = inferCategoryAndGender(`${parsed.title || ""} ${parsed.description || ""}`);
    const parsedPrice =
      typeof parsed.price === "number" && parsed.price >= 99 && parsed.price <= 150000
        ? Math.round(parsed.price)
        : null;

    res.json({
      item: {
        id: `real-link-${Date.now()}`,
        title: String(parsed.title || `${storeName} Product`).slice(0, 100),
        price: parsedPrice,
        category: parsed.category || inferred.category,
        gender: parsed.gender || inferred.gender,
        description: String(parsed.description || `Imported from ${storeName}.`).slice(0, 300),
        sourceStore: storeName,
        sourceUrl: cleanUrl,
        imageUrl: null,
        isLiveResult: true,
      },
    });
  } catch (err) {
    const parsed = parseApiError(err);
    res.status(parsed.status).json({
      error: parsed.message,
      code: parsed.code,
    });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === "production";

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Verve Atelier live multi-store hub running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
