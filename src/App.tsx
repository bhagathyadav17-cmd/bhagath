import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, ExternalLink, Loader2, RefreshCw, Search, X } from "lucide-react";
import {
  BagItem,
  CatalogItem,
  Category,
  ClothingSize,
  FitProfile,
  Gender,
  MarketplaceStore,
  SortOption,
} from "./types/fashion";
import {
  calculateRecommendedSize,
  formatInr,
  isItemSuitableForProfile,
} from "./utils/fitMatcher";
import { ALL_STORES, buildStoreSearchUrl } from "./utils/marketplaceLinks";
import { Header } from "./components/Header";
import {
  FilterSidebar,
  MAX_BOUND,
  MIN_BOUND,
} from "./components/FilterSidebar";
import { ProductCard } from "./components/ProductCard";
import { FitProfileModal } from "./components/FitProfileModal";
import { ImportLinkModal } from "./components/ImportLinkModal";
import { ShoppingBagDrawer } from "./components/ShoppingBagDrawer";

const FIT_PROFILE_STORAGE_KEY = "verve-atelier-fit-profile-v1";
const BAG_STORAGE_KEY = "verve-atelier-real-bag-v2";
const IMPORTED_STORAGE_KEY = "verve-atelier-real-imports-v2";

const DEFAULT_FIT_PROFILE: FitProfile = {
  gender: "Women",
  heightCm: 168,
  weightKg: 60,
  bodyShape: "Regular",
};

const DEFAULT_FEED_QUERY = "trending cotton kurta shirt dress jeans jacket India";

const QUICK_SEARCHES = [
  "cotton kurti under 800",
  "oversized shirt men",
  "party midi dress",
  "wide leg trousers",
  "denim jacket",
  "linen blazer",
];

function loadInitialProfile(): FitProfile {
  try {
    const raw = localStorage.getItem(FIT_PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_FIT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<FitProfile>;
    if (
      typeof parsed.heightCm === "number" &&
      typeof parsed.weightKg === "number" &&
      parsed.gender &&
      parsed.bodyShape
    ) {
      return {
        gender: parsed.gender,
        heightCm: parsed.heightCm,
        weightKg: parsed.weightKg,
        bodyShape: parsed.bodyShape,
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return DEFAULT_FIT_PROFILE;
}

function loadInitialBag(): BagItem[] {
  try {
    const raw = localStorage.getItem(BAG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadImportedItems(): CatalogItem[] {
  try {
    const raw = localStorage.getItem(IMPORTED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [importedItems, setImportedItems] = useState<CatalogItem[]>(loadImportedItems);
  const [liveItems, setLiveItems] = useState<CatalogItem[]>([]);
  const [activeQueryLabel, setActiveQueryLabel] = useState<string>("Trending Across All Stores");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(true);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Filters
  const [minPrice, setMinPrice] = useState<number>(MIN_BOUND);
  const [maxPrice, setMaxPrice] = useState<number>(MAX_BOUND);
  const [selectedStores, setSelectedStores] = useState<MarketplaceStore[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<Category[]>([]);
  const [selectedGender, setSelectedGender] = useState<Gender | "All">("All");
  const [onlySuitable, setOnlySuitable] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<SortOption>("featured");
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);

  // Fit Profile & Unified Bag
  const [fitProfile, setFitProfile] = useState<FitProfile>(loadInitialProfile);
  const [bag, setBag] = useState<BagItem[]>(loadInitialBag);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  // Modals / Drawers
  const [isFitModalOpen, setIsFitModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isBagOpen, setIsBagOpen] = useState(false);

  const initialLoadRef = useRef(false);

  useEffect(() => {
    try {
      localStorage.setItem(FIT_PROFILE_STORAGE_KEY, JSON.stringify(fitProfile));
    } catch {
      // Ignore storage write errors
    }
  }, [fitProfile]);

  useEffect(() => {
    try {
      localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(bag));
    } catch {
      // Ignore storage write errors
    }
  }, [bag]);

  useEffect(() => {
    try {
      localStorage.setItem(IMPORTED_STORAGE_KEY, JSON.stringify(importedItems));
    } catch {
      // Ignore storage write errors
    }
  }, [importedItems]);

  const fetchRealClothes = useCallback(
    async (queryToRun: string, storesOverride?: MarketplaceStore[], label?: string) => {
      setIsSearching(true);
      setSearchError(null);

      try {
        const res = await fetch("/api/search-real-clothes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: queryToRun,
            stores:
              storesOverride && storesOverride.length > 0
                ? storesOverride
                : undefined,
            maxPrice: maxPrice < MAX_BOUND ? maxPrice : undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || "Could not load live listings right now.");
        }
        const nextListings = Array.isArray(data.listings)
          ? (data.listings as CatalogItem[])
          : [];
        setLiveItems(nextListings);
        setActiveQueryLabel(label || queryToRun);
        if (typeof data.notice === "string" && data.notice.trim()) {
          setSearchError(
            `${data.notice} Showing direct links across real shopping websites for your search — click any store card to view live photos and prices, or paste a product link above.`
          );
        } else if (nextListings.length === 0) {
          setSearchError(
            `No direct live product pages were returned for "${queryToRun}". Try another search or use the direct store links above.`
          );
        }
      } catch (err) {
        setSearchError(
          err instanceof Error
            ? err.message
            : "Could not load live listings right now."
        );
      } finally {
        setIsSearching(false);
      }
    },
    [maxPrice]
  );

  // Automatically load REAL clothes from live shopping sites on startup
  useEffect(() => {
    if (initialLoadRef.current) return;
    initialLoadRef.current = true;
    void fetchRealClothes(DEFAULT_FEED_QUERY, undefined, "Trending Across All Stores");
  }, [fetchRealClothes]);

  const activeCatalog = useMemo(
    () => [...importedItems, ...liveItems],
    [importedItems, liveItems]
  );

  const handleImportItem = (newItem: CatalogItem) => {
    setImportedItems((prev) => [newItem, ...prev]);
    if (newItem.price !== null && newItem.price < minPrice) setMinPrice(MIN_BOUND);
    if (newItem.price !== null && newItem.price > maxPrice) setMaxPrice(MAX_BOUND);
    setSelectedStores([]);
    setSelectedGender("All");
    setSelectedCategories([]);
  };

  const baseRecommendedSize = useMemo(
    () => calculateRecommendedSize(fitProfile),
    [fitProfile]
  );

  const isPriceFilterActive = minPrice > MIN_BOUND || maxPrice < MAX_BOUND;

  const storeCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const store of ALL_STORES) counts[store] = 0;
    for (const item of activeCatalog) {
      counts[item.sourceStore] = (counts[item.sourceStore] || 0) + 1;
    }
    return counts;
  }, [activeCatalog]);

  const categoryCounts = useMemo(() => {
    const counts = {
      Outerwear: 0,
      Dresses: 0,
      "Tops & Shirts": 0,
      Knitwear: 0,
      Bottoms: 0,
      "Ethnic & Resort": 0,
    } as Record<Category, number>;

    for (const item of activeCatalog) {
      const withinPrice =
        item.price === null
          ? !isPriceFilterActive
          : item.price >= minPrice && item.price <= maxPrice;
      const matchesStore =
        selectedStores.length === 0 || selectedStores.includes(item.sourceStore);
      const matchesGender =
        selectedGender === "All" || item.gender === selectedGender;
      const matchesFit =
        !onlySuitable || isItemSuitableForProfile(item, fitProfile);

      if (withinPrice && matchesStore && matchesGender && matchesFit) {
        counts[item.category] = (counts[item.category] || 0) + 1;
      }
    }
    return counts;
  }, [
    activeCatalog,
    minPrice,
    maxPrice,
    isPriceFilterActive,
    selectedStores,
    selectedGender,
    onlySuitable,
    fitProfile,
  ]);

  const filteredCatalog = useMemo(() => {
    const filtered = activeCatalog.filter((item) => {
      if (item.price !== null) {
        if (item.price < minPrice || item.price > maxPrice) return false;
      } else if (isPriceFilterActive) {
        return false;
      }

      if (
        selectedStores.length > 0 &&
        !selectedStores.includes(item.sourceStore)
      ) {
        return false;
      }
      if (selectedGender !== "All" && item.gender !== selectedGender) {
        return false;
      }
      if (
        selectedCategories.length > 0 &&
        !selectedCategories.includes(item.category)
      ) {
        return false;
      }
      if (onlySuitable && !isItemSuitableForProfile(item, fitProfile)) {
        return false;
      }
      return true;
    });

    if (sortBy === "price-asc") {
      return [...filtered].sort(
        (a, b) => (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER)
      );
    }
    if (sortBy === "price-desc") {
      return [...filtered].sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    }
    return filtered;
  }, [
    activeCatalog,
    minPrice,
    maxPrice,
    isPriceFilterActive,
    selectedStores,
    selectedGender,
    selectedCategories,
    onlySuitable,
    fitProfile,
    sortBy,
  ]);

  const bagCount = useMemo(
    () => bag.reduce((sum, entry) => sum + entry.quantity, 0),
    [bag]
  );

  const handleToggleStore = (store: MarketplaceStore) => {
    setSelectedStores((prev) =>
      prev.includes(store) ? prev.filter((s) => s !== store) : [...prev, store]
    );
  };

  const handleToggleCategory = (category: Category) => {
    setSelectedCategories((prev) =>
      prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category]
    );
  };

  const handleResetFilters = () => {
    setMinPrice(MIN_BOUND);
    setMaxPrice(MAX_BOUND);
    setSelectedStores([]);
    setSelectedCategories([]);
    setSelectedGender("All");
    setOnlySuitable(false);
    setSortBy("featured");
  };

  const handleAddToBag = (item: CatalogItem, size: ClothingSize) => {
    const key = `${item.id}::${size}`;
    setBag((prev) => {
      const existing = prev.find((e) => e.key === key);
      if (existing) {
        return prev.map((e) =>
          e.key === key ? { ...e, quantity: e.quantity + 1 } : e
        );
      }
      return [...prev, { key, item, size, quantity: 1 }];
    });

    setJustAddedId(item.id);
    window.setTimeout(() => {
      setJustAddedId((curr) => (curr === item.id ? null : curr));
    }, 1100);
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setBag((prev) =>
      prev
        .map((e) => (e.key === key ? { ...e, quantity: e.quantity + delta } : e))
        .filter((e) => e.quantity > 0)
    );
  };

  const handleUpdateSize = (key: string, nextSize: ClothingSize) => {
    setBag((prev) => {
      const target = prev.find((e) => e.key === key);
      if (!target) return prev;
      const newKey = `${target.item.id}::${nextSize}`;
      if (newKey === key) return prev;
      const alreadyExists = prev.find((e) => e.key === newKey);
      if (alreadyExists) {
        return prev
          .filter((e) => e.key !== key)
          .map((e) =>
            e.key === newKey
              ? { ...e, quantity: e.quantity + target.quantity }
              : e
          );
      }
      return prev.map((e) =>
        e.key === key ? { ...e, key: newKey, size: nextSize } : e
      );
    });
  };

  const handleRemoveFromBag = (key: string) => {
    setBag((prev) => prev.filter((e) => e.key !== key));
  };

  const quickLaunchQuery = searchQuery.trim() || "trending fashion clothes";

  return (
    <div id="top" className="min-h-screen bg-[#F9FAFB] text-[#111827]">
      <Header
        activeGender={selectedGender}
        onSelectGender={setSelectedGender}
        recommendedBaseSize={baseRecommendedSize}
        onOpenFitProfile={() => setIsFitModalOpen(true)}
        onOpenImportLink={() => setIsImportModalOpen(true)}
        shortlistCount={bagCount}
        onOpenShortlist={() => setIsBagOpen(true)}
        onOpenMobileFilters={() => setIsMobileFiltersOpen(true)}
      />

      <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
        {/* Unified Live Store Search Hub */}
        <section className="mb-8 rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6">
          <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111827] sm:text-4xl">
                All Shopping Sites, One Place
              </h1>
              <p className="mt-1 text-sm text-[#4B5563]">
                Live real clothing listings from Flipkart, Meesho, Myntra, Ajio, Amazon India, H&amp;M, Zara, and Tata CLiQ — zero generated mock clothes.
              </p>
            </div>
            <button
              type="button"
              disabled={isSearching}
              onClick={() =>
                void fetchRealClothes(
                  searchQuery.trim() || DEFAULT_FEED_QUERY,
                  selectedStores,
                  searchQuery.trim() || "Trending Across All Stores"
                )
              }
              className="inline-flex h-9 shrink-0 items-center gap-1.5 self-start whitespace-nowrap rounded-lg border border-[#D1D5DB] px-3 text-xs font-medium text-[#374151] hover:bg-[#F3F4F6] disabled:opacity-60 md:self-auto"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isSearching ? "animate-spin" : ""}`} />
              Refresh Live Feed
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const q = searchQuery.trim() || DEFAULT_FEED_QUERY;
              void fetchRealClothes(q, selectedStores, searchQuery.trim() || "Trending Across All Stores");
            }}
            className="mt-4 flex flex-col gap-2.5 sm:flex-row"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search real clothes (e.g. cotton kurti under 800, oversized shirt, linen blazer)…"
                className="h-12 w-full rounded-xl border border-[#D1D5DB] bg-[#F9FAFB] pl-10 pr-4 text-sm text-[#111827] outline-none transition-colors focus:border-[#059669] focus:bg-white focus:ring-2 focus:ring-[#059669]/15"
              />
            </div>
            <button
              type="submit"
              disabled={isSearching}
              className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#059669] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#047857] disabled:opacity-60"
            >
              {isSearching ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading Live…
                </>
              ) : (
                <>
                  <Search className="h-4 w-4" />
                  Search All Stores
                </>
              )}
            </button>
          </form>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#F3F4F6] pt-3.5 text-xs text-[#6B7280]">
            <span>Open live store directly:</span>
            {ALL_STORES.map((store) => (
              <a
                key={store}
                href={buildStoreSearchUrl(store, quickLaunchQuery)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#111827] transition-colors hover:text-[#059669] hover:underline"
              >
                {store}
                <ExternalLink className="h-3 w-3 text-[#9CA3AF]" />
              </a>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {QUICK_SEARCHES.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setSearchQuery(preset);
                  void fetchRealClothes(preset, selectedStores, preset);
                }}
                className="rounded-lg bg-[#F3F4F6] px-2.5 py-1 text-xs font-medium text-[#374151] transition-colors hover:bg-[#ECFDF5] hover:text-[#059669]"
              >
                {preset}
              </button>
            ))}
          </div>
        </section>

        {searchError && (
          <div
            role="status"
            className="mb-6 flex items-start justify-between gap-3 rounded-xl border border-[#FCD34D]/60 bg-[#FFFBEB] px-4 py-3 text-xs text-[#92400E]"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
              <p className="leading-relaxed">{searchError}</p>
            </div>
            <button
              type="button"
              onClick={() => setSearchError(null)}
              aria-label="Dismiss notice"
              className="text-[#92400E] hover:text-[#78350F]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="flex items-start gap-8">
          <FilterSidebar
            minPrice={minPrice}
            maxPrice={maxPrice}
            onChangeMinPrice={setMinPrice}
            onChangeMaxPrice={setMaxPrice}
            selectedStores={selectedStores}
            onToggleStore={handleToggleStore}
            storeCounts={storeCounts}
            selectedCategories={selectedCategories}
            onToggleCategory={handleToggleCategory}
            categoryCounts={categoryCounts}
            selectedGender={selectedGender}
            onSelectGender={setSelectedGender}
            onlySuitable={onlySuitable}
            onToggleOnlySuitable={() => setOnlySuitable((v) => !v)}
            fitProfile={fitProfile}
            baseRecommendedSize={baseRecommendedSize}
            onOpenFitProfile={() => setIsFitModalOpen(true)}
            onResetFilters={handleResetFilters}
            totalCatalogCount={activeCatalog.length}
            filteredCount={filteredCatalog.length}
            isMobileOpen={isMobileFiltersOpen}
            onCloseMobile={() => setIsMobileFiltersOpen(false)}
          />

          <section aria-label="Live clothing listings" className="min-w-0 flex-1">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-[#6B7280] tabular-nums">
                <strong className="text-[#111827]">{activeQueryLabel}</strong>
                <span aria-hidden="true"> · </span>
                <span>{filteredCatalog.length} real listings</span>
                {isPriceFilterActive && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span>{formatInr(minPrice)}–{formatInr(maxPrice)}</span>
                  </>
                )}
              </div>

              <label className="flex items-center gap-2 text-xs text-[#6B7280]">
                <span>Sort:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="h-9 rounded-lg border border-[#D1D5DB] bg-white px-2.5 text-xs font-medium text-[#111827] outline-none focus:border-[#059669]"
                >
                  <option value="featured">Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                </select>
              </label>
            </div>

            {isSearching ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[0, 1, 2, 3, 4, 5].map((k) => (
                  <div
                    key={k}
                    className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white"
                  >
                    <div className="skeleton-shimmer aspect-[3/4] w-full" />
                    <div className="space-y-2.5 p-4">
                      <div className="skeleton-shimmer h-3 w-1/2 rounded" />
                      <div className="skeleton-shimmer h-4 w-5/6 rounded" />
                      <div className="skeleton-shimmer h-4 w-1/3 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredCatalog.length === 0 ? (
              <div className="flex min-h-[380px] flex-col items-center justify-center rounded-xl border border-[#E5E7EB] bg-white px-6 text-center">
                <p className="font-display text-2xl font-semibold text-[#111827]">
                  No live listings match these filters
                </p>
                <p className="mt-2 max-w-sm text-sm text-[#6B7280]">
                  Reset filters or search for a specific outfit across Flipkart, Meesho, Myntra, Ajio, and more.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-5 h-10 rounded-lg bg-[#059669] px-5 text-sm font-semibold text-white hover:bg-[#047857]"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filteredCatalog.map((item) => {
                  const recSize = calculateRecommendedSize(fitProfile, item);
                  const suitable = isItemSuitableForProfile(item, fitProfile);

                  return (
                    <ProductCard
                      key={item.id}
                      item={item}
                      recommendedSize={recSize}
                      isSuitable={suitable}
                      onAddToBag={handleAddToBag}
                      justAdded={justAddedId === item.id}
                    />
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>

      <footer className="mt-16 border-t border-[#E5E7EB] bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-[#6B7280] sm:flex-row sm:px-6 lg:px-8">
          <span className="font-display text-base font-semibold text-[#111827]">
            Verve Atelier
          </span>
          <span>
            Flipkart · Meesho · Myntra · Ajio · Amazon India · H&amp;M · Zara · Tata CLiQ — unified in one shopping hub
          </span>
        </div>
      </footer>

      <FitProfileModal
        isOpen={isFitModalOpen}
        profile={fitProfile}
        onSave={(next) => setFitProfile(next)}
        onClose={() => setIsFitModalOpen(false)}
      />

      <ImportLinkModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImportItem={handleImportItem}
      />

      <ShoppingBagDrawer
        isOpen={isBagOpen}
        items={bag}
        onClose={() => setIsBagOpen(false)}
        onUpdateQty={handleUpdateQty}
        onUpdateSize={handleUpdateSize}
        onRemove={handleRemoveFromBag}
        onClearBag={() => setBag([])}
      />
    </div>
  );
}
