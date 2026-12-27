"""Export the static site as a single offline HTML file."""
import base64
from pathlib import Path

root = Path(__file__).resolve().parent
html = (root / 'index.html').read_text(encoding='utf8')
for path in ('assets/stories.png', 'assets/heroines.png'):
    data = base64.b64encode((root / path).read_bytes()).decode()
    html = html.replace(path, 'data:image/png;base64,' + data)
for path in ('stories.js', 'summoner.js', 'app.js'):
    source = (root / path).read_text(encoding='utf8')
    html = html.replace(f'<script src="{path}"></script>', f'<script>\n{source}\n</script>')
(root / 'Lumen.html').write_text(html, encoding='utf8')
