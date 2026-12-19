// Keep selection separate from keyboard exploration of the history.
const buttons=()=>Array.from(report.querySelectorAll('.chart button'));
function preview(button) {
 if(button) document.querySelector('#readout').textContent=button.title;
}
report.addEventListener('keydown',event=>{
 const button=event.target.closest('.chart button');
 if(!button) return;
 const list=buttons(), index=list.indexOf(button);
 const vertical=matchMedia("(max-width:640px)").matches?{ArrowUp:index-12,ArrowDown:index+12}:{};
 const next={...vertical,ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:list.length-1}[event.key];
 if(next===undefined) return;
 event.preventDefault();
 const target=list[Math.max(0,Math.min(next,list.length-1))];
 button.tabIndex=-1;
 target.tabIndex=0;
 target.focus();
});
for(const type of ['focusin','pointerover']) report.addEventListener(type,e=>preview(e.target.closest('.chart button')));
for(const type of ['focusout','pointerout']) report.addEventListener(type,e=>{
 if(e.target.closest('.chart button')) preview(report.querySelector('.chart button:focus')||report.querySelector('[aria-pressed=true]'));
});
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
function levelPanel(){
 const rest=reduce.matches?0:Math.max(0,1-scrollY/155);
 report.style.setProperty('--tilt',(rest*5)+'deg');
 report.style.setProperty('--zoom',1-rest*.018);
}
window.addEventListener('scroll',levelPanel,{passive:true});
reduce.addEventListener('change',levelPanel);
levelPanel();

