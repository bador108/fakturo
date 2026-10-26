import { readdirSync } from 'node:fs'

// Post filenames are their canonical slugs. A regression check compares this
// build-time list with the published registry and each post's declared slug.
// Middleware receives only these identifiers, never the article bodies.
export const blogRouteSlugs = readdirSync(new URL('../src/lib/blog/posts/', import.meta.url), { withFileTypes: true })
  .filter(file => file.isFile() && file.name.endsWith('.ts'))
  .map(file => {
    const slug = file.name.slice(0, -3)
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error('Blog post filename must be a canonical slug')
    return slug
  })
  .sort()

if (!blogRouteSlugs.length) throw new Error('Published blog route manifest must not be empty')
