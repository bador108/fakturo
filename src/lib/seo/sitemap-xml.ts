import type { MetadataRoute } from 'next'

const escapeXml = (value: string) => value.replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
}[character]!))

export function sitemapXml(entries: MetadataRoute.Sitemap): string {
  const urls = entries.map(entry => {
    const lines = [`    <loc>${escapeXml(entry.url)}</loc>`]
    if (entry.lastModified) {
      const raw = entry.lastModified instanceof Date ? entry.lastModified.toISOString() : String(entry.lastModified)
      const date = raw.slice(0, 10)
      lines.push(`    <lastmod>${escapeXml(date)}</lastmod>`)
    }
    for (const [language, href] of Object.entries(entry.alternates?.languages ?? {})) {
      if (href) lines.push(`    <xhtml:link rel="alternate" hreflang="${escapeXml(language)}" href="${escapeXml(href)}" />`)
    }
    return `  <url>\n${lines.join('\n')}\n  </url>`
  })
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n')
}
