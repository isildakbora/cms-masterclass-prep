# Builds the GitHub Pages site from the two single-file pages.  Usage: python3 -I make_site.py SCRATCH OUTDIR
# English is the default (site root); Turkish lives at tr/. The old en/ path redirects to the root.
import sys,os
p=sys.argv[1]+'/elearn/'; out=sys.argv[2]
TR='https://claude.ai/artifact/CnzjkG3PYqW3wnU1TRvAqK'  # EN artifact link inside the TR page
EN='https://claude.ai/artifact/BhbAtuEfuSmsfnckCT2Pg3'  # TR artifact link inside the EN page
def page(src,lang,old,new):
  h=open(p+src).read(); assert h.count(old)==1, (src,h.count(old))
  h=h.replace('href="%s" target="_blank" rel="noopener"'%old,'href="%s" hreflang="%s"'%(new,'en' if lang=='tr' else 'tr'))
  assert 'claude.ai' not in h
  return ('<!doctype html>\n<html lang="%s">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n</head>\n<body>\n'%lang)+h+'\n</body>\n</html>\n'
for d in ('tr','en'): os.makedirs(out+'/'+d,exist_ok=True)
open(out+'/index.html','w').write(page('cms-masterclass-academy.html','en',EN,'tr/'))
open(out+'/tr/index.html','w').write(page('cms-masterclass-akademi.html','tr',TR,'../'))
open(out+'/en/index.html','w').write('<!doctype html>\n<meta charset="utf-8">\n<title>CMS Masterclass Academy</title>\n'
  '<link rel="canonical" href="../">\n<meta http-equiv="refresh" content="0; url=../">\n'
  '<script>location.replace("../"+location.hash)</script>\n<p><a href="../">CMS Masterclass Academy</a></p>\n')
open(out+'/.nojekyll','w').write('')
print('site ok')
