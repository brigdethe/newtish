/* Scroll-triggered reveals, scroll-linked drift and small touch responses for the whole page. */
(() => {
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window))return;
  const root=document.documentElement,$=selector=>document.querySelector(selector),all=selector=>[...document.querySelectorAll(selector)];
  root.classList.add('has-motion');
  const clamp=value=>Math.max(0,Math.min(1,value));

  function splitWords(element){
    const words=[],nodes=[],walker=document.createTreeWalker(element,NodeFilter.SHOW_TEXT);
    while(walker.nextNode())nodes.push(walker.currentNode);
    nodes.forEach(node=>node.replaceWith(...node.data.split(/(\s+)/).filter(Boolean).map(part=>{
      if(!part.trim())return ' ';
      const word=document.createElement('span');word.className='motion-word';word.textContent=part;words.push(word);return word;
    })));
    return words;
  }
  // Runs once, the first time an element is properly on screen.
  function whenSeen(element,run,threshold=.2){
    const observer=new IntersectionObserver(entries=>{
      if(!root.classList.contains('intro-complete')||!entries.some(entry=>entry.isIntersecting))return;
      observer.disconnect();run();
    },{threshold,rootMargin:'0px 0px -8% 0px'});
    const start=()=>observer.observe(element);
    if(root.classList.contains('intro-complete'))start();else window.addEventListener('tisha:intro-complete',start,{once:true});
  }
  function reveal(trigger,targets,from,to={}){
    gsap.set(targets,from);
    whenSeen(trigger,()=>gsap.to(targets,{x:0,y:0,rotation:0,scale:1,opacity:1,duration:1,ease:'power3.out',clearProps:'transform,opacity',...to}));
  }

  /* About: ink runs through the statement, line by line, as it travels up the screen. */
  const statement=$('.about-title'),inkWords=[];
  const plain=statement.textContent.trim(),reader=document.createElement('span'),visual=document.createElement('span');
  reader.className='sr-only';reader.textContent=plain;visual.setAttribute('aria-hidden','true');
  visual.append(...plain.split(/(\s+)/).map(part=>{
    if(!part.trim())return ' ';
    const word=document.createElement('span');word.className='about-ink';word.textContent=part;inkWords.push({element:word,value:-1});return word;
  }));
  statement.replaceChildren(reader,visual);
  let inkWidth=1,inkLine=1,inkNow=null,inkFrame=0;
  function measureInk(){
    const box=statement.getBoundingClientRect();
    inkWidth=box.width;inkLine=parseFloat(getComputedStyle(statement).lineHeight);
    inkWords.forEach(word=>{
      const rect=word.element.getBoundingClientRect();
      word.line=Math.round((rect.top+rect.height/2-box.top)/inkLine-.5);word.left=rect.left-box.left;word.width=rect.width;
    });
  }
  function paintInk(){
    inkFrame=0;
    const goal=(innerHeight*.8-statement.getBoundingClientRect().top)/inkLine;
    if(goal<-2&&inkNow!==null&&inkNow<-2)return;
    inkNow=inkNow===null?goal:inkNow+(goal-inkNow)*.2;
    if(Math.abs(goal-inkNow)<.004)inkNow=goal;
    inkWords.forEach(word=>{
      const value=Math.round(clamp(((inkNow-word.line)*inkWidth-word.left)/word.width)*200)/2;
      if(value!==word.value){word.value=value;word.element.style.setProperty('--ink',value);}
    });
    if(inkNow!==goal)inkFrame=requestAnimationFrame(paintInk);
  }
  const queueInk=()=>{if(!inkFrame)inkFrame=requestAnimationFrame(paintInk);};
  window.addEventListener('scroll',queueInk,{passive:true});
  window.addEventListener('resize',()=>{measureInk();queueInk();});
  document.fonts.ready.then(()=>{measureInk();queueInk();});

  /* Room types: the text waits for the section to arrive. */
  const tour=$('#tour');
  tour.classList.add('is-waiting');
  whenSeen(tour,()=>tour.classList.remove('is-waiting'),.35);

  /* Room selector: heading words rise, then the big numbers land one after another. */
  const roomTitle=$('.room-title');
  reveal(roomTitle,[$('.room-eyebrow'),...splitWords(roomTitle)],{y:'.6em',opacity:0},{stagger:.06});
  reveal($('.room-choices'),all('.room-number'),{y:70,rotation:7,opacity:0},{stagger:.1,duration:1.1,ease:'back.out(1.5)'});
  reveal($('.room-choices'),all('.room-caption'),{x:-14,opacity:0},{stagger:.1,delay:.35});
  $('.room-choices').addEventListener('change',event=>{
    const number=event.target.closest('.room-choice').querySelector('.room-number');
    gsap.fromTo(number,{scale:.82},{scale:1,duration:.7,ease:'elastic.out(1,.5)',clearProps:'transform'});
  });

  /* Footer: links step in and the name rises letter by letter. */
  reveal($('.footer-navigation'),[...$('.footer-navigation').children],{y:26,opacity:0},{stagger:.06});
  reveal($('.footer-socials'),[...$('.footer-socials').children],{y:14,scale:.7,opacity:0},{stagger:.05,ease:'back.out(2)'});
  const wordmark=$('.footer-wordmark > span');
  const letters=[...wordmark.textContent].map(letter=>{const span=document.createElement('span');span.textContent=letter;span.style.display='inline-block';return span;});
  wordmark.replaceChildren(...letters);
  reveal(wordmark,letters,{y:'1.2em'},{stagger:.045,duration:1.2,ease:'expo.out'});

  /* Scroll-linked: room photos drift, the paragraph lights up word by word, the hotel lights come up. */
  const copy=$('.spaces-copy'),copyWords=splitWords(copy.firstElementChild),hotel=$('.focus-hotel'),panel=$('.focus-panel');
  let frame=0;
  function update(){
    frame=0;
    const view=innerHeight;
    const t=tour.getBoundingClientRect();
    if(t.top<view&&t.bottom>0)tour.style.setProperty('--tour-drift',`${(-10.7*(1-clamp((view-t.top)/(view+t.height)))).toFixed(2)}%`);
    const c=copy.getBoundingClientRect();
    if(c.top<view*1.2&&c.bottom>-view){
      const read=clamp((view*.86-c.top)/(view*.3+c.height*.6))*(copyWords.length+6);
      copyWords.forEach((word,index)=>{word.style.opacity=(.2+.8*clamp((read-index)/6)).toFixed(2);});
    }
    const f=panel.getBoundingClientRect();
    if(f.top<view&&f.bottom>0)hotel.style.setProperty('--focus-light',(.5+.5*clamp((view-f.top)/f.height*1.15-.15)).toFixed(3));
  }
  const queue=()=>{if(!frame)frame=requestAnimationFrame(update);};
  window.addEventListener('scroll',queue,{passive:true});
  window.addEventListener('resize',queue);
  update();

  /* Buttons give a little under a press; with a mouse they also lean towards the pointer. */
  const mouse=matchMedia('(hover: hover) and (pointer: fine)');
  all('.tour-explore,.tour-step,.room-next,.spaces-control,.spaces-inquire,.contact-submit,.footer-inquire,.utility-pill').forEach(button=>{
    const settle=()=>gsap.to(button,{x:0,y:0,scale:1,duration:.7,ease:'elastic.out(1,.5)',overwrite:true,clearProps:'transform'});
    button.addEventListener('pointerdown',()=>gsap.to(button,{scale:.93,duration:.15,overwrite:'auto'}));
    button.addEventListener('pointerup',()=>gsap.to(button,{scale:1,duration:.5,ease:'elastic.out(1,.5)',overwrite:'auto'}));
    button.addEventListener('pointercancel',settle);
    button.addEventListener('pointerleave',settle);
    button.addEventListener('pointermove',event=>{
      if(!mouse.matches||event.pointerType!=='mouse'||event.buttons)return;
      const rect=button.getBoundingClientRect(),x=gsap.getProperty(button,'x'),y=gsap.getProperty(button,'y');
      gsap.to(button,{x:(event.clientX-(rect.left-x)-rect.width/2)*.22,y:(event.clientY-(rect.top-y)-rect.height/2)*.35,duration:.35,ease:'power2.out',overwrite:'auto'});
    });
  });

  /* A "Drag" badge follows the mouse over the two sliders. */
  if(mouse.matches){
    const badge=document.createElement('div');
    badge.className='drag-cursor';badge.textContent='Drag';badge.setAttribute('aria-hidden','true');
    document.body.append(badge);
    gsap.set(badge,{scale:.4});
    const moveX=gsap.quickTo(badge,'x',{duration:.4,ease:'power3.out'}),moveY=gsap.quickTo(badge,'y',{duration:.4,ease:'power3.out'});
    let shown=false;
    const show=visible=>{
      if(visible===shown)return;
      shown=visible;gsap.to(badge,{scale:visible?1:.4,opacity:visible?1:0,duration:.3,ease:'power2.out',overwrite:'auto'});
    };
    document.addEventListener('pointermove',event=>{
      if(event.pointerType!=='mouse')return;
      const over=Boolean(event.target.closest?.('.spaces-viewport,.tour-section,.about-cards'))&&!event.target.closest('button');
      if(over&&!shown){gsap.set(badge,{x:event.clientX,y:event.clientY});}
      moveX(event.clientX);moveY(event.clientY);show(over);
    });
    document.addEventListener('pointerdown',()=>{if(shown)gsap.to(badge,{scale:.8,duration:.2,overwrite:'auto'});});
    document.addEventListener('pointerup',()=>{if(shown)gsap.to(badge,{scale:1,duration:.3,overwrite:'auto'});});
    window.addEventListener('scroll',()=>show(false),{passive:true});
    document.documentElement.addEventListener('pointerleave',()=>show(false));
  }
})();
