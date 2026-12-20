import type { Metadata } from "next";
import NewsFeedClient from "@/components/NewsFeedClient";
import { getInitialFeedData, getPostById } from "@/server/queries";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ postId: string }>;
}): Promise<Metadata> {
  const { postId } = await params;
  const post = await getPostById(postId);
  if (!post) {
    return {
      title: "నవనిధి లోకల్ న్యూస్",
      description: "తాజా స్థానిక వార్తలు — నవనిధి లోకల్ న్యూస్",
    };
  }

  const brand = post.brandName?.trim() || "నవనిధి లోకల్ న్యూస్";
  const desc = `${post.mandal} • ${post.district}${
    post.subHeading ? ` — ${post.subHeading}` : ""
  } | ${brand}`;

  return {
    title: post.headline,
    description: desc,
    openGraph: {
      type: "article",
      siteName: brand,
      title: post.headline,
      description: desc,
      images: post.imageUrl.startsWith("https://") ? [post.imageUrl] : [],
    },
    twitter: {
      card: "summary_large_image",
      title: post.headline,
      description: desc,
      images: post.imageUrl.startsWith("https://") ? [post.imageUrl] : [],
    },
  };
}

export default async function SharedNewsPage({
  params,
}: {
  params: Promise<{ postId: string }>;
}) {
  const { postId } = await params;
  const [post, feed] = await Promise.all([
    getPostById(postId),
    getInitialFeedData(),
  ]);

  return (
    <NewsFeedClient
      initialPosts={feed.posts}
      initialNextCursor={feed.nextCursor}
      initialHasMore={feed.hasMore}
      initialAds={feed.ads}
      mandals={feed.mandals}
      highlightedPost={post}
    />
  );
}
