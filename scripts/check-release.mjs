import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = name => fs.readFileSync(path.join(root,name),'utf8');
const worker = read('service-worker.js');
const assets = JSON.parse(worker.match(/const ASSETS = (.*);/)[1]);
for (const asset of assets) assert(fs.existsSync(path.join(root,asset)), 'Missing offline asset: '+asset);
for (const name of ['app.js','hub.js','guide-prices.js','featured.js','release.js','service-worker.js']) new vm.Script(read(name),{filename:name});
const manifest=JSON.parse(read('manifest.json'));
for(const icon of manifest.icons){const b=fs.readFileSync(path.join(root,icon.src));assert.equal(`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`,icon.sizes);}
const context={window:{}};vm.runInNewContext(read('featured.js'),context);vm.runInNewContext(read('products.js'),context);
const guide=read('guide.html');
for(const section of Object.values(context.window.PROFORM_FEATURED)) assert(guide.includes(`id="${section}"`),'Missing guide section '+section);
for(const file of ['index.html','prices.html','guide.html']){
 for(const m of read(file).matchAll(/(?:src|href)="([^"#]+)"/g)){
   const url=m[1];if(/^(?:https?:|tel:|sms:|mailto:|data:)/.test(url))continue;
   assert(assets.includes('./'+url.split('#')[0]),`Uncached asset ${url} in ${file}`);
 }
}
// Exercise worker fetch behavior under a GitHub Pages subpath without a network.
const handlers={};let claimed=false,skipped=false;const deleted=[];
const cache={addAll:async requests=>assert.equal(requests.length,assets.length),match:async url=>url.endsWith('/index.html')?'CACHED HOME':url.endsWith('/products.js')?'CACHED PRICES':undefined};
const sandbox={URL,Request:class{constructor(url){this.url=url}},caches:{open:async()=>cache,keys:async()=>['unrelated-app','proform-price-lookup-old'],delete:async key=>deleted.push(key)},fetch:async()=>{throw Error('offline')},self:{location:{origin:'https://example.com'},registration:{scope:'https://example.com/proform-prices/'},clients:{claim:async()=>{claimed=true}},skipWaiting:()=>{skipped=true},addEventListener:(name,fn)=>handlers[name]=fn}};
vm.runInNewContext(worker,sandbox);
let pending;handlers.install({waitUntil:p=>pending=p});await pending;assert(!skipped);
handlers.activate({waitUntil:p=>pending=p});await pending;assert(claimed);assert.deepEqual(deleted,['proform-price-lookup-old']);
for(const [url,expected] of [['https://example.com/proform-prices/','CACHED HOME'],['https://example.com/proform-prices/products.js?test=1','CACHED PRICES']]){handlers.fetch({request:{method:'GET',url},respondWith:p=>pending=p});assert.equal(await pending,expected);}
let intercepted=false;handlers.fetch({request:{method:'GET',url:'https://example.com/another-app/'},respondWith:()=>intercepted=true});assert(!intercepted);
handlers.message({data:{type:'SKIP_WAITING'}});assert(skipped);
console.log(`PASS: ${assets.length} cached assets, icon dimensions, JS syntax, guide targets, offline subpath routing, scoped cleanup, explicit update activation.`);
