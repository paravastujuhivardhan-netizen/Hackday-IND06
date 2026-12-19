// CiP-DMD metadata. Never mix ID spaces or pick one of several candidates.
const sources=[
 ['cylinder','meta_data.json','8020254a651ee0c25ab7b8409e8abb72b6f7ecc09994833737477db3d2d431a6'],
 ['cylinder_bottom','meta_data (1).json','53df1cfa585244394fd262b8d683cf997e52f642945854868e0ca0d7cbe075dc'],
 ['piston_rod','meta_data (2).json','c9e4470de410ad9c13431e7504f382e220b7903c4cf52b89be46cc08e6f2d9ea']
];
const checks=x=>x?x.quality_data.flatMap(q=>q.measurements.map(m=>({...m,process:q.process}))):[];
function finalResult(c){
 const final=checks(c).filter(m=>m.process==='assembly');
 const required=['rework','pressure'].map(f=>final.find(m=>m.feature===f));
 if(required.some(m=>typeof m?.qc_pass!=='boolean'))return 'unknown';
 return required.every(m=>m.qc_pass)?'pass':'flagged';
}
function audit(files){
 const requireValid=(ok,where)=>{if(!ok)throw Error('Unexpected metadata at '+where)};
 const tables=files.map((rows,t)=>{
   const map=new Map(),kind=sources[t][0];
   for(const x of rows){
     const id=x.part_id;
     requireValid(x.part_type===kind&&typeof id==='string'&&/^[0-9]{6}$/.test(id),kind);
     requireValid(Array.isArray(x.component_ids)&&x.component_ids.length===(t?0:2)&&
       Array.isArray(x.process_data)&&Array.isArray(x.quality_data),id);
     for(const p of x.process_data){
       requireValid(p.name&&Array.isArray(p.data_paths)&&p.data_paths.every(path=>path.includes(id))&&
         ((p.start_time==null&&p.end_time==null)||(Number.isFinite(p.start_time)&&Number.isFinite(p.end_time)&&p.end_time>p.start_time)),id);
     }
     for(const q of x.quality_data)requireValid(q.process&&q.measurements.length&&q.measurements.every(m=>
       m.feature&&typeof m.qc_pass==='boolean'&&typeof m.value==='string'&&m.value.trim()&&
       (m.feature==='rework'?['y','n'].includes(m.value):Number.isFinite(Number(m.value)))),id);
     requireValid(new Set(checks(x).map(m=>m.process+'/'+m.feature)).size===checks(x).length,id);
     if(!map.has(id))map.set(id,[]);
     map.get(id).push(x);
   }
   const duplicates=[...map].filter(([,v])=>v.length>1).map(([id,v])=>({id,rows:v.length,identical:v.every(x=>JSON.stringify(x)===JSON.stringify(v[0]))}));
   const events=rows.flatMap(x=>x.process_data);
   return {map,counts:{kind,rows:rows.length,ids:map.size,duplicates,
     emptyProcess:rows.filter(x=>!x.process_data.length).length,
     emptyQuality:rows.filter(x=>!checks(x).length).length,
     emptyBoth:rows.filter(x=>!x.process_data.length&&!checks(x).length).length,
     events:events.length,untimed:events.filter(p=>p.start_time==null).length,
     noPaths:events.filter(p=>!p.data_paths.length).length,paths:events.reduce((n,p)=>n+p.data_paths.length,0),
     qc:rows.flatMap(checks).length,qcFalse:rows.flatMap(checks).filter(m=>!m.qc_pass).length}};
 });
 requireValid(tables.length===3&&tables[0].map.size===files[0].length,'cylinder IDs');
 const traces=files[0].map(c=>{
   const links=c.component_ids.map((id,j)=>{
     const kind=sources[j+1][0],placeholder=id==='part_id_'+kind;
     requireValid(typeof id==='string'&&(placeholder||/^\d{6}$/.test(id)),c.part_id);
     const hits=tables[j+1].map.get(id)||[];
     const state=placeholder?'placeholder':!hits.length?'absent':hits.length>1?'ambiguous':'matched';
     return {id,kind,state,part:state==='matched'?hits[0]:null};
   });

   return {c,links,both:links.every(l=>l.part),result:finalResult(c)};
 });
 const joins=[0,1].map(j=>{
   const refs=traces.map(t=>t.links[j]),used=new Set(refs.map(l=>l.id));
   return {matched:refs.filter(l=>l.part).length,placeholder:refs.filter(l=>l.state==='placeholder').length,
     absent:refs.filter(l=>l.state==='absent').length,ambiguous:refs.filter(l=>l.state==='ambiguous').length,
     repeatReferences:refs.length-used.size,unusedIDs:[...tables[j+1].map.keys()].filter(id=>!used.has(id)).length};
 });
 const count=f=>traces.filter(f).length;
 const summary={tables:tables.map(t=>t.counts),joins,both:count(t=>t.both),
   one:count(t=>t.links.filter(l=>l.part).length===1),neither:count(t=>t.links.every(l=>!l.part)),
   flagged:count(t=>t.result==='flagged'),unknown:count(t=>t.result==='unknown'),
   allQC:count(t=>t.both&&t.result!=='unknown'&&t.links.every(l=>checks(l.part).length)),
   allProcess:count(t=>t.both&&[t.c,...t.links.map(l=>l.part)].every(x=>x.process_data.length))};
 return {traces,summary};
}
// Only upstream checks explicitly marked false. Rarity is a review order.
function leads(trace,traces){
 const out=[];
 trace.links.forEach(({part,kind},j)=>{
   for(const m of checks(part).filter(m=>m.qc_pass===false&&m.feature!=='groove_diameter')){
     const eligible=traces.filter(t=>t.c.part_id!==trace.c.part_id&&t.result==='pass');
     const linked=eligible.filter(t=>t.links[j].part);
     const peers=linked.map(t=>checks(t.links[j].part).find(q=>q.process===m.process&&q.feature===m.feature))
       .filter(q=>typeof q?.qc_pass==='boolean'&&q.value!=null&&q.value!=='');
     const failed=peers.filter(q=>q.qc_pass===false).length,n=peers.length;
     out.push({kind,...m,n,failed,rate:n?failed/n:null,eligible:eligible.length,
       noLink:eligible.length-linked.length,noMeasure:linked.length-n});
   }
 });
 return out.sort((a,b)=>(a.rate??2)-(b.rate??2));
}
if(typeof module!=='undefined')module.exports={audit,leads,checks,sources,finalResult};
