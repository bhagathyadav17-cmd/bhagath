import { useState } from "react";
import { ExternalLink, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { BagItem, ClothingSize, MarketplaceStore } from "../types/fashion";
import { ALL_SIZES, formatInr } from "../utils/fitMatcher";
import { getItemPrimaryStoreUrl } from "../utils/marketplaceLinks";

interface ShoppingBagDrawerProps {
  isOpen: boolean;
  items: BagItem[];
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onUpdateSize: (key: string, nextSize: ClothingSize) => void;
  onRemove: (key: string) => void;
  onClearBag: () => void;
}

function BagThumbnail({ item }: { item: BagItem["item"] }) {
  const [failed, setFailed] = useState(false);
  if (item.imageUrl && !failed) {
    return (
      <img
        src={item.imageUrl}
        alt={item.title}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover object-top"
      />
    );
  }
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#F3F4F6] px-1 text-center">
      <span className="font-display text-xs font-semibold leading-tight text-[#374151]">
        {item.sourceStore}
      </span>
    </div>
  );
}

export function ShoppingBagDrawer({
  isOpen,
  items,
  onClose,
  onUpdateQty,
  onUpdateSize,
  onRemove,
  onClearBag,
}: ShoppingBagDrawerProps) {
  if (!isOpen) return null;

  const grouped = items.reduce<Record<string, BagItem[]>>((acc, entry) => {
    const store = entry.item.sourceStore;
    if (!acc[store]) acc[store] = [];
    acc[store].push(entry);
    return acc;
  }, {});

  const storeEntries = Object.entries(grouped) as Array<[MarketplaceStore, BagItem[]]>;
  const grandTotal = items.reduce(
    (sum, entry) =>
      sum + (entry.item.price !== null ? entry.item.price * entry.quantity : 0),
    0
  );
  const hasUnpricedItems = items.some((entry) => entry.item.price === null);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bag-drawer-title"
    >
      <button
        type="button"
        aria-label="Close unified bag"
        onClick={onClose}
        className="flex-1 bg-[#111827]/45 backdrop-blur-[1px]"
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#111827]" />
            <div>
              <h2
                id="bag-drawer-title"
                className="font-display text-2xl font-semibold leading-none text-[#111827]"
              >
                Unified Shopping Bag
              </h2>
              <p className="mt-1 text-xs text-[#6B7280]">
                {storeEntries.length > 0
                  ? `${items.length} selected across ${storeEntries.length} ${
                      storeEntries.length === 1 ? "store" : "stores"
                    }`
                  : "Collect outfits from every site in one place"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
              <ShoppingBag className="h-10 w-10 text-[#D1D5DB]" strokeWidth={1.3} />
              <p className="text-sm font-semibold text-[#111827]">
                Your unified bag is empty
              </p>
              <p className="max-w-xs text-xs text-[#6B7280]">
                Save real listings from Flipkart, Meesho, Myntra, Ajio, Amazon India, H&amp;M, Zara, and Tata CLiQ to manage everything in one place.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-2 h-10 rounded-lg bg-[#111827] px-5 text-xs font-semibold text-white hover:bg-[#059669]"
              >
                Explore Live Listings
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {storeEntries.map(([storeName, entries]) => {
                const storeSubtotal = entries.reduce(
                  (sum, e) =>
                    sum + (e.item.price !== null ? e.item.price * e.quantity : 0),
                  0
                );
                return (
                  <section key={storeName} className="space-y-2">
                    <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2">
                      <h3 className="text-xs font-semibold text-[#111827]">
                        {storeName}{" "}
                        <span className="font-normal text-[#6B7280]">
                          · {entries.length} {entries.length === 1 ? "item" : "items"}
                        </span>
                      </h3>
                      {storeSubtotal > 0 && (
                        <span className="tabular-nums text-xs font-semibold text-[#059669]">
                          {formatInr(storeSubtotal)}
                        </span>
                      )}
                    </div>

                    <ul className="divide-y divide-[#F3F4F6]">
                      {entries.map((entry) => {
                        const directUrl = getItemPrimaryStoreUrl(entry.item);
                        return (
                          <li key={entry.key} className="flex gap-3.5 py-3">
                            <div className="h-24 w-[70px] shrink-0 overflow-hidden rounded-lg bg-[#F3F4F6]">
                              <BagThumbnail item={entry.item} />
                            </div>
                            <div className="flex min-w-0 flex-1 flex-col">
                              <div className="flex items-start justify-between gap-2">
                                <h4 className="line-clamp-2 text-sm font-semibold text-[#111827]">
                                  {entry.item.title}
                                </h4>
                                <button
                                  type="button"
                                  onClick={() => onRemove(entry.key)}
                                  className="text-[#9CA3AF] hover:text-[#DC2626]"
                                  aria-label={`Remove ${entry.item.title}`}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>

                              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <select
                                    value={entry.size}
                                    aria-label={`Size for ${entry.item.title}`}
                                    onChange={(e) =>
                                      onUpdateSize(
                                        entry.key,
                                        e.target.value as ClothingSize
                                      )
                                    }
                                    className="h-7 rounded-md border border-[#D1D5DB] bg-white px-1.5 text-xs font-medium text-[#111827] outline-none focus:border-[#059669]"
                                  >
                                    {ALL_SIZES.map((s) => (
                                      <option key={s} value={s}>
                                        {s}
                                      </option>
                                    ))}
                                  </select>

                                  <div className="inline-flex h-7 items-center rounded-md border border-[#D1D5DB]">
                                    <button
                                      type="button"
                                      onClick={() => onUpdateQty(entry.key, -1)}
                                      className="px-1.5 text-[#4B5563] hover:text-[#111827]"
                                      aria-label="Decrease quantity"
                                    >
                                      <Minus className="h-3 w-3" />
                                    </button>
                                    <span className="tabular-nums min-w-[18px] text-center text-xs font-semibold text-[#111827]">
                                      {entry.quantity}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => onUpdateQty(entry.key, 1)}
                                      className="px-1.5 text-[#4B5563] hover:text-[#111827]"
                                      aria-label="Increase quantity"
                                    >
                                      <Plus className="h-3 w-3" />
                                    </button>
                                  </div>
                                </div>

                                <span className="tabular-nums text-sm font-semibold text-[#111827]">
                                  {entry.item.price !== null
                                    ? formatInr(entry.item.price * entry.quantity)
                                    : "Live price"}
                                </span>
                              </div>

                              <a
                                href={directUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-2 inline-flex items-center gap-1 self-start text-xs font-semibold text-[#059669] hover:underline"
                              >
                                Buy on {storeName}
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                );
              })}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="space-y-3 border-t border-[#E5E7EB] bg-white p-6">
            {grandTotal > 0 && (
              <div className="flex justify-between text-base font-semibold text-[#111827]">
                <span>{hasUnpricedItems ? "Known Subtotal" : "Combined Total"}</span>
                <span className="tabular-nums">{formatInr(grandTotal)}</span>
              </div>
            )}
            <p className="text-xs text-[#6B7280]">
              {hasUnpricedItems
                ? "Some live store listings confirm final price on their store checkout page."
                : "Click “Buy on [Store]” next to each item to complete checkout directly."}
            </p>
            <button
              type="button"
              onClick={onClearBag}
              className="h-10 w-full rounded-lg border border-[#D1D5DB] bg-white text-xs font-semibold text-[#4B5563] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827]"
            >
              Clear Unified Bag
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
