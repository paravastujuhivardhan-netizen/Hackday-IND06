const test=require('node:test'),assert=require('node:assert/strict');
const {parseSnapshot,freshness}=require('./snapshot');
const {summarize,compare}=require('./analysis');
const fs=require('node:fs');
// Isolated test inputs, never loaded by index.html.
const cutoff='2024-02-29T12:00:00Z', now=Date.parse(cutoff);
const a=['TW1','test','v1','a',cutoff,'2'].join('\t')+'\nid\ttested_at\tlabel\tx\ty\n'+
 'A\t'+cutoff+'\t-1\t2\tNA\nB\t'+cutoff+'\t1\t4\t3\nEND\ta\t2';
const b=a.replace('v1\ta','v1\tb').replace('12:00:00Z\t2','12:00:01Z\t3').replace('END\ta\t2','C\t'+cutoff+'\t1\t6\t3\nEND\tb\t3');
const first=parseSnapshot(a,null,now);
test('valid append, ties, missing and constant features, refreshed arithmetic',()=>{
 const next=parseSnapshot(b.replaceAll('\n','\r\n')+'\r\n',first,now+1000);
 const before=summarize(first.rows), after=summarize(next.rows);
 assert.deepEqual([before.fails,before.columns[0].mean,after.fails,after.missing],[1,3,2,1]);
 assert.deepEqual([after.columns[0].mean,after.columns[0].sd],[4,2]);
 assert.deepEqual(compare(after.columns,next.rows[2]).map(m=>m.z),[1,null]);
 assert.equal(summarize(parseSnapshot(a.replace('4\t3','4\tNA')).rows).columns[1].mean,null);
});
test('reject empty, malformed, incomplete, ambiguous and unsafe inputs',()=>{
 for(const invalid of ['',a.slice(0,-1),a.split('\n').slice(0,3).join('\n'),a+'\n\n',
 a.replace('test',''),a.replace('test','<img>'),a.replace('TW1','TW2'),a.replace('x\ty','x\tx'),
 a.replace('B\t','A\t'),a.replace('2\tNA','NA\tNA'),a.replace('2\tNA','2'),a.replace('NA',''),
 a.replace('NA','Infinity'),a.replace('NA','NaN'),a.replace('NA','1e309'),a.replace('NA','0x01'),
 a.replace('-1','0'),a.replace('END\ta','END\tz'),a.replace('A\t'+cutoff,'A\t'),
 a.replaceAll('02-29','02-30'),a.replaceAll('Z',''),a.replaceAll('12:00','24:00'),
 a.replace('B\t'+cutoff,'B\t2024-02-29T11:00:00Z'),a.replace('B\t'+cutoff,'B\t2024-03-01T00:00:00Z')])
 assert.throws(()=>parseSnapshot(invalid,null,now));
});
test('prior snapshot unchanged after mismatched, repeated and partial updates',()=>{
 const original=JSON.stringify(first);
 for(const bad of [a,b.replace('test','other'),b.replace('v1','v2'),b.replace('x\ty','y\tx'),
 b.replace('12:00:01','12:00:00'),b.replace('C\t','B\t'),b.replace('4\t3','5\t3'),
 b.replace('A\t','D\t'),b.replace('6\t3','6\t')])assert.throws(()=>parseSnapshot(bad,first,now+1000));
 assert.equal(JSON.stringify(first),original);
});
test('freshness uses cutoff rather than import time',()=>{
 assert.throws(()=>parseSnapshot(a,null,now-1));
 assert.equal(freshness(null),'Unavailable');
 assert.match(freshness(first,now+86400000),/Within/);
 assert.match(freshness(first,now+86400001),/Stale/);
 assert.match(freshness(first,now-1),/Clock/);
});
test('offline boundary: no remote links, persistence or network APIs',()=>{
 const files=['index.html','snapshot.js','controls.js','analysis.js','app.js','motion.js','style.css'];
 const source=files.map(f=>fs.readFileSync(__dirname+'/'+f,'utf8')).join('\n');
 assert.match(source,/connect-src 'none'/);
 assert.doesNotMatch(source,/https?:|fetch\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB|document.cookie|console\./i);
});
