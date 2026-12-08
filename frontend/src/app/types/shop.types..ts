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
