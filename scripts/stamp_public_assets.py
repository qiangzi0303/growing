"""Give direct shell dependencies a new URL whenever their bytes change."""
from hashlib import sha256
import re


def stamp_public_assets(root):
    index = root / 'index.html'
    def stamp(match):
        asset = root / match['name']
        if not asset.is_file():
            return match[0]
        version = sha256(asset.read_bytes()).hexdigest()[:20]
        query = re.sub(r'[?&]assetRev=[0-9a-f]+$', '', match['query'] or '')
        return match['prefix'] + match['name'] + query + ('&' if query else '?') + 'assetRev=' + version

    html = index.read_bytes().decode('utf-8')
    pattern = r'(?P<prefix>\b(?:src|href)=")(?P<name>[\w.-]+\.(?:js|css))(?P<query>\?[^"]*)?(?=")'
    index.write_bytes(re.sub(pattern, stamp, html).encode('utf-8'))
