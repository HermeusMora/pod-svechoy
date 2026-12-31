"""Build the separate offline screening room from the trusted game."""
from pathlib import Path
import re,sys
q=Path(__file__).parent
if len(sys.argv)!=3:raise SystemExit('python3 tests/cinema/build.py index.html cinema.html')
dst=Path(sys.argv[2])
if dst.exists():raise SystemExit('Choose a new output file')
src=Path(sys.argv[1]).read_text(encoding='utf-8')
def sub(a,b):
 global src
 assert src.count(a)==1,(a,src.count(a))
 src=src.replace(a,b)
sub('<title>Под свечой</title>','<title>Под свечой · Просмотр кат-сцен</title>')
sub('<main class="app">',(q/'controls.html').read_text(encoding='utf-8')+'\n<main class="app">')
sub('  cinema.mount();\n  requestAnimationFrame(frame);\n  openTitle();','  screenScenes();')
marker='/* ================= Boot ================= */'
sub(marker,'\n'.join((q/file).read_text(encoding='utf-8') for file in ('booth.js','viewer.js'))+'\n'+marker)
src,n=re.subn(r'^const store = .*$','const scratch=new Map(),store={get(k,d){return scratch.get(k)??d},set(k,v){scratch.set(k,v)},del(k){scratch.delete(k)}};',src,flags=re.M)
assert n==1 and 'localStorage.' not in src
dst.write_text(src,encoding='utf-8',newline='\n')
