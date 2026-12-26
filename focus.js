(() => {
  const section=document.querySelector('#focus'),panel=section.querySelector('.focus-panel'),title=section.querySelector('.focus-title');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const setAvailable=available=>{if(available)section.removeAttribute('aria-hidden');else section.setAttribute('aria-hidden','true');};
  window.addEventListener('tisha:intro-complete',()=>setAvailable(true));
  window.addEventListener('tisha:intro-start',()=>setAvailable(false));
  if(document.documentElement.classList.contains('intro-complete'))setAvailable(true);

  const clamp=value=>Math.max(0,Math.min(1,value));
  let frame=0;
  function update(){
    frame=0;
    if(reduced.matches)return;
    const rect=panel.getBoundingClientRect(),view=innerHeight;
    // Everything has settled by the time the foot of the panel reaches the screen.
    const remaining=1-clamp((view-rect.top)/rect.height);
    panel.style.setProperty('--focus-title-shift',`${(remaining*remaining*view*.22).toFixed(1)}px`);
    panel.style.setProperty('--focus-scene-shift',`${(remaining*view*.14).toFixed(1)}px`);
    // The lower corners round off as the panel leaves.
    const leaving=clamp((view-rect.bottom)/view),small=innerWidth<=767?24:40;
    panel.style.setProperty('--focus-radius',`${(small+leaving*rect.width*.19).toFixed(1)}px`);
  }
  const queue=()=>{if(!frame)frame=requestAnimationFrame(update);};
  window.addEventListener('scroll',queue,{passive:true});
  window.addEventListener('resize',queue);
  update();

  if(reduced.matches||!('IntersectionObserver' in window))return;
  const words=[];
  title.querySelectorAll('span,em').forEach(line=>line.replaceChildren(...line.textContent.split(/(\s+)/).map(part=>{
    if(!part.trim())return ' ';
    const word=document.createElement('span');word.className='focus-word';word.textContent=part;words.push(word);return word;
  })));
  gsap.set(words,{y:'.5em',opacity:0});
  const observer=new IntersectionObserver(entries=>{
    if(!entries.some(entry=>entry.isIntersecting))return;
    observer.disconnect();
    gsap.to(words,{y:0,opacity:1,duration:1.1,ease:'power3.out',stagger:.06,clearProps:'transform,opacity'});
  },{threshold:.2});
  observer.observe(title);
})();
