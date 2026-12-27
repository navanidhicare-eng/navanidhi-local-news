import type { Metadata } from "next";
import NewsFeedClient from "@/components/NewsFeedClient";
import { getInitialFeedData, getPostByShortCode } from "@/server/queries";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code } = await params;
  const post = await getPostByShortCode(code);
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

export default async function ShortNewsPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const [post, feed] = await Promise.all([
    getPostByShortCode(code),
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
