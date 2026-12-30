import { CatalogItem, MarketplaceStore } from "../types/fashion";

export const ALL_STORES: MarketplaceStore[] = [
  "Flipkart",
  "Meesho",
  "Myntra",
  "Ajio",
  "Amazon India",
  "H&M",
  "Zara",
  "Tata CLiQ",
];

export interface MarketplaceLink {
  store: MarketplaceStore;
  url: string;
}

export function safeHttpsUrl(raw?: string): string | null {
  if (!raw || typeof raw !== "string") return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function buildStoreSearchUrl(store: MarketplaceStore, query: string): string {
  const clean = query.trim() || "trending clothes";
  const encoded = encodeURIComponent(clean);
  const myntraSlug = clean
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, "")
    .trim()
    .replace(/\s+/g, "-");

  switch (store) {
    case "Flipkart":
      return `https://www.flipkart.com/search?q=${encoded}`;
    case "Meesho":
      return `https://www.meesho.com/search?q=${encoded}`;
    case "Myntra":
      return `https://www.myntra.com/${myntraSlug}`;
    case "Ajio":
      return `https://www.ajio.com/search/?text=${encoded}`;
    case "Amazon India":
      return `https://www.amazon.in/s?k=${encoded}`;
    case "H&M":
      return `https://www2.hm.com/en_in/search-results.html?q=${encoded}`;
    case "Zara":
      return `https://www.zara.com/in/en/search?searchTerm=${encoded}`;
    case "Tata CLiQ":
      return `https://www.tatacliq.com/search/?searchCategory=all&text=${encoded}`;
    default:
      return `https://www.flipkart.com/search?q=${encoded}`;
  }
}

export function getItemPrimaryStoreUrl(
  item: Pick<CatalogItem, "title" | "gender" | "sourceStore" | "sourceUrl">
): string {
  const direct = safeHttpsUrl(item.sourceUrl);
  if (direct) return direct;
  const query = `${item.gender !== "Unisex" ? item.gender + " " : ""}${item.title}`.trim();
  return buildStoreSearchUrl(item.sourceStore, query);
}

export function buildCompareLinks(
  item: Pick<CatalogItem, "title" | "gender" | "sourceStore">
): MarketplaceLink[] {
  const query = item.title
    .split(/\s+/)
    .slice(0, 6)
    .join(" ")
    .trim();
  const primaryPool: MarketplaceStore[] = [
    "Flipkart",
    "Meesho",
    "Myntra",
    "Ajio",
    "Amazon India",
  ];
  return primaryPool
    .filter((st) => st !== item.sourceStore)
    .slice(0, 3)
    .map((store) => ({
      store,
      url: buildStoreSearchUrl(store, query),
    }));
}
