import BookLanding from "@/components/BookLanding";
import { getStats } from "@/lib/telegram";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const stats = getStats();
  return <BookLanding initialServerOrders={Number(stats.orderCount || 0)} />;
}
