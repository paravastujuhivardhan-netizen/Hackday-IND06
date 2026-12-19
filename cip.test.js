const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs');
const {audit,checks,leads,finalResult}=require('./cip');
const {load,bundle}=require('./prepare-cip.cjs');
const files=load(process.env.CIP_DIR),[c,b,r]=files;
const {summary:s,traces}=audit(files),find=id=>traces.find(t=>t.c.part_id===id);
test('hash-pinned arrays, all keys, process coverage and QC coverage',()=>{
 assert.equal(fs.readFileSync(__dirname+'/cip-local.js','utf8'),bundle(files));
 assert.deepEqual(s.tables.map(d=>[d.rows,d.ids,d.emptyProcess,d.emptyQuality,d.emptyBoth,d.events,d.untimed,d.noPaths,d.paths,d.qc,d.qcFalse]),[
 [803,803,803,1,1,0,0,0,0,1604,71],[985,984,0,0,0,1832,0,0,6771,4365,297],[898,898,22,409,3,876,876,876,0,1467,72]]);
 assert.deepEqual(s.tables.flatMap(d=>d.duplicates),[{id:'103604',rows:2,identical:true}]);
 assert.equal(new Set(files.flat().map(x=>x.part_id)).size,2685);
 assert.equal(b.filter(x=>x.process_data.some(p=>p.name==='cnc_milling_machine')).length,847);
 assert.equal(new Set(b.flatMap(x=>x.process_data.flatMap(p=>p.data_paths))).size,6764);
 assert.equal(b.filter(x=>x.process_data.length===2&&x.process_data[1].start_time<x.process_data[0].end_time).length,0);
});
test('independent exhaustive join and reference audit',()=>{
 for(const t of traces)t.links.forEach((l,j)=>{
   const hits=files[j+1].filter(x=>x.part_id===t.c.component_ids[j]);
   assert.equal(l.part,hits.length===1?hits[0]:null);
   if(l.state==='absent')assert.match(l.id,j?/^2\d{5}$/:/^1\d{5}$/);
 });
 assert.deepEqual(s.joins.map(d=>[d.matched,d.placeholder,d.absent,d.ambiguous,d.repeatReferences,d.unusedIDs]),[[801,1,1,0,0,183],[716,1,86,0,0,182]]);
 assert.deepEqual([s.both,s.one,s.neither,s.allQC,s.allProcess,s.flagged,s.unknown],[715,87,1,458,0,64,1]);
 assert.deepEqual(find('300002').links.map(l=>l.part.part_id),['103504','200102']);
 assert.deepEqual(find('300002').links[1].part.process_data,[]);
 assert.equal(find('300803').result,'unknown');
 assert.ok(find('300001').links.every(l=>l.state==='placeholder'));
 const ambiguous=audit([c,[...b,b.find(x=>x.part_id==='103504')],r]).traces[1].links[0];
 assert.equal(ambiguous.state,'ambiguous');assert.equal(ambiguous.part,null);
});
test('check source diameter conflict without applying a transform',()=>{
 const values=b.flatMap(checks).filter(m=>m.feature==='groove_diameter');
 const numbers=values.map(m=>Number(m.value));
 assert.deepEqual([values.length,Math.min(...numbers),Math.max(...numbers),values.filter(m=>m.qc_pass).length],[845,-0.3675,0.8155,823]);
 assert.ok(numbers.every(x=>x<39.906));
 const m=checks(find('300048').links[0].part).find(m=>m.feature==='groove_diameter');
 assert.deepEqual([m.value,m.qc_pass],['-0.0385',true]);
 assert.equal(traces.flatMap(t=>leads(t,traces)).some(m=>m.feature==='groove_diameter'),false);
});
test('explicit final assembly filters and independent upstream numerator and denominator',()=>{
 const pass=c.filter(x=>['pressure','rework'].every(f=>x.quality_data.some(q=>q.process==='assembly'&&q.measurements.some(m=>m.feature===f&&m.qc_pass===true))));
 assert.equal(pass.length,738);
 assert.deepEqual(pass,c.filter(x=>finalResult(x)==='pass'));
 const sample=find('300048');
 assert.deepEqual(checks(sample.c).map(m=>[m.feature,m.qc_pass]),[['rework',true],['pressure',false]]);
 const review=leads(sample,traces);
 assert.deepEqual(review.map(m=>[m.feature,m.eligible,m.noLink,m.noMeasure,m.failed,m.n,(100*m.rate).toFixed(2)]),
 [['parallelism',738,2,0,65,736,'8.83'],['surface_roughness',738,2,0,177,736,'24.05']]);
 for(const m of review){
   const obs=pass.flatMap(x=>b.filter(y=>y.part_id===x.component_ids[0])).flatMap(x=>x.quality_data)
    .filter(q=>q.process==='cnc_mill').flatMap(q=>q.measurements).filter(q=>q.feature===m.feature);
   assert.equal(m.n,obs.length);assert.equal(m.failed,obs.filter(q=>!q.qc_pass).length);
 }
});
test('exclude self, unavailable links, missing features, zero peers and ties',()=>{
 const t=find('300027'),[m]=leads(t,traces);
 assert.equal(t.result,'pass');
 assert.deepEqual([m.feature,m.eligible,m.noLink,m.noMeasure,m.failed,m.n],['coaxiality',737,54,256,56,427]);
 const x=find('300048');
 assert.deepEqual(leads(x,[x]).map(q=>[q.feature,q.rate]),[['surface_roughness',null],['parallelism',null]]);
 for(const t of traces){
   const flags=leads(t,traces);
   flags.forEach((m,i)=>{
     assert.equal(m.n+m.noLink+m.noMeasure,m.eligible);
     assert.equal(m.rate,m.n?m.failed/m.n:null);
     if(i)assert.ok((flags[i-1].rate??2)<=(m.rate??2));
   });
 }
});
