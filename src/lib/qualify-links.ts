const SITE_HOST = 'chaletexpress.com';
const REQUIRED_REL = ['sponsored', 'nofollow', 'noopener', 'noreferrer'];

/**
 * qualifyExternalLinks — render-time guard for CMS-authored HTML.
 * Any external <a> opens in a new tab (target="_blank") unless a target is
 * already set, and gets rel="sponsored nofollow noopener noreferrer"
 * (preserving existing rel tokens without duplicates). Internal links
 * (relative or chaletexpress.com) are never touched.
 */
export function qualifyExternalLinks(html: string): string {
  if (!html || !html.includes('<a')) return html;
  return html.replace(/<a\b[^>]*>/gi, (tag) => {
    const href = /href\s*=\s*["'](https?:\/\/[^"']+)["']/i.exec(tag);
    if (!href || href[1].toLowerCase().includes(SITE_HOST)) return tag;

    let updated = tag;
    if (!/\btarget\s*=/i.test(updated)) {
      updated = updated.replace(/<a\b/i, '<a target="_blank"');
    }

    const relMatch = /\brel\s*=\s*(["'])([^"']*)\1/i.exec(updated);
    if (relMatch) {
      const existing = relMatch[2].split(/\s+/).filter(Boolean);
      const merged = [...existing];
      for (const token of REQUIRED_REL) {
        if (!merged.some((t) => t.toLowerCase() === token)) merged.push(token);
      }
      updated = updated.replace(/\brel\s*=\s*(["'])[^"']*\1/i, `rel="${merged.join(' ')}"`);
    } else {
      updated = updated.replace(/<a\b/i, `<a rel="${REQUIRED_REL.join(' ')}"`);
    }
    return updated;
  });
}
