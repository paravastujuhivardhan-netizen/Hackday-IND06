const ui=id=>document.getElementById(id);
let accepted=null,pending=null,revision=0;
function provenance(){
 const archiveTimes=records.map(r=>r[1]);
 ui('origin').textContent=active?
   'Manual · '+active.source+' · '+freshness(active)+' · Schema '+active.schema+' · Export '+active.exportId+
   ' · Data as of '+active.asOf+' · Imported '+active.imported:
   'UCI SECOM · Historical · Data as of '+archiveTimes.at(-1)+' (last test, time zone unspecified) · Import time unavailable (bundled) · Manual data: '+freshness(accepted);
}
function switchTo(snapshot){
 display(snapshot);
 ui('archive').setAttribute('aria-pressed',String(!active));
 ui('manual').disabled=!accepted;
 ui('manual').setAttribute('aria-pressed',String(!!active));
 ui('clear').hidden=!accepted;
 ui('mode').textContent=active?'MANUAL / '+active.source:'HISTORICAL / UCI SECOM';
 ui('limit').textContent=(active?'This manual snapshot':'This historical dataset')+
   ' does not demonstrate cross-system traceability or prove root causes.';
 provenance();
}
function cancelReview(message=''){
 revision++;
 pending=null;
 ui('file').value='';
 ui('apply').disabled=true;
 ui('review').textContent=message;
}
async function reviewFile(file){
 cancelReview('Checking all rows…');
 const ticket=revision;
 try{
   if(!file||!file.size)throw Error('Select a nonempty TSV file.');
   if(file.size>maxBytes)throw Error('File exceeds 12 MiB.');
   const bytes=await file.arrayBuffer();
   if(ticket!==revision)return;
   const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
   const candidate=parseSnapshot(text,accepted);
   const summary=summarize(candidate.rows);
   const added=candidate.rows.length-(accepted?.rows.length||0);
   ui('review').textContent=[
     'Review only',candidate.source,'schema '+candidate.schema,'export '+candidate.exportId,
     'as of '+candidate.asOf,freshness(candidate),candidate.rows.length+' rows (+'+added+')',
     candidate.fields.length+' columns',summary.fails+' fails',summary.missing+' missing',
     'Latest test '+candidate.rows.at(-1)[1],'Not applied or verified.'
   ].join(' · ');
   pending=candidate;
   ui('apply').disabled=false;
 }catch(error){
   if(ticket===revision)cancelReview('Rejected. '+(error instanceof TypeError||error instanceof DOMException?'Cannot read file as UTF-8.':error.message)+' Active data unchanged.');
 }
}
ui('file').onchange=e=>reviewFile(e.target.files[0]);
ui('cancel').onclick=()=>{cancelReview('Review cancelled.');ui('file').focus()};
ui('apply').onclick=()=>{
 if(!pending)return;
 if(Date.parse(pending.asOf)>Date.now())return cancelReview('Clock changed. Review the file again.');
 accepted={...pending,imported:new Date().toISOString()};
 cancelReview('Applied in this tab only.');
 switchTo(accepted);
 ui('importer').open=false;
 ui('manual').focus();
};
ui('archive').onclick=()=>switchTo(null);
ui('manual').onclick=()=>{if(accepted)switchTo(accepted)};
ui('clear').onclick=()=>{
 cancelReview();
 accepted=null;
 switchTo(null);
 ui('archive').focus();
};
switchTo(null);
setInterval(provenance,60000);
document.addEventListener('visibilitychange',provenance);
