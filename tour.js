(() => {
  const section=document.querySelector('#tour');
  const photos=[...section.querySelectorAll('.tour-photo')],panels=[...section.querySelectorAll('.tour-panel')];
  const numbers=[...section.querySelectorAll('.tour-number')],count=photos.length;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const motion={position:0};
  let target=0,drag=null;

  const setAvailable=available=>{
    section.inert=!available;
    if(available)section.removeAttribute('aria-hidden');else section.setAttribute('aria-hidden','true');
  };
  window.addEventListener('tisha:intro-complete',()=>setAvailable(true));
  window.addEventListener('tisha:intro-start',()=>setAvailable(false));
  if(document.documentElement.classList.contains('intro-complete'))setAvailable(true);

  const wrap=(value,size)=>((value%size)+size)%size;
  // Photos are placed relative to the current one, so the slider loops in both directions.
  const render=()=>photos.forEach((photo,index)=>photo.style.setProperty('--slot',wrap(index-motion.position+count/2,count)-count/2));
  function goTo(position){
    target=position;
    const active=wrap(target,count);
    photos.forEach((photo,index)=>index===active?photo.removeAttribute('aria-hidden'):photo.setAttribute('aria-hidden','true'));
    panels.forEach((panel,index)=>{panel.classList.toggle('is-current',index===active);panel.inert=index!==active;});
    numbers.forEach((number,index)=>index===active?number.setAttribute('aria-current','true'):number.removeAttribute('aria-current'));
    gsap.killTweensOf(motion);
    if(reduced.matches){motion.position=target;render();return;}
    gsap.to(motion,{position:target,duration:1,ease:'expo.out',onUpdate:render});
  }
  numbers.forEach((number,index)=>number.addEventListener('click',()=>goTo(target+index-wrap(target,count))));
  section.querySelector('.tour-prev').addEventListener('click',()=>goTo(target-1));
  section.querySelector('.tour-next').addEventListener('click',()=>goTo(target+1));
  section.addEventListener('keydown',event=>{
    const step={ArrowRight:1,ArrowLeft:-1}[event.key];
    if(step){event.preventDefault();goTo(target+step);}
  });
  section.addEventListener('click',event=>{
    const button=event.target.closest('[data-room-type]');
    if(button)window.dispatchEvent(new CustomEvent('tisha:open-header',{detail:{action:'dates',roomType:button.dataset.roomType,trigger:button}}));
  });

  section.addEventListener('pointerdown',event=>{
    if(event.button!==0||event.target.closest('button'))return;
    gsap.killTweensOf(motion);
    drag={id:event.pointerId,x:event.clientX,from:motion.position};
    section.setPointerCapture(event.pointerId);section.classList.add('is-dragging');
  });
  section.addEventListener('pointermove',event=>{
    if(event.pointerId!==drag?.id)return;
    motion.position=drag.from-(event.clientX-drag.x)/section.offsetWidth;render();
  });
  const release=event=>{
    if(event.pointerId!==drag?.id)return;
    const moved=motion.position-drag.from;
    drag=null;section.classList.remove('is-dragging');
    goTo(Math.abs(moved)>.1?target+Math.sign(moved):target);
  };
  section.addEventListener('pointerup',release);
  section.addEventListener('pointercancel',release);
  section.addEventListener('dragstart',event=>event.preventDefault());
  render();goTo(0);
})();
