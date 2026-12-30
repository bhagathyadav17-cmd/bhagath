import { useState } from "react";
import { Check, ExternalLink, ShoppingBag } from "lucide-react";
import { CatalogItem, ClothingSize } from "../types/fashion";
import { formatInr } from "../utils/fitMatcher";
import {
  buildCompareLinks,
  getItemPrimaryStoreUrl,
} from "../utils/marketplaceLinks";

interface ProductCardProps {
  item: CatalogItem;
  recommendedSize: ClothingSize;
  isSuitable: boolean;
  onAddToBag: (item: CatalogItem, size: ClothingSize) => void;
  justAdded: boolean;
}

export function ProductCard({
  item,
  recommendedSize,
  isSuitable,
  onAddToBag,
  justAdded,
}: ProductCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const primaryUrl = getItemPrimaryStoreUrl(item);
  const compareLinks = buildCompareLinks(item);
  const showPhoto = Boolean(item.imageUrl) && !imgFailed;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-[#E5E7EB] bg-white transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-sm">
      {/* Real Store Photo OR Clean Minimal Editorial Store Tile */}
      <a
        href={primaryUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="relative block aspect-[3/4] w-full overflow-hidden bg-[#F3F4F6]"
      >
        {showPhoto ? (
          <img
            src={item.imageUrl || undefined}
            alt={item.title}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover object-top transition-transform duration-300 ease-out group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-[#F3F4F6] p-6 text-center">
            <span className="font-display text-3xl font-semibold tracking-tight text-[#111827]">
              {item.sourceStore}
            </span>
            <span className="mt-2 text-xs text-[#6B7280]">
              {item.category} · {item.gender}
            </span>
            <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#059669] group-hover:underline">
              View live photo on {item.sourceStore}
              <ExternalLink className="h-3.5 w-3.5" />
            </span>
          </div>
        )}
      </a>

      {/* Clean Unboxed Metadata */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-[#6B7280]">
          <span className="truncate font-semibold text-[#111827]">
            {item.sourceStore}
            <span className="font-normal text-[#6B7280]"> · {item.category}</span>
          </span>
          <span className="shrink-0">{item.gender}</span>
        </div>

        <h3 className="mt-1.5 line-clamp-2 text-[15px] font-semibold leading-snug text-[#111827]">
          {item.title}
        </h3>

        <div className="mt-2 flex items-baseline justify-between gap-2">
          <span className="tabular-nums text-[15px] font-semibold text-[#111827]">
            {item.price !== null ? formatInr(item.price) : "Check live price"}
          </span>
          <span className="tabular-nums text-xs font-medium text-[#059669]">
            Size: {recommendedSize}
          </span>
        </div>

        <div className="mt-1.5 min-h-[18px]">
          {isSuitable ? (
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#059669]">
              <Check className="h-3.5 w-3.5 shrink-0" />
              <span>Matches Your Profile</span>
            </p>
          ) : (
            <p className="line-clamp-1 text-xs text-[#6B7280]">
              {item.description}
            </p>
          )}
        </div>

        {/* Compare Prices Across Other Stores */}
        <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-[#F3F4F6] pt-2.5 text-[11px] text-[#6B7280]">
          <span>Compare:</span>
          {compareLinks.map((link, idx) => (
            <span key={link.store} className="inline-flex items-center gap-2">
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#374151] transition-colors hover:text-[#059669] hover:underline"
              >
                {link.store}
              </a>
              {idx < compareLinks.length - 1 && (
                <span aria-hidden="true" className="text-[#D1D5DB]">
                  ·
                </span>
              )}
            </span>
          ))}
        </div>

        {/* Primary Unified Hub Actions */}
        <div className="mt-auto grid grid-cols-2 gap-2.5 pt-3.5">
          <a
            href={primaryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D1D5DB] bg-white px-2.5 text-xs font-semibold text-[#111827] transition-colors hover:border-[#059669] hover:text-[#059669]"
          >
            <span className="truncate">Open {item.sourceStore}</span>
            <ExternalLink className="h-3 w-3 shrink-0" />
          </a>
          <button
            type="button"
            onClick={() => onAddToBag(item, recommendedSize)}
            className={`inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-semibold transition-colors ${
              justAdded
                ? "bg-[#059669] text-white"
                : "bg-[#111827] text-white hover:bg-[#059669]"
            }`}
          >
            {justAdded ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Saved
              </>
            ) : (
              <>
                <ShoppingBag className="h-3.5 w-3.5" />
                Add to Bag
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
