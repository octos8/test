"""Export the static site as a single offline HTML file."""
import base64
import re
from pathlib import Path

root = Path(__file__).resolve().parent
html = (root / 'index.html').read_text(encoding='utf8')
for path in ('assets/friends.webp', 'assets/adventures.webp', 'assets/keepsakes.webp', 'assets/classics.webp'):
    data = base64.b64encode((root / path).read_bytes()).decode()
    html = html.replace(path, f'data:image/{Path(path).suffix[1:]};base64,' + data)
html = re.sub(r'([a-z]+\.js)\?v=[\w-]+', r'\1', html)
for path in ('stories.js', 'summoner.js', 'classics.js', 'scenes.js', 'app.js'):
    source = (root / path).read_text(encoding='utf8')
    html = html.replace(f'<script src="{path}"></script>', f'<script>\n{source}\n</script>')
(root / 'Lumen.html').write_text(html, encoding='utf8')
