import shopsData from "@/data/shops.json";

export type ShopType = "darzi" | "mochi";
export type ShopStatus = "verified" | "pending" | "closed";

export interface Shop {
  id: string;
  name: string;
  type: ShopType;
  home_based: boolean;
  ladies_tailor: boolean;
  years_experience: number;
  phone: string;
  whatsapp: string;
  address: string;
  locality: string;
  pincode: string;
  landmark: string;
  lat: number;
  lon: number;
  specialties: string[];
  fitting_skill: number;
  rate_note: string;
  open_hours: string;
  languages: string[];
  photo_urls: string[];
  verified: boolean;
  status: ShopStatus;
  description?: string;
  tags?: string[];
}

export type FilterKey =
  | "all"
  | "darzi"
  | "mochi"
  | "home"
  | "ladies"
  | "fitting"
  | "festival";

const ALL: Shop[] = shopsData as Shop[];

export function getAllShops(): Shop[] {
  return ALL.filter((s) => s.status !== "closed");
}

export function getShopById(id: string): Shop | undefined {
  return getAllShops().find((s) => s.id === id);
}

const FESTIVAL_WORDS = ["blouse", "lehenga", "kurti", "suit", "sherwani"];

export function matchesFilter(shop: Shop, filter: FilterKey): boolean {
  switch (filter) {
    case "all":
      return true;
    case "darzi":
      return shop.type === "darzi";
    case "mochi":
      return shop.type === "mochi";
    case "home":
      return shop.home_based;
    case "ladies":
      return shop.ladies_tailor;
    case "fitting":
      return shop.fitting_skill >= 4;
    case "festival":
      return (
        shop.type === "darzi" &&
        shop.fitting_skill >= 4 &&
        (shop.ladies_tailor ||
          shop.specialties.some((s) =>
            FESTIVAL_WORDS.some((w) => s.toLowerCase().includes(w))
          ))
      );
    default:
      return true;
  }
}

export function searchShops(
  shops: Shop[],
  opts: { query?: string; filter?: FilterKey } = {}
): Shop[] {
  const q = (opts.query ?? "").trim().toLowerCase();
  const filter = opts.filter ?? "all";
  return shops.filter((shop) => {
    if (!matchesFilter(shop, filter)) return false;
    if (!q) return true;
    const haystack = [
      shop.name,
      shop.locality,
      shop.pincode,
      shop.address,
      shop.landmark,
      shop.specialties.join(" "),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function stats(shops: Shop[]) {
  return {
    total: shops.length,
    darzi: shops.filter((s) => s.type === "darzi").length,
    mochi: shops.filter((s) => s.type === "mochi").length,
    home: shops.filter((s) => s.home_based).length,
    verified: shops.filter((s) => s.verified).length,
  };
}
