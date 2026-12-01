// Génère la liste cible des liens affiliés : fiches standard ayant une URL OTA.
// Écrit provinces-affiliate-links.md (source de vérité du suivi).
import pg from 'pg'
import { writeFile, readFile } from 'node:fs/promises'

const OUT = 'E:/PROJECTS/COTTAGEX/provinces-affiliate-links.md'
const DIRECT = 'E:/PROJECTS/COTTAGEX/ota-direct-urls.jsonl'
let directMap = new Map()
try {
  const txt = await readFile(DIRECT, 'utf8')
  for (const line of txt.split(/\r?\n/)) {
    if (!line.trim()) continue
    const r = JSON.parse(line)
    if (r.direct_url) directMap.set(String(r.token), String(r.direct_url))
  }
} catch {}
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ...(/localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL || '') ? {} : { ssl: { rejectUnauthorized: false } }),
})
const { rows } = await pool.query(`
  SELECT property_token, name, province, ota_links
  FROM affiliatecottages
  WHERE is_featured = false
    AND ota_links IS NOT NULL
    AND ota_links <> '{}'::jsonb
    AND ota_links <> '[]'::jsonb
  ORDER BY province, name
`)
const TARGET = /vrbo\.com|booking\.com|expedia\.(com|ca)/i
const items = []
for (const r of rows) {
  const links = Array.isArray(r.ota_links) ? r.ota_links : Object.values(r.ota_links || {})
  const link = links.find(l => l && typeof l === 'object' && TARGET.test(String(l.domain || '')) && l.url)
  if (!link) continue
  items.push({ token: r.property_token, name: String(r.name || '').slice(0, 90), province: r.province || '(none)', url: link.url, domain: link.domain, direct: directMap.get(String(r.property_token)) || '' })
}
const byProv = {}
for (const it of items) (byProv[it.province] ||= []).push(it)
const provinces = Object.keys(byProv).sort((a, b) => byProv[a].length - byProv[b].length || a.localeCompare(b))

const lines = [
  '# Liens affiliés à créer — ChaletExpress',
  '',
  `Source : \`affiliatecottages\` — fiches **standard** avec une URL OTA stockée.`,
  `Cibles : **${items.length}**. Les 424 fiches sans OTA sont volontairement exclues pour l’instant.`,
  `Généré le ${new Date().toISOString().slice(0, 10)}.`,
  '',
  '> Règle : un lien n’est considéré comme créé qu’après validation dans le Link builder et copie ici.',
  '',
  '## Ordre de travail (province la plus petite en premier)',
  '',
  '| # | Province | Cibles | Lien court créé |',
  '|---:|---|---:|---|',
]
provinces.forEach((p, i) => lines.push(`| ${i + 1} | ${p} | ${byProv[p].length} | ☐ |`))
lines.push('', '## Détail', '')
provinces.forEach((p, i) => {
  lines.push(`### ${i + 1}. ${p} — ${byProv[p].length} cibles`, '')
  lines.push('| Fiche | Nom | URL OTA source | URL fiche directe | Lien affilié |')
  lines.push('|---|---|---|---|---|')
  for (const it of byProv[p]) {
    const direct = it.direct || '_à résoudre_'
    lines.push(`| \`${it.token}\` | ${it.name.replace(/\|/g, '\\|')} | ${it.url} | ${direct} | _à créer_ |`)
  }
  lines.push('')
})
await writeFile(OUT, lines.join('\n') + '\n', 'utf8')
console.log('WROTE', OUT)
console.log('TARGETS', items.length, 'PROVINCES', provinces.length)
console.log(JSON.stringify(provinces.map(p => ({ province: p, n: byProv[p].length })), null, 2))
await pool.end()
