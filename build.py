"""Build Cypherwing into one HTML file (index.html).

Usage: python3 build.py
Uses only the Python standard library. Fonts are embedded as base64 data URIs;
three.js r128 loads at runtime from cdnjs, with jsDelivr as a fallback.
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
LIBS = [
    'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
    'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js',
]

head = open(os.path.join(ROOT, 'src', '00_head.html'), encoding='utf-8').read()
for key, name in FONTS.items():
    data = open(os.path.join(ROOT, 'fonts', name), 'rb').read()
    head = head.replace('%%' + key + '%%', base64.b64encode(data).decode())

scripts = sorted(glob.glob(os.path.join(ROOT, 'src', '[01][0-9]_*.js')))
js = '\n'.join(open(p, encoding='utf-8').read() for p in scripts)

LOADER = '''(() => {
'use strict';
// three.js r128 from cdnjs, with jsDelivr as a fallback; the game starts once it is ready
const LIBS = %s;
const fail = () => { const t = document.getElementById('ldT'); if (t) t.textContent = 'The 3D engine could not load. Check your connection and reload.'; const e = document.getElementById('err'); if (e) { e.textContent = 'Could not load three.js from the CDN.'; e.classList.remove('hide'); } };
const load = i => {
  if (typeof THREE !== 'undefined') return run();
  if (i >= LIBS.length) return fail();
  const s = document.createElement('script'); s.src = LIBS[i];
  s.onload = () => (typeof THREE !== 'undefined' ? run() : load(i + 1)); s.onerror = () => load(i + 1);
  document.head.appendChild(s);
};
function run() {
%s
}
const t = document.getElementById('ldT'); if (t) t.textContent = 'Loading the 3D engine…';
load(0);
})();'''

html = head + '\n<script>\n' + (LOADER % (repr(LIBS), js)) + '\n</script>\n</body>\n</html>\n'
out = os.path.join(ROOT, 'index.html')
open(out, 'w', encoding='utf-8').write(html)
size = os.path.getsize(out)
if size < 164 * 1024:
    raise SystemExit('Cypherwing must be at least 164 KiB')
print('index.html', size, 'bytes')
