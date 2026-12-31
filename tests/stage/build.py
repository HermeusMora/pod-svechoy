"""Build the stand-alone study page. Input is a trusted game copy."""
from pathlib import Path
import sys,re
q=Path(__file__).parent
if len(sys.argv)!=3:raise SystemExit('python3 tests/stage/build.py index.html stage.html')
dst=Path(sys.argv[2])
if dst.exists():raise SystemExit('Choose a new output file')
src=Path(sys.argv[1]).read_text(encoding='utf-8')
def sub(a,b):
 global src
 assert src.count(a)==1,(a,src.count(a))
 src=src.replace(a,b)
sub('  cinema.mount();','')
sub('<main class="app">',(q/'panel.html').read_text(encoding='utf-8')+'\n<main class="app">')
sub('  requestAnimationFrame(frame);\n  openTitle();','  Studies.start();')
sub('/* ================= Boot ================= */','\n'.join((q/file).read_text(encoding='utf-8') for file in ('duel.js','traverse.js','bell.js','parry.js','moth.js','surface.js','lens.js','study.js'))+'\n/* ================= Boot ================= */')
src,n=re.subn(r'^const store = .*$','const scratch=new Map(),store={get(k,d){return scratch.get(k)??d},set(k,v){scratch.set(k,v)},del(k){scratch.delete(k)}};',src,flags=re.M)
assert n==1
sub("function interactTarget(){", """function interactTarget(){
  if(Studies.live())return memValveTarget()||memorial.target()||windlass.target()||null;""")
sub("let lockFailed=false", "let lockFailed=true")
dst.write_text(src,encoding='utf-8',newline='\n')
