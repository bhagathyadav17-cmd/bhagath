import { RotateCcw, SlidersHorizontal, UserCheck, X } from "lucide-react";
import {
  Category,
  ClothingSize,
  FitProfile,
  Gender,
  MarketplaceStore,
} from "../types/fashion";
import { formatInr } from "../utils/fitMatcher";
import { ALL_STORES } from "../utils/marketplaceLinks";

export const MIN_BOUND = 200;
export const MAX_BOUND = 10000;
const STEP = 100;

interface FilterSidebarProps {
  minPrice: number;
  maxPrice: number;
  onChangeMinPrice: (val: number) => void;
  onChangeMaxPrice: (val: number) => void;
  selectedStores: MarketplaceStore[];
  onToggleStore: (store: MarketplaceStore) => void;
  storeCounts: Record<string, number>;
  selectedCategories: Category[];
  onToggleCategory: (category: Category) => void;
  categoryCounts: Record<Category, number>;
  selectedGender: Gender | "All";
  onSelectGender: (gender: Gender | "All") => void;
  onlySuitable: boolean;
  onToggleOnlySuitable: () => void;
  fitProfile: FitProfile;
  baseRecommendedSize: ClothingSize;
  onOpenFitProfile: () => void;
  onResetFilters: () => void;
  totalCatalogCount: number;
  filteredCount: number;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

const ALL_CATEGORIES: Category[] = [
  "Outerwear",
  "Dresses",
  "Tops & Shirts",
  "Knitwear",
  "Bottoms",
  "Ethnic & Resort",
];

const GENDERS: Array<Gender | "All"> = ["All", "Women", "Men", "Unisex"];

export function FilterSidebar({
  minPrice,
  maxPrice,
  onChangeMinPrice,
  onChangeMaxPrice,
  selectedStores,
  onToggleStore,
  storeCounts,
  selectedCategories,
  onToggleCategory,
  categoryCounts,
  selectedGender,
  onSelectGender,
  onlySuitable,
  onToggleOnlySuitable,
  fitProfile,
  baseRecommendedSize,
  onOpenFitProfile,
  onResetFilters,
  totalCatalogCount,
  filteredCount,
  isMobileOpen,
  onCloseMobile,
}: FilterSidebarProps) {
  const minPercent = ((minPrice - MIN_BOUND) / (MAX_BOUND - MIN_BOUND)) * 100;
  const maxPercent = ((maxPrice - MIN_BOUND) / (MAX_BOUND - MIN_BOUND)) * 100;

  const handleMinInputChange = (raw: string) => {
    const parsed = Number(raw);
    if (Number.isNaN(parsed)) return;
    const clamped = Math.max(MIN_BOUND, Math.min(parsed, maxPrice - STEP));
    onChangeMinPrice(clamped);
  };

  const handleMaxInputChange = (raw: string) => {
    const parsed = Number(raw);
    if (Number.isNaN(parsed)) return;
    const clamped = Math.min(MAX_BOUND, Math.max(parsed, minPrice + STEP));
    onChangeMaxPrice(clamped);
  };

  const content = (
    <div className="flex h-full flex-col gap-6">
      {/* Sidebar Heading */}
      <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#111827]">
          <SlidersHorizontal className="h-4 w-4 text-[#059669]" />
          <span>Filters</span>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#6B7280] transition-colors hover:text-[#111827]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] lg:hidden"
            aria-label="Close filters"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 1. Multi-Store Filter */}
      <section aria-labelledby="store-filter-heading" className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 id="store-filter-heading" className="text-sm font-semibold text-[#111827]">
            Shopping Sites
          </h3>
          {selectedStores.length > 0 && (
            <span className="tabular-nums text-xs font-medium text-[#059669]">
              {selectedStores.length} selected
            </span>
          )}
        </div>
        <div className="space-y-1">
          {ALL_STORES.map((store) => {
            const checked = selectedStores.includes(store);
            const count = storeCounts[store] || 0;
            return (
              <button
                key={store}
                type="button"
                onClick={() => onToggleStore(store)}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors ${
                  checked
                    ? "bg-[#ECFDF5] font-medium text-[#059669]"
                    : "text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]"
                }`}
              >
                <span className="flex items-center gap-2">
                  <span
                    className={`h-3.5 w-3.5 rounded border ${
                      checked
                        ? "border-[#059669] bg-[#059669]"
                        : "border-[#D1D5DB] bg-white"
                    }`}
                  />
                  {store}
                </span>
                <span className="tabular-nums text-xs text-[#6B7280]">{count}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Strict Price Range Filter */}
      <section
        aria-labelledby="price-filter-heading"
        className="space-y-3.5 border-t border-[#E5E7EB] pt-5"
      >
        <div className="flex items-baseline justify-between">
          <h3 id="price-filter-heading" className="text-sm font-semibold text-[#111827]">
            Price Range
          </h3>
          <span className="tabular-nums text-xs font-medium text-[#059669]">
            {formatInr(minPrice)} – {formatInr(maxPrice)}
          </span>
        </div>

        <div className="relative h-6 w-full py-2">
          <div className="relative h-1.5 w-full rounded-full bg-[#E5E7EB]">
            <div
              className="absolute top-0 h-full rounded-full bg-[#059669]"
              style={{
                left: `${Math.max(0, Math.min(100, minPercent))}%`,
                width: `${Math.max(0, Math.min(100, maxPercent - minPercent))}%`,
              }}
            />
          </div>
          <input
            type="range"
            min={MIN_BOUND}
            max={MAX_BOUND}
            step={STEP}
            value={minPrice}
            aria-label="Minimum price in rupees"
            onChange={(e) => {
              const next = Number(e.target.value);
              onChangeMinPrice(Math.min(next, maxPrice - STEP));
            }}
            className="dual-range-input"
          />
          <input
            type="range"
            min={MIN_BOUND}
            max={MAX_BOUND}
            step={STEP}
            value={maxPrice}
            aria-label="Maximum price in rupees"
            onChange={(e) => {
              const next = Number(e.target.value);
              onChangeMaxPrice(Math.max(next, minPrice + STEP));
            }}
            className="dual-range-input"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="space-y-1">
            <span className="block text-xs text-[#6B7280]">Min (₹)</span>
            <input
              type="number"
              min={MIN_BOUND}
              max={maxPrice - STEP}
              step={100}
              value={minPrice}
              onChange={(e) => handleMinInputChange(e.target.value)}
              className="tabular-nums h-9 w-full rounded-lg border border-[#D1D5DB] bg-white px-2.5 text-sm font-medium text-[#111827] outline-none transition-colors focus:border-[#059669]"
            />
          </label>
          <label className="space-y-1">
            <span className="block text-xs text-[#6B7280]">Max (₹)</span>
            <input
              type="number"
              min={minPrice + STEP}
              max={MAX_BOUND}
              step={100}
              value={maxPrice}
              onChange={(e) => handleMaxInputChange(e.target.value)}
              className="tabular-nums h-9 w-full rounded-lg border border-[#D1D5DB] bg-white px-2.5 text-sm font-medium text-[#111827] outline-none transition-colors focus:border-[#059669]"
            />
          </label>
        </div>

        <p className="tabular-nums text-xs text-[#6B7280]">
          Showing {filteredCount} of {totalCatalogCount} clothes in range.
        </p>
      </section>

      {/* 3. Body Fit Matcher */}
      <section className="space-y-3 border-t border-[#E5E7EB] pt-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[#111827]">
              Body Fit Match
            </h3>
            <p className="mt-0.5 text-xs text-[#6B7280]">
              Only suitable outfits
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={onlySuitable}
            aria-label="Show only my suitable outfits"
            onClick={onToggleOnlySuitable}
            className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
              onlySuitable ? "bg-[#059669]" : "bg-[#D1D5DB]"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${
                onlySuitable ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        <div className="space-y-1.5 rounded-lg bg-[#F9FAFB] p-3 text-xs text-[#4B5563]">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#111827]">
              <UserCheck className="h-3.5 w-3.5 text-[#059669]" />
              {fitProfile.gender} · {fitProfile.bodyShape}
            </span>
            <span className="tabular-nums font-semibold text-[#059669]">
              Size {baseRecommendedSize}
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenFitProfile}
            className="font-medium text-[#059669] underline-offset-4 hover:underline"
          >
            Update fit profile
          </button>
        </div>
      </section>

      {/* 4. Department */}
      <section className="space-y-2.5 border-t border-[#E5E7EB] pt-5">
        <h3 className="text-sm font-semibold text-[#111827]">Department</h3>
        <div className="grid grid-cols-2 gap-2">
          {GENDERS.map((gender) => {
            const active = selectedGender === gender;
            return (
              <button
                key={gender}
                type="button"
                onClick={() => onSelectGender(gender)}
                className={`h-9 rounded-lg border px-3 text-xs font-medium transition-colors ${
                  active
                    ? "border-[#059669] bg-[#ECFDF5] text-[#059669]"
                    : "border-[#E5E7EB] bg-white text-[#4B5563] hover:border-[#D1D5DB] hover:text-[#111827]"
                }`}
              >
                {gender}
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. Category */}
      <section className="space-y-2 border-t border-[#E5E7EB] pt-5">
        <h3 className="text-sm font-semibold text-[#111827]">Category</h3>
        <div className="space-y-1">
          {ALL_CATEGORIES.map((category) => {
            const checked = selectedCategories.includes(category);
            const count = categoryCounts[category] || 0;
            return (
              <button
                key={category}
                type="button"
                onClick={() => onToggleCategory(category)}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors ${
                  checked
                    ? "bg-[#ECFDF5] font-medium text-[#059669]"
                    : "text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]"
                }`}
              >
                <span>{category}</span>
                <span className="tabular-nums text-xs text-[#6B7280]">{count}</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );

  return (
    <>
      <aside aria-label="Store filters" className="hidden w-[276px] shrink-0 lg:block">
        <div className="sticky top-[88px] max-h-[calc(100vh-112px)] overflow-y-auto rounded-xl border border-[#E5E7EB] bg-white p-5">
          {content}
        </div>
      </aside>

      {isMobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Dismiss filter drawer"
            onClick={onCloseMobile}
            className="flex-1 bg-[#111827]/40 backdrop-blur-[1px]"
          />
          <aside className="h-full w-full max-w-[320px] overflow-y-auto bg-white p-5 shadow-xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
