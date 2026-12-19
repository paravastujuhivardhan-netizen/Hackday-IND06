const picker=document.querySelector('#picker'),report=document.querySelector('#report');
let rows,stats,active;
const count=x=>x.toLocaleString('en-US');
const fmt=x=>x===null?'—':String(+x.toPrecision(6));
const outcome=r=>r[0]===1?'Fail':'Pass';
const label=i=>'Row '+(i+1)+' · '+outcome(rows[i])+' · '+stats.gaps[i]+' missing';
function feature(m,open){
 const scored=m.z!==null;
 return `<details class="signal" ${open?'open':''}>
 <summary><span><b>Column ${m.j+1}${active?" · "+active.fields[m.j]:""}</b><small>n = ${count(m.n)}</small></span>
 <span>${m.value??'Missing'}<small>Mean ${fmt(m.mean)}</small></span>
 <span class="score">${scored?`<span class="bar" aria-hidden="true"><i style="width:${Math.min(100,Math.abs(m.z)*20)}%"></i></span>${m.z.toFixed(2)}σ`:m.reason}</span></summary>
 <div class="evidence">${count(rows.length-m.n)} missing · Sample SD ${fmt(m.sd)}. ${scored?'Signed distance from the column mean, in sample standard deviations.':'No distance calculated. '+(m.value===null?'This row has no value.':'No measurable spread.')}</div></details>`;
}
function render(i){
 const r=rows[i], ranked=compare(stats.columns,r);
 const start=Math.floor(i/36)*36, end=Math.min(start+36,rows.length);
 const total=rows.length, width=stats.columns.length;
 report.innerHTML=`
 <section class="summary" aria-label="Dataset totals">
 <div><small>Source rows</small><strong>${count(total)}</strong></div>
 <div><small>Pass (−1)</small><strong>${count(total-stats.fails)}</strong></div>
 <div><small>Fail (1)</small><strong>${stats.fails} <sub> · ${(100*stats.fails/total).toFixed(2)}%</sub></strong></div>
 <div><small>Feature columns</small><strong>${width}</strong></div>
 <div><small>Missing cells</small><strong>${count(stats.missing)}</strong></div></section>
 ${active?"":`<p class="discrepancy"><b>Source discrepancy</b> · UCI reports 591 features. Every data row has ${width} fields including missing values. The reason is unknown.</p>`}
 <div class="grid"><section id="trace"><h2>Source row ${i+1}</h2>
 <p>${active?"Record ID · "+r[3]:"File position only · No entity ID supplied"}</p>
 <div class="reading">Source label <em class="${r[0]===1?'fail':''}">${outcome(r)} (${r[0]})</em></div>
 <div class="reading">Test timestamp <b>${r[1]}</b></div>
 <div class="reading">Observed values <b>${width-stats.gaps[i]} / ${width}</b></div>
 <div class="reading">Missing (${active?"NA":"NaN"}) <b>${stats.gaps[i]}</b></div>
 <div class="reading">Comparable columns <b>${ranked.filter(m=>m.z!==null).length}</b></div>
 <p>${active?"Test timestamp in UTC. File order retained.":"Timestamp as supplied (DD/MM/YYYY). Time zone unspecified. Both files are paired by line number, not timestamp. Repeated timestamps occur."}</p>
 <h2>Comparison limits</h2>
 <p>Comparison uses all available values in this dataset regardless of label, including this row when observed. Across the dataset, ${stats.columns.filter(c=>c.constant).length} columns have one distinct observed value. Missing cells are omitted without imputation.</p>
 <p>Large distances can reflect skew, outliers or the number of comparisons. They do not measure failure risk. Column meanings, units and process links are unavailable.</p></section>
 <section id="signals"><h2>Feature distances</h2>
 <p>Largest absolute distances first · Expand a column for details.</p>
 <label>Show columns<select id="column"><option value="">Largest 6 distances</option>${stats.columns.map(c=>`<option value="${c.j}">Column ${c.j+1}${active?" · "+active.fields[c.j]:""}</option>`).join('')}</select></label>
 <div class="columns"><span>Feature</span><span>Value / mean</span><span>Distance</span></div>
 <div id="features"></div>
 <details class="method"><summary>How are distances calculated?</summary>
 For each column, subtract its observed mean from this value and divide by the sample standard deviation (n − 1 denominator for variance). Positive means above average. Bars show magnitude up to 5σ. Missing values, fewer than two observations or constant columns receive no score. Means and SDs use up to six significant digits. Distances use two decimals.</details></section></div>
 <section id="history"><h2>Missing cells by row</h2><p>Rows ${start+1}–${end} in source order · ${Math.max(...stats.gaps)?"Scale 0–"+Math.max(...stats.gaps):"No missing cells"} · Orange marks fail labels. Select a bar to inspect.</p>
 <output id="readout">${label(i)}</output><div class="chart" role="group" aria-label="Missing counts, use arrow keys then Enter">${rows.slice(start,end).map((row,k)=>`<button tabindex="${start+k===i?0:-1}" data-id="${start+k+1}" aria-pressed="${start+k===i}" title="${label(start+k)}" aria-label="${label(start+k)}"><i class="${row[0]===1?'bad':''}" style="height:${100*stats.gaps[start+k]/Math.max(1,...stats.gaps)}%"></i></button>`).join('')}</div>
 <div class="ends"><span>${start+1}</span><span>${end}</span></div></section>`;
 const select=document.querySelector('#column');
 select.onchange=()=>{
   const list=select.value===''?ranked.filter(m=>m.z!==null).slice(0,6):ranked.filter(m=>m.j===Number(select.value));
   document.querySelector('#features').innerHTML=list.map((m,k)=>feature(m,k===0)).join('') || "<p>No comparable values. Choose a column for details.</p>";
 };
 select.onchange();
 document.querySelector('#status').textContent=label(i);
}
function display(snapshot){
 active=snapshot; rows=active?active.rows:records; stats=summarize(rows); picker.replaceChildren();
 rows.forEach((r,i)=>picker.add(new Option('Row '+(i+1)+' · '+outcome(r),i+1)));
picker.value=active?String(rows.length):'3';
 render(Number(picker.value)-1);
}
picker.onchange=()=>render(Number(picker.value)-1);
report.onclick=e=>{
 const button=e.target.closest('button[data-id]');
 if(button){picker.value=button.dataset.id;picker.onchange();picker.focus();window.scrollTo(0,0);}
};
