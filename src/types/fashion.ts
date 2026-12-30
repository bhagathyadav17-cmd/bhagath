export type Gender = "Women" | "Men" | "Unisex";
export type ProfileGender = "Women" | "Men" | "Non-Binary";
export type BodyShape = "Slim" | "Athletic" | "Regular" | "Curvy" | "Plus-Size";
export type ClothingSize = "XS" | "S" | "M" | "L" | "XL" | "XXL";

export type Category =
  | "Outerwear"
  | "Dresses"
  | "Tops & Shirts"
  | "Knitwear"
  | "Bottoms"
  | "Ethnic & Resort";

export type MarketplaceStore =
  | "Flipkart"
  | "Meesho"
  | "Myntra"
  | "Ajio"
  | "Amazon India"
  | "H&M"
  | "Zara"
  | "Tata CLiQ"
  | "Web";

export type SortOption = "featured" | "price-asc" | "price-desc";

export interface CatalogItem {
  id: string;
  title: string;
  price: number | null;
  category: Category;
  gender: Gender;
  description: string;
  sourceStore: MarketplaceStore;
  sourceUrl: string;
  imageUrl?: string | null;
  isLiveResult?: boolean;
}

export interface FitProfile {
  gender: ProfileGender;
  heightCm: number;
  weightKg: number;
  bodyShape: BodyShape;
}

export interface BagItem {
  key: string;
  item: CatalogItem;
  size: ClothingSize;
  quantity: number;
}
