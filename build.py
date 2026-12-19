"""Build Cosmic Cypher into one self-contained HTML file (index.html).

Usage: python3 build.py
Uses only the Python standard library. Fonts are embedded as base64 data URIs.
"""
import base64
import glob
import os

ROOT = os.path.dirname(os.path.abspath(__file__))
FONTS = {
    'BUNGEE': 'bungee-latin-400-normal.woff2',
    'MARKER': 'permanent-marker-latin-400-normal.woff2',
    'CHAKRA5': 'chakra-petch-latin-500-normal.woff2',
    'CHAKRA7': 'chakra-petch-latin-700-normal.woff2',
}

head = open(os.path.join(ROOT, 'src', '00_head.html'), encoding='utf-8').read()
for key, name in FONTS.items():
    data = open(os.path.join(ROOT, 'fonts', name), 'rb').read()
    head = head.replace('%%' + key + '%%', base64.b64encode(data).decode())

scripts = sorted(glob.glob(os.path.join(ROOT, 'src', '0[1-9]_*.js')))
js = '\n'.join(open(p, encoding='utf-8').read() for p in scripts)
html = head + "\n<script>\n(() => {\n'use strict';\n" + js + "\n})();\n</script>\n</body>\n</html>\n"

out = os.path.join(ROOT, 'index.html')
open(out, 'w', encoding='utf-8').write(html)
size = os.path.getsize(out)
if size < 164 * 1024:
    raise SystemExit('Cosmic Cypher must be at least 164 KiB')
print('index.html', size, 'bytes')
