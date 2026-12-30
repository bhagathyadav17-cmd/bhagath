import { useState } from "react";
import { AlertCircle, Link2, Loader2, Plus, X } from "lucide-react";
import { CatalogItem } from "../types/fashion";

interface ImportLinkModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportItem: (item: CatalogItem) => void;
}

export function ImportLinkModal({
  isOpen,
  onClose,
  onImportItem,
}: ImportLinkModalProps) {
  const [url, setUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = url.trim();
    if (!cleaned) return;

    setIsLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/import-real-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: cleaned }),
      });
      const data = await res.json();
      if (!res.ok || !data?.item) {
        throw new Error(
          data?.error || "Could not read product details from that link."
        );
      }
      onImportItem(data.item as CatalogItem);
      setUrl("");
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Could not read product details from that link."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-link-title"
    >
      <button
        type="button"
        aria-label="Close import link modal"
        onClick={onClose}
        className="absolute inset-0 bg-[#111827]/45 backdrop-blur-[2px]"
      />

      <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-6 py-4">
          <div>
            <h2
              id="import-link-title"
              className="font-display text-2xl font-semibold text-[#111827]"
            >
              Paste Store Product Link
            </h2>
            <p className="text-xs text-[#6B7280]">
              Import clothes from Flipkart, Meesho, Myntra, Ajio, Amazon India, H&amp;M, Zara, or Tata CLiQ.
            </p>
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

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div className="relative">
            <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              required
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.flipkart.com/... or https://www.meesho.com/..."
              className="h-11 w-full rounded-lg border border-[#D1D5DB] bg-white pl-10 pr-4 text-sm text-[#111827] outline-none transition-colors focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/15"
            />
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-lg border border-[#FCD34D]/60 bg-[#FFFBEB] p-3 text-xs text-[#92400E]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-lg border border-[#D1D5DB] bg-white px-4 text-sm font-medium text-[#374151] hover:bg-[#F3F4F6]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#059669] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#047857] disabled:opacity-60"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Importing…
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Add to Unified Hub
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
