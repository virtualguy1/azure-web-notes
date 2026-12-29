"""Assemble a self-contained local guide and audit the note-to-lesson map."""
import json
from pathlib import Path
from urllib.parse import urlsplit

root = Path(__file__).resolve().parent
def read(path):
    return (root / path).read_text(encoding="utf-8")

sources = json.loads(read('content/sources.json'))
lessons = []
for group in ('foundations', 'azure', 'exam', 'terraform', 'devops', 'fieldwork'):
    lessons.extend(json.loads(read(f'content/{group}.json')))

assert len({d['id'] for d in lessons}) == len(lessons)
assert len(sources) == 98 and {str(i) for d in lessons for i in d['ids']} == set(sources)
for d in lessons:
    q, options, correct, reason = d['quiz']
    assert q and len(set(options)) == 3 and correct in range(3) and reason, d['id']
    assert len(d['rows']) >= 4 and all(2 <= len(row) <= 3 and all(row) for row in d['rows'])
    assert len(d['practice']) == 2 and d['intro'] and d['summary']
    assert d['refs'] and all(urlsplit(url).scheme == "https" and label for label, url in d['refs'])
    assert d['ids'] or d['track'] == 'AZ-104 review'
    if 'fix' in d:
        assert len(d['fix']) == 2

def js_data(value):
    return json.dumps(value, ensure_ascii=False).replace('<', '\\u003c')

page = read('template.html').replace('/*STYLE*/', read('style.css'))
page = page.replace('/*LESSONS*/', 'const lessons='+js_data(lessons)+', sources='+js_data(sources)+';')
page = page.replace('/*APP*/', read('app.js'))
(root / 'index.html').write_text(page, encoding='utf-8')
print(f"{len(sources)} sources, {len(lessons)} lessons, {sum(len(d['rows']) for d in lessons)} cues, {sum('fix' in d for d in lessons)} corrections")
