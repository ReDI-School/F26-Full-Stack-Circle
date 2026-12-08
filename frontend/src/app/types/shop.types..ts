export interface ShopItem {
  id: string;
  title: string;
  priceCents: number;
  oldPriceCents: number | null;
  condition: 'NEW' | 'LIKE_NEW' | 'GOOD' | 'USED';
  sold: boolean;
  category: {
    slug: string;
    name: string;
  };
  shop: {
    id: string;
    name: string;
  };
  photos: {
    url: string;
  }[];
}

export interface ShopData {
  id: string;
  name: string;
  subline: string | null;
  owner: {
    id: string;
    name: string;
    avatarUrl: string | null;
  };
  items: ShopItem[];
}

export interface ShopResponse {
  shop: ShopData;
}
