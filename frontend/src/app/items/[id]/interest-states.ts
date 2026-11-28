/**
 * The four mutually exclusive blocks the seller card can end with, and
 * the data they need. Issue #54.
 */

/** The item fields the interest interaction depends on. */
export interface InterestItem {
  id: string;
  sold: boolean;
  shop: { owner: { id: string } };
}

/** Exactly one of these renders at a time, in this priority order. */
export type InterestState = 'sold' | 'own' | 'open' | 'interested';

/** Pure function: decide which state applies. */
export function determineState({
  sold,
  isOwner,
  hasThread,
}: {
  sold: boolean;
  isOwner: boolean;
  hasThread: boolean;
}): InterestState {
  if (sold) return 'sold';
  if (isOwner) return 'own';
  if (hasThread) return 'open';
  return 'interested';
}

/** What GET /api/threads actually returns, per threadService.toThreadRow. */
export interface ThreadsResponse {
  threads: {
    id: string;
    withName: string;
    item: { id: string; title: string; priceCents: number; photoUrl: string | null } | null;
    lastMessage: string | null;
    lastMessageAt: string | null;
    unread: boolean;
  }[];
  unreadCount: number;
}
