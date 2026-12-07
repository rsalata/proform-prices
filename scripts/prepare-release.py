"""Run after any app/data edit, before publishing: python scripts/prepare-release.py --pricing-date YYYY-MM-DD"""
import argparse, hashlib, json, re
from pathlib import Path
from datetime import date

root=Path(__file__).resolve().parent.parent
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--pricing-date',required=True,type=date.fromisoformat)
args=parser.parse_args()
products=json.loads((root/'products.js').read_text(encoding='utf-8').split('=',1)[1].strip().rstrip(';'))
index=(root/'index.html').read_text(encoding='utf-8')
index=re.sub(r'The full catalog · [\d,]+ parts',f'The full catalog · {len(products):,} parts',index)
(root/'index.html').write_text(index,encoding='utf-8')
(root/'release.js').write_text('window.PROFORM_RELEASE = '+json.dumps({'pricingDate':str(args.pricing_date),'productCount':len(products)})+';\n',encoding='utf-8')
names=['index.html','prices.html','guide.html','app.js','hub.js','featured.js','guide-prices.js','products.js','release.js','pwa.css','manifest.json','icon.png','logo.png','icon-192.png','icon-512.png']
names+=sorted(str(p.relative_to(root)).replace('\\','/') for p in (root/'assets').iterdir() if p.is_file())
template=(root/'service-worker.template.js').read_text(encoding='utf-8')
digest=hashlib.sha256(template.encode())
for name in names:
    digest.update(name.encode()); digest.update((root/name).read_bytes())
version=digest.hexdigest()[:16]
worker=template.replace('__VERSION__',version).replace('__ASSETS__',json.dumps(['./'+n for n in names]))
(root/'service-worker.js').write_text(worker,encoding='utf-8')
print(f'Release {version}: {len(names)} offline assets; pricing data {args.pricing_date}')
