// Strict, unquoted TSV. No network, filesystem writes or browser storage.
const maxBytes=12*1024*1024;
function parseSnapshot(text,previous=null,now=Date.now()){
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 check(text.length<=maxBytes,'File exceeds 12 MiB.');
 const lines=text.replace(/\r\n/g,'\n').replace(/\n$/,'').split('\n');
 const meta=lines[0].split('\t');
 const [format,source,schema,exportId,asOf,size]=meta;
 const token=x=>/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$/.test(x);
 const utc=x=>/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(x) &&
   Number.isFinite(Date.parse(x)) && new Date(x).toISOString()===x.slice(0,-1)+'.000Z';
 check(meta.length===6&&format==='TW1','Line 1 needs TW1 and five provenance fields separated by tabs.');
 check([source,schema,exportId].every(token),'Invalid source, schema or export ID.');
 check(utc(asOf)&&Date.parse(asOf)<=now,'Data-as-of must be a valid UTC second, not in the future.');
 check(/^[1-9]\d*$/.test(size)&&+size<=10000&&lines.length===+size+3,'Declared count must match all rows (1–10,000). Check for a partial file or blank lines.');
 check(lines.pop()===['END',exportId,size].join('\t'),'Missing or mismatched END marker. Check for a partial export.');
 const header=lines[1].split('\t'),fields=header.slice(3);
 check(header[0]==='id' && header[1]==='tested_at' && header[2]==='label','Line 2 must begin id, tested_at, label in tab-separated fields.');
 check(fields.length>0&&fields.length<=600&&fields.every(token)&&new Set(header).size===header.length,'Expected 1–600 unique feature keys distinct from required headers.');
 check(fields.length*size<=1000000,'Limit exceeded: one million measurement cells.');
 if(previous){
   check(source===previous.source&&schema===previous.schema&&lines[1]===previous.header,'Source, schema or ordered columns differ. Cannot merge snapshots.');
   check(!previous.exports.includes(exportId),'Duplicate export ID.');
   check(asOf>previous.asOf,'Update needs a later data-as-of time.');
   check(+size>previous.rows.length,'Update must retain all rows and add at least one.');
 }
 const ids=new Set(),rows=[];
 for(let i=2;i<lines.length;i++){
   const line=lines[i],where='Line '+(i+1)+': ';
   const parts=line.split('\t');
   check(parts.length===header.length,where+'wrong column count.');
   const [id,time,label]=parts;
   check(token(id),where+'missing or invalid record ID.');
   check(!ids.has(id),where+'duplicate record ID.');
   ids.add(id);
   check(utc(time)&&time<=asOf,where+'invalid UTC test time or later than data-as-of.');
   check(!rows.length||time>=rows.at(-1)[1],where+'test times must be nondecreasing.');
   check(label==='1'||label==='-1',where+'label must be -1 or 1.');
   const values=parts.slice(3).map((v,j)=>{
     if(v==='NA')return null;
     check(/^-?(0|[1-9]\d{0,11})(\.\d{1,9})?$/.test(v)&&v.replace(/[-.]/g,'').replace(/^0+/,'').length<=15,
       where+'column '+(j+4)+' requires a decimal or NA.');
     return Number(v);
   });
   check(values.some(v=>v!==null),where+'all features missing.');
   if(previous && i-2<previous.rows.length)
     check(line===previous.lines[i-2],where+'existing record omitted, changed or reordered.');
   rows.push([Number(label),time,values,id]);
 }
 return {source,schema,exportId,asOf,fields,header:lines[1],lines:lines.slice(2),rows,
   exports:[...(previous?.exports||[]),exportId]};
}
function freshness(snapshot,now=Date.now()){
 if(!snapshot)return 'Unavailable';
 const age=now-Date.parse(snapshot.asOf);
 return age<0?'Clock mismatch':age>86400000?'Stale · over 24 h':'Within 24 h · manual only';
}
if(typeof module!=='undefined')module.exports={parseSnapshot,freshness};
