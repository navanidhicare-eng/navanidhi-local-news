import NewsFeedClient from "@/components/NewsFeedClient";
import { getInitialFeedData } from "@/server/queries";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const data = await getInitialFeedData();
  return (
    <NewsFeedClient
      initialPosts={data.posts}
      initialNextCursor={data.nextCursor}
      initialHasMore={data.hasMore}
      initialAds={data.ads}
      mandals={data.mandals}
    />
  );
}
