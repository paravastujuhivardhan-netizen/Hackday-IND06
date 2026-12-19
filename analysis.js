function summarize(rows) {
 const columns=rows[0][2].map((_,j)=>{
   const values=rows.map(r=>r[2][j]).filter(x=>x!==null);
   const n=values.length;
   const constant=n>0 && values.every(x=>x===values[0]);
   const mean=!n?null:constant?values[0]:values.reduce((a,b)=>a+b,0)/n;
   const sd=n<2?null:Math.sqrt(values.reduce((s,x)=>s+(x-mean)**2,0)/(n-1));
   return {j,n,mean,sd,constant};
 });
 const gaps=rows.map(r=>r[2].filter(x=>x===null).length);
 const fails=rows.filter(r=>r[0]===1).length;
 return {columns,gaps,fails,missing:gaps.reduce((a,b)=>a+b,0)};
}
function compare(columns,row){
 return columns.map(c=>{
   const value=row[2][c.j];
   const reason=value===null?'Missing':c.n<2?'Too few values':c.constant?'Constant':'';
   return {...c,value,reason,z:reason?null:(value-c.mean)/c.sd};
 }).sort((a,b)=>(b.z===null?-1:Math.abs(b.z))-(a.z===null?-1:Math.abs(a.z)));
}
if(typeof module!=='undefined') module.exports={summarize,compare};
