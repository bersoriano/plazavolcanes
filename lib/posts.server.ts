import "server-only";

import { cache } from "react";
import type { MDXContent } from "mdx/types";

import { bundledPosts } from "@/.generated/posts";
import { isValidSlug, sortPosts, type Post } from "@/lib/posts";

// Keep filesystem reads and the MDX compiler out of the production bundle.
// next dev reads source files so editing a post needs no rebuild.
export const getPosts = cache(async () => {
  if (process.env.NODE_ENV !== "production") {
    return (await import("./posts.dev.server")).getPosts();
  }
  return sortPosts(bundledPosts.map(({ post }) => post));
});

export const getPost = cache(async (slug: string) => {
  if (!isValidSlug(slug)) return null;
  if (process.env.NODE_ENV !== "production") {
    return (await import("./posts.dev.server")).getPost(slug);
  }
  return bundledPosts.find(({ post }) => post.slug === slug)?.post ?? null;
});

export async function compilePost(post: Post): Promise<MDXContent> {
  if (process.env.NODE_ENV !== "production") {
    return (await import("./posts.dev.server")).compilePost(post);
  }
  const bundled = bundledPosts.find((entry) => entry.post.slug === post.slug);
  if (!bundled) throw new Error(`Post was not compiled during build: ${post.slug}`);
  return bundled.Content;
}
