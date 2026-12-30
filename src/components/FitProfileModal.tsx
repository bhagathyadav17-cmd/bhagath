import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { BodyShape, FitProfile, ProfileGender } from "../types/fashion";
import { ALL_BODY_SHAPES, getSizeSummary } from "../utils/fitMatcher";

interface FitProfileModalProps {
  isOpen: boolean;
  profile: FitProfile;
  onSave: (next: FitProfile) => void;
  onClose: () => void;
}

const GENDERS: ProfileGender[] = ["Women", "Men", "Non-Binary"];

export function FitProfileModal({
  isOpen,
  profile,
  onSave,
  onClose,
}: FitProfileModalProps) {
  const [draft, setDraft] = useState<FitProfile>(profile);

  useEffect(() => {
    if (isOpen) {
      setDraft(profile);
    }
  }, [isOpen, profile]);

  if (!isOpen) return null;

  const summary = getSizeSummary(draft);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clampedHeight = Math.max(130, Math.min(220, Number(draft.heightCm) || 170));
    const clampedWeight = Math.max(35, Math.min(180, Number(draft.weightKg) || 68));
    onSave({
      ...draft,
      heightCm: clampedHeight,
      weightKg: clampedWeight,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fit-profile-title"
    >
      <button
        type="button"
        aria-label="Close fit profile modal"
        onClick={onClose}
        className="absolute inset-0 bg-[#111827]/45 backdrop-blur-[2px]"
      />

      <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-6 py-4">
          <div>
            <h2
              id="fit-profile-title"
              className="font-display text-2xl font-semibold text-[#111827]"
            >
              My Fit Profile
            </h2>
            <p className="text-xs text-[#6B7280]">
              Automatically calculates your size and body suitability tags.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#6B7280] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 p-6">
          {/* Gender */}
          <fieldset className="space-y-2.5">
            <legend className="text-sm font-semibold text-[#111827]">
              Gender
            </legend>
            <div className="grid grid-cols-3 gap-2.5">
              {GENDERS.map((gender) => {
                const active = draft.gender === gender;
                return (
                  <button
                    key={gender}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, gender }))}
                    className={`h-10 rounded-lg border text-sm font-medium transition-colors ${
                      active
                        ? "border-[#059669] bg-[#ECFDF5] text-[#059669]"
                        : "border-[#D1D5DB] bg-white text-[#374151] hover:border-[#9CA3AF]"
                    }`}
                  >
                    {gender}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Height & Weight */}
          <div className="grid grid-cols-2 gap-4">
            <label className="space-y-1.5">
              <span className="block text-sm font-semibold text-[#111827]">
                Height (cm)
              </span>
              <input
                type="number"
                min={130}
                max={220}
                value={draft.heightCm}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    heightCm: Number(e.target.value),
                  }))
                }
                className="tabular-nums h-11 w-full rounded-lg border border-[#D1D5DB] bg-white px-3.5 text-sm font-medium text-[#111827] outline-none transition-colors focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/15"
              />
            </label>
            <label className="space-y-1.5">
              <span className="block text-sm font-semibold text-[#111827]">
                Weight (kg)
              </span>
              <input
                type="number"
                min={35}
                max={180}
                value={draft.weightKg}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    weightKg: Number(e.target.value),
                  }))
                }
                className="tabular-nums h-11 w-full rounded-lg border border-[#D1D5DB] bg-white px-3.5 text-sm font-medium text-[#111827] outline-none transition-colors focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/15"
              />
            </label>
          </div>

          {/* Body Shape */}
          <fieldset className="space-y-2.5">
            <legend className="text-sm font-semibold text-[#111827]">
              Body Shape
            </legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {ALL_BODY_SHAPES.map((shape: BodyShape) => {
                const active = draft.bodyShape === shape;
                return (
                  <button
                    key={shape}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, bodyShape: shape }))
                    }
                    className={`h-10 rounded-lg border px-3 text-xs font-medium transition-colors sm:text-sm ${
                      active
                        ? "border-[#059669] bg-[#ECFDF5] text-[#059669]"
                        : "border-[#D1D5DB] bg-white text-[#374151] hover:border-[#9CA3AF]"
                    }`}
                  >
                    {shape}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Live Calculation Preview */}
          <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-medium text-[#6B7280]">
                Recommended Base Size
              </span>
              <span className="tabular-nums text-2xl font-bold text-[#059669]">
                {summary.baseSize}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#4B5563]">
              {summary.note}
            </p>
            <p className="tabular-nums mt-1 text-[11px] text-[#6B7280]">
              Estimated proportion index: {summary.bmi} BMI · Individual cuts adjust automatically per garment.
            </p>
          </div>

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-lg border border-[#D1D5DB] bg-white px-5 text-sm font-medium text-[#374151] transition-colors hover:bg-[#F3F4F6]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-10 rounded-lg bg-[#059669] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#047857]"
            >
              Save Fit Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
