(() => {
  const section=document.querySelector('#spaces');
  const $=selector=>section.querySelector(selector);
  const viewport=$('.spaces-viewport'),list=$('.spaces-list'),status=$('#spaces-status');
  const slides=[...section.querySelectorAll('.spaces-slide')],count=slides.length;
  const copy=$('.spaces-copy');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const looping=matchMedia('(min-width: 768px)');
  const slideEase=CustomEase.create('spacesSlide','M0,0 C0.55,0,0.1,1,1,1');
  const motion={position:0};
  let target=0;

  // The page below the hero stays out of reach until the introduction ends.
  const setAvailable=available=>{
    section.inert=!available;
    if(available)section.removeAttribute('aria-hidden');else section.setAttribute('aria-hidden','true');
  };
  window.addEventListener('tisha:intro-complete',()=>setAvailable(true));
  window.addEventListener('tisha:intro-start',()=>setAvailable(false));
  if(document.documentElement.classList.contains('intro-complete'))setAvailable(true);

  const wrap=(value,size)=>((value%size)+size)%size;
  const current=()=>wrap(Math.round(target),count);
  // Slides sit in slots from -count/2 to count/2, so there is always a neighbour on each side.
  function render(){
    slides.forEach((slide,index)=>slide.style.setProperty('--slot',wrap(index-motion.position+count/2,count)-count/2));
  }
  function announce(){
    const active=current();
    slides.forEach((slide,index)=>{
      if(looping.matches&&index!==active)slide.setAttribute('aria-hidden','true');else slide.removeAttribute('aria-hidden');
    });
    status.textContent=`Image ${active+1} of ${count}`;
  }
  function goTo(position){
    target=position;announce();
    gsap.killTweensOf(motion);
    if(reduced.matches){motion.position=target;render();return;}
    gsap.to(motion,{position:target,duration:.9,ease:slideEase,onUpdate:render});
  }
  function step(direction){
    if(looping.matches){goTo(Math.round(target)+direction);return;}
    // Small screens use native scrolling, so wrap at either end.
    const width=slides[1].offsetLeft-slides[0].offsetLeft;
    const next=wrap(Math.round(list.scrollLeft/width)+direction,count);
    list.scrollTo({left:next*width,behavior:reduced.matches?'instant':'smooth'});
  }
  $('[data-spaces-prev]').addEventListener('click',()=>step(-1));
  $('[data-spaces-next]').addEventListener('click',()=>step(1));
  viewport.addEventListener('keydown',event=>{
    if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return;
    event.preventDefault();step(event.key==='ArrowRight'?1:-1);
  });

  let drag=null;
  viewport.addEventListener('pointerdown',event=>{
    if(!looping.matches||event.button!==0)return;
    gsap.killTweensOf(motion);
    drag={id:event.pointerId,x:event.clientX,from:motion.position,width:slides[0].offsetWidth};
    viewport.setPointerCapture(event.pointerId);viewport.classList.add('is-dragging');
  });
  viewport.addEventListener('pointermove',event=>{
    if(event.pointerId!==drag?.id)return;
    motion.position=drag.from-(event.clientX-drag.x)/drag.width;render();
  });
  const release=event=>{
    if(event.pointerId!==drag?.id)return;
    const moved=motion.position-drag.from,start=Math.round(target);
    drag=null;viewport.classList.remove('is-dragging');
    goTo(Math.abs(moved)>.12?start+Math.sign(moved)*Math.max(1,Math.round(Math.abs(moved))):start);
  };
  viewport.addEventListener('pointerup',release);
  viewport.addEventListener('pointercancel',release);
  viewport.addEventListener('dragstart',event=>event.preventDefault());

  let settle=0;
  list.addEventListener('scroll',()=>{
    clearTimeout(settle);
    settle=setTimeout(()=>{if(looping.matches)return;target=Math.round(list.scrollLeft/(slides[1].offsetLeft-slides[0].offsetLeft));announce();},120);
  },{passive:true});
  looping.addEventListener('change',()=>{list.scrollLeft=0;target=motion.position=0;render();announce();});

  $('.spaces-inquire').addEventListener('click',()=>window.dispatchEvent(new Event('tisha:open-enquiry')));

  // Photographs and copy drift slightly against the scroll.
  let frame=0;
  function drift(){
    frame=0;
    if(reduced.matches)return;
    const travel=element=>{
      const rect=element.getBoundingClientRect();
      return Math.max(0,Math.min(1,(innerHeight-rect.top)/(innerHeight+rect.height)));
    };
    list.style.setProperty('--image-shift',`${(-10.7*(1-travel(viewport))).toFixed(2)}%`);
    if(looping.matches)copy.style.setProperty('--copy-shift',`${((.5-travel(copy.parentElement))*innerHeight*.08).toFixed(1)}px`);
    else copy.style.removeProperty('--copy-shift');
  }
  const queueDrift=()=>{if(!frame)frame=requestAnimationFrame(drift);};
  window.addEventListener('scroll',queueDrift,{passive:true});
  window.addEventListener('resize',queueDrift);

  if(!reduced.matches&&'IntersectionObserver' in window){
    const title=$('.spaces-title');
    const words=[];
    const walker=document.createTreeWalker(title,NodeFilter.SHOW_TEXT),nodes=[];
    while(walker.nextNode())nodes.push(walker.currentNode);
    nodes.forEach(node=>node.replaceWith(...node.data.split(/(\s+)/).filter(Boolean).map(part=>{
      if(!part.trim())return ' ';
      const word=document.createElement('span');word.className='spaces-word';word.textContent=part;words.push(word);return word;
    })));
    const groups=new Map([
      [title,{targets:words,from:{y:'.7em',opacity:0},stagger:.045}],
      [$('.spaces-stage'),{targets:[viewport,$('.spaces-controls')],from:{y:50,opacity:0},stagger:.12}],
      [copy,{targets:[copy.firstElementChild],from:{y:36,opacity:0}}],
      [$('.spaces-action'),{targets:[$('.spaces-action')],from:{y:20,opacity:0}}]
    ]);
    groups.forEach(group=>gsap.set(group.targets,group.from));
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(!entry.isIntersecting)return;
      const group=groups.get(entry.target);
      gsap.to(group.targets,{y:0,scale:1,opacity:1,duration:1,ease:'power3.out',stagger:group.stagger||0,clearProps:'transform,opacity'});
      observer.unobserve(entry.target);
    }),{threshold:.15});
    groups.forEach((group,element)=>observer.observe(element));
  }
  render();announce();drift();
})();
