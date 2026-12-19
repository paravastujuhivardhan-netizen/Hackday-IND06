const get=id=>document.getElementById(id);
const pretty=x=>x.replaceAll('_',' ');
const time=x=>new Date(x*1000).toISOString().replace('T',' ').replace('Z',' UTC');
function card(kind,id,part,state){
 const title=kind==='cylinder'?'Final assembly':kind==='cylinder_bottom'?'Cylinder bottom':'Piston rod';
 const errors={placeholder:'Placeholder in the source. No usable ID.',absent:'Referenced ID absent from this file.',ambiguous:'Duplicate ID. No row chosen.'};
 const qc=checks(part);
 return `<section><h2>${title}</h2><code>${id}</code>${!part?`<p class="gap">${errors[state]} Process and quality records inaccessible.</p>`:`
 <h3>${kind==='cylinder'?'Final assembly':'Upstream component'} QC</h3>
 ${qc.map(m=>`<div class="reading"><span>${pretty(m.feature)}<small>${pretty(m.process)}</small></span><b>${m.value}</b><em class="${m.qc_pass?'':'fail'}">${m.qc_pass?'Source pass':'Source flag'}</em></div>`).join('')||'<p class="gap">No QC measurements.</p>'}
 ${qc.some(m=>m.feature==='groove_diameter')?'<p class="gap">Groove diameter uses the source flag only. Values conflict with reported bounds of 39.906–39.999. Scale unresolved. Excluded from ranking.</p>':''}
 <h3>Process metadata</h3>
 ${part.process_data.map(p=>`<details><summary>${pretty(p.name)} · code ${p.anomaly}</summary>${p.start_time==null?'No recorded times.':time(p.start_time)+' to '+time(p.end_time)}<br>${p.data_paths.length} file references. Signals unavailable.</details>`).join('')||'<p class="gap">Empty process array.</p>'}
 ${part.process_data.some(p=>!p.data_paths.length)?'<p class="gap">No signal paths or timestamps.</p>':''}`}</section>`;
}
function draw(t,traces){
 const flags=leads(t,traces);
 get('notice').textContent='Cylinder '+t.c.part_id+' · Source final-assembly QC '+t.result+' · '+t.links.filter(l=>l.part).length+' of 2 components linked';
 get('investigation').innerHTML=`<div class="chain">${card('cylinder',t.c.part_id,t.c)}${t.links.map(l=>card(l.kind,l.id,l.part,l.state)).join('')}</div>
 <section class="review"><h2>Upstream QC flags to review</h2>
 <p>Groove diameter is excluded. For each other upstream flag, divide other parts flagged on the same check by all measured peers. Both final assembly checks (rework and pressure) must pass for a peer to qualify. Rarer flags come first. No causal inference.</p>
 ${flags.map((m,i)=>`<div class="finding"><div><b>${m.n?i+1+'. ':'Unranked · '}${pretty(m.feature)}</b> · ${pretty(m.kind)} / ${m.process}
 <small>${m.eligible} other cylinders passed final rework and pressure. Excluded ${m.noLink} without a unique ${pretty(m.kind)} link and ${m.noMeasure} more without this measurement.</small></div>
 <strong>${m.n?m.failed+' / '+m.n+' = '+(100*m.rate).toFixed(2)+'%':'No comparison'}</strong></div>`).join('')||'<p class="gap">No eligible upstream flag to rank. Missing evidence stays unknown.</p>'}
 <details><summary>How does the review order work?</summary><p>Exclude this cylinder. Require both assembly rework and assembly pressure to have qc_pass = true. For each flagged component feature, keep only unique matches of that component type with the same process and feature recorded. The other component is not required. Divide the number with qc_pass = false for that upstream feature by the number measured. Sort by this unrounded fraction ascending. Ties retain file order. Zero denominators stay unranked. Small samples and induced faults limit interpretation.</p>
 <p>Values and anomaly codes are shown as supplied. Process times assume Unix seconds, displayed in UTC to milliseconds. Empty fields do not establish that an operation was skipped.</p></details></section>`;
}
function initTrace(files){
 const {summary:s,traces}=audit(files);
 const picker=get('cylinder');
 for(const t of traces)picker.add(new Option(t.c.part_id+' · source '+t.result,t.c.part_id));
 picker.disabled=false;
 get('cases').hidden=false;
 picker.onchange=()=>draw(traces[picker.selectedIndex],traces);
 const choose=id=>{picker.value=id;picker.onchange()};
 get('cases').onclick=e=>{if(e.target.dataset.part)choose(e.target.dataset.part)};
 get('counts').innerHTML=`<p>${s.both} match both IDs, ${s.one} match one and ${s.neither} match neither. ${s.allQC} have at least one QC measurement on all three parts. No cylinder has all three process arrays populated. Source QC has ${s.flagged} flagged cylinders and ${s.unknown} unknown.</p>
 ${s.tables.map((d,j)=>`<p><b>${pretty(d.kind)}</b> · ${d.rows} rows, ${d.ids} distinct IDs, ${d.emptyProcess} empty process arrays and ${d.emptyQuality} empty quality arrays.
 ${j?Object.entries(s.joins[j-1]).map(([k,v])=>v+' '+({repeatReferences:'repeated references',unusedIDs:'unreferenced IDs'}[k]||k)).join(' · '):''}</p>`).join('')}
 <p>The ownCloud README counts supplied by the team are 928 rods, 847 bottoms and 802 assembled cylinders. Here 802 cylinders have assembly QC, while 847 bottom rows have milling process entries. Neither numerical match resolves the population differences.</p>
 <p>Bottom 103604 occurs twice identically and is unreferenced. No duplicate can supply a unique match.</p>`;
 choose('300048');
}
if(window.cipLocal)initTrace(window.cipLocal);
