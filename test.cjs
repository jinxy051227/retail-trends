const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync('index.html','utf8');
const scripts=[...html.matchAll(/<script id="\w+">([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const elements={};
const document={getElementById(id){
 if(!html.includes('id="'+id+'"')&&!elements.filters?.innerHTML.includes('id="'+id+'"')) throw Error(id);
 return elements[id]??={value:id==='sort'?'qty':'',click(){this.onclick()},innerHTML:''};
}};
const run=new Function('document','window',scripts.join('\n')+'\nreturn {parse,totals,split,fields,demoRows,load,render,period,getRank:()=>ranked}');
const {parse,totals,split,fields,demoRows,load,render,period,getRank}=run(document,{scrollTo(){}});
const read=lines=>parse([fields,...lines].join('\n'));
const fixture=['A,C,2025-12-01,06,20代,梅田,EC,一般,食品,パン,2,100,60,通常',
 'A,C,2025-12-01,06,20代,梅田,EC,一般,食品,米,1,200,100,通常',
 'B,C,2026-02-01,19,20代,梅田,店頭,一般,食品,パン,1,80,60,特売',
 'D,F,2024-12-01,12,不明,梅田,店頭,一般,食品,米,1,100,50,通常'];
const rows=read(fixture);
assert.equal(totals(rows.slice(0,2)).repeat,0);
const [now,prior]=split(rows,2026*12+10,{season:'冬'});
assert.deepEqual(totals(now),{qty:4,sales:480,profit:200,count:1,repeat:1});
assert.equal(prior.length,1);
assert.equal(rows[0].slot,'午前');assert.equal(rows[2].slot,'夜');
assert.throws(()=>read([...fixture,fixture[0]]));
for(const bad of ['2025-02-29','2026-15-01'])assert.throws(()=>read([fixture[0].replace('2025-12-01',bad)]));
assert.throws(()=>read([fixture[0].replace('パン','=1')]));
const full=read(demoRows),end=2026*12+10;
assert.equal(new Set(full.map(r=>r.month)).size,24);
assert.equal(getRank().length,12);
assert.equal(getRank().reduce((a,r)=>a+r.qty,0),totals(split(full,end,{})[0]).qty);
console.log(full.length,elements.hint.textContent);
elements.season.value='夏';elements.product.value='アイスコーヒー';render();
console.log(elements.hint.textContent,getRank()[0]);
assert.equal(getRank().length,1);
elements.matrix.onclick({target:{dataset:{cell:'7'}}});
assert.equal(elements.age.value,'20代');assert.equal(elements.slot.value,'昼');
elements.reset.click();elements.yen.click();
assert.ok(elements.legend.innerHTML.includes('売上高'));
load(rows,'test');assert.ok(elements.rank.innerHTML.includes('比較なし'));
elements.age.value='40代';render();assert.equal(elements.export.disabled,true);
console.log('PASS');
