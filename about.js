(() => {
  const section=document.querySelector('#about'),cards=section.querySelector('.about-cards');
  const setAvailable=available=>{
    section.inert=!available;
    if(available)section.removeAttribute('aria-hidden');else section.setAttribute('aria-hidden','true');
  };
  window.addEventListener('tisha:intro-complete',()=>setAvailable(true));
  window.addEventListener('tisha:intro-start',()=>setAvailable(false));
  if(document.documentElement.classList.contains('intro-complete'))setAvailable(true);

  // Touch and trackpads scroll the row natively; a mouse can drag it.
  let drag=null;
  cards.addEventListener('pointerdown',event=>{
    if(event.pointerType!=='mouse'||event.button!==0)return;
    gsap.killTweensOf(cards);
    drag={id:event.pointerId,x:event.clientX,from:cards.scrollLeft,last:event.clientX,time:event.timeStamp,speed:0};
    cards.setPointerCapture(event.pointerId);cards.classList.add('is-dragging');
  });
  cards.addEventListener('pointermove',event=>{
    if(event.pointerId!==drag?.id)return;
    cards.scrollLeft=drag.from-(event.clientX-drag.x);
    const elapsed=event.timeStamp-drag.time;
    if(elapsed>0)drag.speed=(drag.last-event.clientX)/elapsed;
    drag.last=event.clientX;drag.time=event.timeStamp;
  });
  const release=event=>{
    if(event.pointerId!==drag?.id)return;
    const speed=event.timeStamp-drag.time>80?0:drag.speed;drag=null;
    const step=cards.children[1].offsetLeft-cards.children[0].offsetLeft,limit=cards.scrollWidth-cards.clientWidth;
    const target=Math.min(limit,Math.max(0,Math.round((cards.scrollLeft+speed*220)/step)*step));
    const finish=()=>cards.classList.remove('is-dragging');
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){cards.scrollLeft=target;finish();return;}
    gsap.to(cards,{scrollLeft:target,duration:.7,ease:'power3.out',onComplete:finish});
  };
  cards.addEventListener('pointerup',release);
  cards.addEventListener('pointercancel',release);
  cards.addEventListener('dragstart',event=>event.preventDefault());

  // "About Tisha" in the menu closes the menu, then travels here.
  document.querySelector('[data-about-link]').addEventListener('click',()=>{
    document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',cancelable:true}));
    section.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
  });
})();
