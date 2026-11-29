# Builds TR+EN single-file pages and local previews.  Usage: python3 -I make.py SCRATCH
import subprocess,sys,os
p=sys.argv[1]+'/'
subprocess.run(['python3','-I',p+'build/build.py',p+'build'],check=True)
subprocess.run(['python3','-I',p+'build_en/build.py',p+'build_en'],check=True)
pre='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>'
for idx,wj,out,prev in [('index.html','widgets.js','cms-masterclass-akademi.html','preview'),('index_en.html','widgets_en.js','cms-masterclass-academy.html','preview_en')]:
  h=open(p+'elearn/'+idx).read(); w=open(p+'elearn/'+wj).read()
  tag='<script src="%s"></script>'%wj; assert tag in h and '</script' not in w
  h=h.replace(tag,'<script>\n'+w+'\n</script>')
  open(p+'elearn/'+out,'w').write(h)
  os.makedirs(p+prev,exist_ok=True); open(p+prev+'/index.html','w').write(pre+h+'</body></html>')
  print(out,len(h))
