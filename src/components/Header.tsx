import { Link2, ShoppingBag, SlidersHorizontal, UserCheck } from "lucide-react";
import { ClothingSize, Gender } from "../types/fashion";

interface HeaderProps {
  activeGender: Gender | "All";
  onSelectGender: (gender: Gender | "All") => void;
  recommendedBaseSize: ClothingSize;
  onOpenFitProfile: () => void;
  onOpenImportLink: () => void;
  shortlistCount: number;
  onOpenShortlist: () => void;
  onOpenMobileFilters: () => void;
}

const GENDER_LINKS: Array<Gender | "All"> = ["All", "Women", "Men", "Unisex"];

export function Header({
  activeGender,
  onSelectGender,
  recommendedBaseSize,
  onOpenFitProfile,
  onOpenImportLink,
  shortlistCount,
  onOpenShortlist,
  onOpenMobileFilters,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8 lg:px-8">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectGender("All");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="font-display shrink-0 whitespace-nowrap text-2xl font-semibold tracking-tight text-[#111827] sm:text-[26px]"
        >
          Verve Atelier
        </a>

        {/* Zone 2: Clean Department Nav Links */}
        <nav
          aria-label="Catalog departments"
          className="hidden items-center gap-7 md:flex"
        >
          {GENDER_LINKS.map((gender) => {
            const isActive = activeGender === gender;
            return (
              <button
                key={gender}
                type="button"
                onClick={() => onSelectGender(gender)}
                className={`relative shrink-0 whitespace-nowrap py-1 text-sm font-medium transition-colors ${
                  isActive
                    ? "text-[#111827]"
                    : "text-[#6B7280] hover:text-[#111827]"
                }`}
              >
                {gender}
                {isActive && (
                  <span className="absolute inset-x-0 -bottom-[19px] h-[2px] bg-[#059669]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Unified Hub Actions */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onOpenMobileFilters}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#111827] transition-colors hover:bg-[#F3F4F6] lg:hidden"
            aria-label="Open filters"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onOpenFitProfile}
            className="inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-[#D1D5DB] bg-white px-3 text-xs font-medium text-[#111827] transition-colors hover:border-[#059669] hover:text-[#059669] sm:px-3.5 sm:text-sm"
          >
            <UserCheck className="h-4 w-4 text-[#059669]" />
            <span className="hidden sm:inline">My Fit</span>
            <span className="tabular-nums text-[#059669]">({recommendedBaseSize})</span>
          </button>

          <button
            type="button"
            onClick={onOpenImportLink}
            className="inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#059669] px-3 text-xs font-medium text-white transition-colors hover:bg-[#047857] sm:px-4 sm:text-sm"
          >
            <Link2 className="h-4 w-4" />
            <span className="hidden sm:inline">Paste Store Link</span>
            <span className="sm:hidden">Add Link</span>
          </button>

          <button
            type="button"
            onClick={onOpenShortlist}
            className="relative inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm font-medium text-[#111827] transition-colors hover:bg-[#F3F4F6]"
            aria-label={`Open unified bag with ${shortlistCount} items`}
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Bag</span>
            <span className="tabular-nums font-semibold text-[#059669]">
              {shortlistCount}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
