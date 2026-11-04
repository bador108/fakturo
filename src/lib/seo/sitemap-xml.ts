import type { MetadataRoute } from 'next'

const escapeXml = (value: string | number) => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
}[character]!))

export function sitemapXml(entries: MetadataRoute.Sitemap): string {
  const urls = entries.map(entry => {
    const lines = [`    <loc>${escapeXml(entry.url)}</loc>`]
    if (entry.lastModified) {
      const date = entry.lastModified instanceof Date ? entry.lastModified.toISOString() : entry.lastModified
      lines.push(`    <lastmod>${escapeXml(date)}</lastmod>`)
    }
    if (entry.changeFrequency) lines.push(`    <changefreq>${escapeXml(entry.changeFrequency)}</changefreq>`)
    if (entry.priority !== undefined) lines.push(`    <priority>${escapeXml(entry.priority)}</priority>`)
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
