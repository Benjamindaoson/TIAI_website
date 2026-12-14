import type { ComponentType } from 'react'
import type { FrontmatterData } from './frontmatter'

// Vite embeds metadata and compiles trusted repository MDX during the build.
const modules = import.meta.glob<{ default: ComponentType; metadata: FrontmatterData }>(
  '/content/posts/*.mdx', { eager: true },
)

const posts = Object.entries(modules).flatMap(([path, { default: Content, metadata: data }]) => {
  const match = path.match(/\/\d{4}-\d{2}-\d{2}-(.+)\.(en|zh)\.mdx$/)
  if (!match) return []
  const [, slug, lang] = match
  const text = (key: string) => typeof data[key] === 'string' ? data[key] : ''
  return [{
    slug, lang, title: text('title'), date: text('date'), author: text('author'),
    excerpt: text('excerpt'), tags: Array.isArray(data.tags) ? data.tags : [],
    Content,
  }]
}).sort((a, b) => b.date.localeCompare(a.date))

export function getAllPostMeta(lang: string) {
  return posts.filter(post => post.lang === lang)
}

export function getPost(slug: string, lang: string) {
  return posts.find(post => post.slug === slug && post.lang === lang) ?? null
}

export function getAllSlugs() {
  return posts.map(({ slug, lang }) => ({ slug, lang }))
}
