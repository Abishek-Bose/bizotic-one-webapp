import { ogImageResponse, OG_SIZE, OG_CONTENT_TYPE } from '@/lib/ogImage'
import { getAllPosts, getPostBySlug } from '@/lib/blog'

// Per-post branded OG card — title carries the article headline.
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE
export const alt = 'Bizotic One blog'

export function generateStaticParams() {
  return getAllPosts().map((p) => ({ slug: p.slug }))
}

export default async function Image({ params }) {
  const { slug } = await params
  const post = getPostBySlug(slug)
  return ogImageResponse({
    eyebrow: 'BIZOTIC ONE · BLOG',
    title: post ? post.title : 'Bizotic One Blog',
  })
}
