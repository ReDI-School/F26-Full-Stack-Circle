import { useRouter } from 'next/navigation';
import { Button, EmptyState, ItemCard } from '@/components';

interface ShopItem {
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
  photos: {
    url: string;
  }[];
}

interface ShopItemsProps {
  items: ShopItem[];
  seller: string;
}

export default function ShopItems({ items, seller }: ShopItemsProps) {
  const router = useRouter();

  if (items.length === 0) {
    return (
      <EmptyState
        variant="boxed"
        emoji="🧦"
        title="Your shop is empty"
        description="That drawer full of stuff you never use? List it!"
        action={
          <Button type="button" onClick={() => router.push('/items/new')}>
            + Add your first item
          </Button>
        }
      />
    );
  }

  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-5">
      {items.map((item) => (
        <ItemCard
          key={item.id}
          title={item.title}
          priceCents={item.priceCents}
          oldPriceCents={item.oldPriceCents ?? undefined}
          condition={item.condition}
          category={item.category.name}
          seller={seller}
          imageUrl={item.photos[0]?.url}
          sold={item.sold}
          size="md"
          onClick={() => router.push(`/items/${item.id}`)}
        />
      ))}
    </div>
  );
}
