const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),crypto=require('node:crypto');
const {summarize,compare}=require('./analysis');
const read=name=>fs.readFileSync(__dirname+'/'+name,'utf8');
const lines=name=>read('raw/'+name).trimEnd().split(/\r?\n/);
const rows=JSON.parse(read('data.js').split('const records=')[1].split(';')[0]);
const stats=summarize(rows);
test('archive and extracted bytes match pinned SHA-256',()=>{
 for(const line of lines('SHA256SUMS')){
   const [hash,file]=line.split('  ');
   assert.equal(crypto.createHash('sha256').update(fs.readFileSync(__dirname+'/raw/'+file)).digest('hex'),hash);
 }
});
test('every field, label and timestamp matches the same source line',()=>{
 const data=lines('secom.data'), labels=lines('secom_labels.data');
 assert.deepEqual([data.length,labels.length,rows.length],[1567,1567,1567]);
 rows.forEach(([y,t,x],i)=>{
   assert.ok(y===1||y===-1);
   assert.equal(labels[i],y+' "'+t+'"');
   assert.equal(x.length,590);
   assert.deepEqual(x,data[i].trim().split(/\s+/).map(v=>v==='NaN'?null:Number(v)));
 });
 assert.equal(new Set(rows.map(r=>r[1])).size,1534);
});
test('overview and chart',()=>{
 assert.deepEqual([stats.fails,rows.length-stats.fails,stats.missing],[104,1463,41951]);
 assert.equal((stats.fails/rows.length*100).toFixed(2),'6.64');
 assert.equal(stats.columns.filter(c=>c.constant).length,116);
 assert.deepEqual(stats.gaps.slice(0,3),[44,36,20]);
 assert.equal(Math.max(...stats.gaps),152);
});
test('row 3 column 559 against independent online variance calculation',()=>{
 let n=0,mean=0,m2=0;
 for(const line of lines('secom.data')){
   const x=Number(line.trim().split(/\s+/)[558]);
   if(Number.isNaN(x))continue;
   const d=x-mean; mean+=d/++n; m2+=d*(x-mean);
 }
 const top=compare(stats.columns,rows[2])[0];
 assert.equal(top.j,558);
 assert.equal(top.n,n);
 assert.ok(Math.abs(top.z-(1.5021-mean)/Math.sqrt(m2/(n-1)))<1e-9);
 assert.equal(top.z.toFixed(2),'6.05');
});
test('missing and constant values never produce distances',()=>{
 for(const row of rows){
   for(const m of compare(stats.columns,row)){
     if(m.value===null||m.constant||m.n<2)assert.equal(m.z,null);
     else assert.ok(Number.isFinite(m.z));
   }
 }
});
