import { EmptyState } from "@/components/ui/EmptyState";
import { copy } from "@/copy";

export const metadata = { title: copy.tabs.wishlist.title };

export default function WishlistPage() {
  return (
    <EmptyState mascot="wishlist" title={copy.tabs.wishlist.title} body={copy.tabs.wishlist.body} />
  );
}
