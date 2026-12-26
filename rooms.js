(() => {
  const section=document.querySelector('#stay-planner');
  const next=section.querySelector('.room-next');
  const validRooms=new Set(['1','2','3','4+']);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const reveal=()=>{section.inert=false;section.removeAttribute('aria-hidden');};
  window.addEventListener('tisha:intro-complete',reveal);
  window.addEventListener('tisha:intro-start',()=>{section.inert=true;section.setAttribute('aria-hidden','true');});
  if(document.documentElement.classList.contains('intro-complete'))reveal();
  function updateChoice(){
    const selected=section.querySelector('input[name="room-count"]:checked');
    const valid=Boolean(selected&&validRooms.has(selected.value));
    const wasHidden=next.hidden;next.hidden=!valid;
    if(valid&&wasHidden&&!reduced.matches)next.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:350,easing:'ease-out'});
  }
  section.addEventListener('change',event=>{
    if(event.target.name==='room-count')updateChoice();
  });
  next.addEventListener('click',()=>{
    const selected=section.querySelector('input[name="room-count"]:checked');
    if(!selected||!validRooms.has(selected.value))return;
    window.dispatchEvent(new CustomEvent('tisha:open-header',{detail:{action:'dates',rooms:selected.value,trigger:next}}));
  });
  updateChoice();
})();
