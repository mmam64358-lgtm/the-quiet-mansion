# Builds PLAY.html (double-click to play, no Node needed). Run again after editing src/.
import re, base64, os
mods, done, css = [], {}, []
MIME = {'png':'image/png','jpg':'image/jpeg','mp3':'audio/mpeg'}
def uri(p): return f"data:{MIME[p.rsplit('.',1)[1]]};base64," + base64.b64encode(open(p,'rb').read()).decode()
IMP = re.compile(r"^import\s+(?:(.+?)\s+from\s+)?'([^']+)';.*$", re.M)
def add(path):
    if path in done: return done[path]
    src = open(path, encoding='utf-8').read(); names = []
    def imp(m):
        what, frm = m.group(1), m.group(2)
        if frm == 'phaser': return ''
        p = os.path.normpath(os.path.join(os.path.dirname(path), frm))
        if p.endswith('.css'):
            d = os.path.dirname(p)
            css.append(re.sub(r"url\('(\.\./[^']+)'\)", lambda u: f"url('{uri(os.path.normpath(os.path.join(d,u.group(1))))}')", open(p).read())); return ''
        if p.rsplit('.',1)[1] in MIME: return f"const {what} = '{uri(p)}';"
        v = add(p)
        if not what: return ''
        return f"const {what} = {v};" if what.startswith('{') else f"const {what} = {v}.default;"
    src = IMP.sub(imp, src)
    def exp(m):
        names.append(m.group(2)); return f"{m.group(1)} {m.group(2)}"
    src = re.sub(r"^export ((?:async )?function|const|let|class) (\w+)", exp, src, flags=re.M)
    if re.search(r"^export default ", src, re.M):
        src = re.sub(r"^export default ", 'const __default = ', src, flags=re.M); names.append('default: __default')
    v = f"__m{len(mods)}"
    mods.append(f"const {v} = (() => {{\n{src}\nreturn {{ {', '.join(names)} }};\n}})();"); done[path] = v
    return v
add('src/main.js')
html = open('index.html', encoding='utf-8').read()
js = '\n'.join(mods).replace('</script', '<\\/script')
icon = "<link rel=\"icon\" href=\"data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='85' font-size='85'>👻</text></svg>\">"
html = html.replace('</head>', icon + '\n<style>' + ''.join(css) + '</style>\n</head>')
html = html.replace('<script type="module" src="/src/main.js"></script>',
  '<script src="https://cdn.jsdelivr.net/npm/phaser@3.90.0/dist/phaser.min.js"></script>\n<script>\n' + js + '\n</script>')
open('PLAY.html','w', encoding='utf-8').write(html)
