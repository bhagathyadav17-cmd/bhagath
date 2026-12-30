import {
  BodyShape,
  CatalogItem,
  ClothingSize,
  FitProfile,
} from "../types/fashion";

export const ALL_SIZES: ClothingSize[] = ["XS", "S", "M", "L", "XL", "XXL"];
export const ALL_BODY_SHAPES: BodyShape[] = [
  "Slim",
  "Athletic",
  "Regular",
  "Curvy",
  "Plus-Size",
];

export function calculateBmi(heightCm: number, weightKg: number): number {
  const heightM = Math.max(1.2, heightCm / 100);
  return weightKg / (heightM * heightM);
}

export function calculateRecommendedSize(
  profile: FitProfile,
  _item?: CatalogItem
): ClothingSize {
  const bmi = calculateBmi(profile.heightCm, profile.weightKg);
  const { heightCm, weightKg, bodyShape, gender } = profile;

  let score = 0;
  if (bmi < 18.5) score = 0;
  else if (bmi < 21.8) score = 1;
  else if (bmi < 24.8) score = 2;
  else if (bmi < 28.0) score = 3;
  else if (bmi < 32.0) score = 4;
  else score = 5;

  if (heightCm >= 182 && weightKg >= 74 && score < 5) score += 0.5;
  if (heightCm <= 156 && weightKg <= 52 && score > 0) score -= 0.5;

  if (bodyShape === "Athletic" && score < 4.5) score += 0.35;
  if (bodyShape === "Curvy" && gender === "Women" && score < 4.5) score += 0.45;
  if (bodyShape === "Plus-Size") score = Math.max(score, 4);
  if (bodyShape === "Slim" && bmi < 20.5) score = Math.min(score, 1.2);

  const clamped = Math.max(0, Math.min(5, Math.round(score)));
  return ALL_SIZES[clamped];
}

export function getSizeSummary(profile: FitProfile): {
  baseSize: ClothingSize;
  bmi: number;
  note: string;
} {
  const bmi = calculateBmi(profile.heightCm, profile.weightKg);
  const baseSize = calculateRecommendedSize(profile);
  const roundedBmi = Number(bmi.toFixed(1));

  let note = `Balanced for ${profile.bodyShape.toLowerCase()} proportions at ${profile.heightCm} cm.`;
  if (profile.bodyShape === "Athletic") {
    note = "Accounts for broader shoulder and chest ease across tailored pieces.";
  } else if (profile.bodyShape === "Curvy") {
    note = "Prioritizes hip-to-waist drape and non-restrictive seams.";
  } else if (profile.bodyShape === "Plus-Size") {
    note = "Matches structured room through chest, waist, and upper sleeves.";
  } else if (profile.bodyShape === "Slim") {
    note = "Calibrated for clean lines without excess fabric pooling.";
  }

  return { baseSize, bmi: roundedBmi, note };
}

export function isItemSuitableForProfile(
  item: CatalogItem,
  profile: FitProfile
): boolean {
  return (
    item.gender === "Unisex" ||
    profile.gender === "Non-Binary" ||
    item.gender === profile.gender
  );
}

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}
