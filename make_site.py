# Builds the GitHub Pages site from the two single-file pages.  Usage: python3 -I make_site.py SCRATCH OUTDIR
import sys,os
p=sys.argv[1]+'/elearn/'; out=sys.argv[2]
TR='https://claude.ai/artifact/CnzjkG3PYqW3wnU1TRvAqK'  # EN artifact link inside the TR page
EN='https://claude.ai/artifact/BhbAtuEfuSmsfnckCT2Pg3'  # TR artifact link inside the EN page
def page(src,lang,old,new):
  h=open(p+src).read(); assert h.count(old)==1, (src,h.count(old))
  h=h.replace('href="%s" target="_blank" rel="noopener"'%old,'href="%s" hreflang="%s"'%(new,'en' if lang=='tr' else 'tr'))
  assert 'claude.ai' not in h
  return ('<!doctype html>\n<html lang="%s">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n</head>\n<body>\n'%lang)+h+'\n</body>\n</html>\n'
os.makedirs(out+'/en',exist_ok=True)
open(out+'/index.html','w').write(page('cms-masterclass-akademi.html','tr',TR,'en/'))
open(out+'/en/index.html','w').write(page('cms-masterclass-academy.html','en',EN,'../'))
open(out+'/.nojekyll','w').write('')
print('site ok')
