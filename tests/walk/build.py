from pathlib import Path
import sys,re
q=Path(__file__).parent
if len(sys.argv)!=3:raise SystemExit('python3 tests/walk/build.py index.html walk.html')
dst=Path(sys.argv[2])
if dst.exists():raise SystemExit('Choose a new output file')
src=Path(sys.argv[1]).read_text(encoding='utf-8')
def sub(a,b):
 global src
 assert src.count(a)==1,(a,src.count(a))
 src=src.replace(a,b)
sub('  cinema.mount();','')
sub('<main class="app">',(q/'walk.html').read_text(encoding='utf-8')+'\n<main class="app">')
sub("if(mode==='play' && !S.over) update(dt);","if(mode==='play' && !S.over) Walk.step(dt);")
sub('  requestAnimationFrame(frame);\n  openTitle();','  Walk.start();')
sub('/* ================= Boot ================= */',(q/'walk.js').read_text(encoding='utf-8')+'\n/* ================= Boot ================= */')
sub('large=pick()<.51&&!!p','large=Walk.large(pick()<.51)&&!!p')
src,n=re.subn(r'^const store = .*$','const store={get(k,d){return d},set(){},del(){}};',src,flags=re.M)
assert n==1
dst.write_text(src,encoding='utf-8',newline='\n')
