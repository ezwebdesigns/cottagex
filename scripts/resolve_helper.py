import re, json, os
from hermes_tools import web_extract

MD = 'E:/PROJECTS/COTTAGEX/provinces-affiliate-links.md'
JL = 'E:/PROJECTS/COTTAGEX/ota-direct-urls.jsonl'

def norm(s):
    return re.sub(r'[^a-z0-9]+', '', str(s).lower())

def load_existing():
    out = {}
    if os.path.exists(JL):
        for line in open(JL, encoding='utf-8'):
            if line.strip():
                r = json.loads(line)
                out[str(r.get('token'))] = r
    return out

def parse_pending():
    md = open(MD, encoding='utf-8').read()
    pat = re.compile(r'\|\s*`([^`]+)`\s*\|\s*(.*?)\s*\|\s*(https?://\S+)\s*\|\s*([^|]*)\s*\|\s*([^|]*)\s*\|')
    rows = []
    for m in pat.finditer(md):
        token, name, src, direct, aff = m.groups()
        direct = direct.strip()
        if direct == '_à résoudre_' or not direct.startswith('http'):
            rows.append({'token': token, 'name': name.strip(), 'source_url': src, 'affiliate': aff.strip()})
    return rows

def resolve(content, src, name):
    links = re.findall(r'\[([^\]]+)\]\((https?://[^)]+)\)', content)
    sid = re.search(r'[?&]selected=(\d+)', src)
    room = re.search(r'[?&]show_room=([^&]+)', src)
    nn = norm(name)
    for text, url in links:
        if 'vrbo.com' in src and sid and f'expediaPropertyId={sid.group(1)}' in url: return url, 'id'
        if 'expedia.' in src and sid and re.search(r'\.h' + sid.group(1) + r'\.Hotel-Information', url): return url, 'id'
        if 'booking.com' in src and room and (f'all_sr_blocks={room.group(1)}' in url or f'matching_block_id={room.group(1)}' in url): return url, 'id'
    for text, url in links:
        tn = norm(text)
        if tn and (nn in tn or tn in nn): return url, 'name'
    return None, 'unresolved'

def process_pending(max_batches=5):
    existing = load_existing()
    todo = [r for r in parse_pending() if not (existing.get(r['token']) or {}).get('direct_url')]
    print('PENDING', len(todo))
    for bi in range(max_batches):
        batch = todo[bi*5:(bi+1)*5]
        if not batch: break
        ex = web_extract([r['source_url'] for r in batch], char_limit=14000)
        for r, res in zip(batch, ex.get('results', [])):
            content = res.get('content') or ''
            url, how = resolve(content, r['source_url'], r['name'])
            if not url:
                ex2 = web_extract([r['source_url']], char_limit=30000)
                c2 = ex2['results'][0].get('content') or ''
                url, how = resolve(c2, r['source_url'], r['name'])
                if url: how = 'id-retry'
            rec = {**r, 'direct_url': url, 'method': how, 'error': res.get('error')}
            with open(JL, 'a', encoding='utf-8') as f: f.write(json.dumps(rec, ensure_ascii=False) + '\n')
        print('batch', bi+1, 'resolved_total', sum(1 for x in load_existing().values() if x.get('direct_url')))
