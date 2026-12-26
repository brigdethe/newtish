/* Reference choreography: 0.75 s stages at 1 / 0.85 playback speed.
   Each stage therefore occupies 637.5 ms of real time. */
(() => {
  gsap.registerPlugin(CustomEase);
  CustomEase.create('onionSmooth','M0,0 C0.7,0.05,0.15,0.95,1,1');
  const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
  const composition=$('.composition'),box=$('.image-box'),onion=$('.onion'),studio=$('.studio');
  const first=$('.first'),second=$('.second'),secondImage=$('.second .image'),third=$('.third'),hero=$('.hero-image');
  const cloth=new ClothTransition();
  let timeline=null,activeMesh=null,restartTimer=null;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function replay(){
    timeline?.kill();activeMesh?.done();activeMesh=null;
    window.scrollTo({top:0,behavior:'instant'});
    document.documentElement.classList.remove('intro-complete');
    window.dispatchEvent(new Event('tisha:intro-start'));
    const mobile=innerWidth<=767,K=mobile?30/14:1,vw=n=>`${n*K}vw`,duration=.75;
    gsap.set([composition,box,onion,studio,first,second,secondImage,third,hero,...all('.word path')],{clearProps:'all'});
    gsap.set(composition,{width:0,height:0});gsap.set(box,{width:vw(14),height:vw(14),clipPath:'inset(50% round .75em)'});
    gsap.set(onion,{x:vw(.35),y:0,yPercent:-50});gsap.set(studio,{x:vw(-.4),y:0});
    gsap.set('.onion svg',{width:vw(11.3)});gsap.set('.studio svg',{width:vw(10.9)});
    gsap.set('.word path',{y:'4em'});gsap.set(first,{scale:1.8});gsap.set(secondImage,{scale:1.8});
    const secondWipe=window.TishaImageWipe(second),thirdWipe=window.TishaImageWipe(third);
    gsap.set($('.shade'),{opacity:.15});
    $('#status').textContent='Loading Tisha Hotel introduction';
    const tl=gsap.timeline({paused:true,defaults:{duration,ease:'onionSmooth'},onComplete:()=>{
      $('#status').textContent='Tisha Hotel introduction complete.';
      document.documentElement.classList.add('intro-complete');
      window.dispatchEvent(new Event('tisha:intro-complete'));
    }});timeline=tl;
    tl.timeScale(1/.85);
    tl.to('.studio path',{y:'0em',stagger:{each:.04,from:'end'}},'step0')
      .to('.onion path',{y:'0em',stagger:{each:.04,from:'end'}},'step0+=0.2');
    tl.to(composition,{width:vw(14),height:vw(14)},'step1+=0.1')
      .to(box,{clipPath:'inset(0% round .75em)'},'step1+=0.1')
      .to(first,{scale:1},'step1+=0.1')
      .to(onion,{y:vw(16.5),x:vw(16)},'step1+=0.1')
      .to(studio,{y:vw(-10),x:vw(-15)},'step1+=0.1');
    const grow={p:0};
    tl.to(grow,{p:1,ease:'none',onStart:()=>{const size=innerWidth*.14*K;const to={left:(innerWidth-size)/2,top:(innerHeight-size)/2,width:size,height:size};activeMesh=cloth.begin(first,{left:innerWidth/2,top:innerHeight/2,width:0,height:0},to,{zoomFrom:1.8,zoomTo:1,crop:true,strength:1.35,crumple:1.7});if(activeMesh)gsap.set(first,{visibility:'hidden'})},onUpdate:()=>activeMesh?.render(grow.p),onComplete:()=>{activeMesh?.done();activeMesh=null;gsap.set(first,{visibility:'visible'})}},'step1+=0.1');
    tl.to(onion,{x:vw(-13)},'step2').to(studio,{x:vw(11.9)},'step2')
      .to(secondWipe.state,{value:0,onStart:()=>{
        // Hand the image box back to the DOM before revealing the next image.
        activeMesh?.done();activeMesh=null;
        box.classList.remove('is-cloth');
        gsap.set(first,{visibility:'visible'});
      },onUpdate:secondWipe.render,onComplete:secondWipe.render},'step2')
      .to(secondImage,{scale:1},'step2').to(first,{x:vw(-1)},'step2');
    tl.to(onion,{y:vw(7)},'step3').to(studio,{y:'0vw'},'step3')
      .to(thirdWipe.state,{value:0,onUpdate:thirdWipe.render,onComplete:thirdWipe.render},'step3')
      .fromTo(hero,{scale:1.8},{scale:1},'step3').to(secondImage,{x:vw(-1)},'step3');
    const expand=.78;
    const exit={left:0,right:0};
    tl.call(()=>{
      const left=onion.getBoundingClientRect(),right=studio.getBoundingClientRect();
      // Keep each word in viewport space while the image container grows.
      // This makes the exit horizontal, without shrinking, fading or docking.
      [[onion,left],[studio,right]].forEach(([word,rect])=>{
        gsap.set(word,{position:'fixed',left:rect.left,top:rect.top,right:'auto',
          width:rect.width,height:rect.height,x:0,y:0,xPercent:0,yPercent:0,zIndex:4});
      });
      exit.left=-left.right-24;
      exit.right=innerWidth-right.left+24;
    },[],'step4')
      .to($('.shade'),{opacity:.2,duration:expand},'step4')
      .to('.hero-image .image',{objectPosition:'50% 50%',duration:expand},'step4')
      .to(composition,{width:'100vw',height:'100svh',duration:expand},'step4')
      .to(box,{width:'100vw',height:'100svh',borderRadius:0,clipPath:'inset(0% round 0em)',duration:expand},'step4')
      .to(onion,{x:()=>exit.left,duration:expand},'step4')
      .to(studio,{x:()=>exit.right,duration:expand},'step4');
    const opening={p:0};
    tl.to(opening,{p:1,duration:expand,ease:'none',onStart:()=>{const size=innerWidth*.14*K;const gap=0;activeMesh=cloth.begin($('.hero-image .image'),{left:(innerWidth-size)/2,top:(innerHeight-size)/2,width:size,height:size},{left:gap,top:gap,width:innerWidth-2*gap,height:innerHeight-2*gap},{dimFrom:.15,dimTo:.2,zoomFrom:1.05,zoomTo:1.05,position:[.43,.5],radiusTo:0});if(activeMesh)gsap.set(hero,{visibility:'hidden'})},onUpdate:()=>activeMesh?.render(opening.p),onComplete:()=>{activeMesh?.done();activeMesh=null;gsap.set(hero,{visibility:'visible'})}},'step4');
    tl.set([onion,studio,first,second],{display:'none'},'step5');
    // A deterministic reference-frame mode is useful for visual inspection.
    const frame=new URLSearchParams(location.search).get('frame');
    if(frame!==null){tl.seek(Number(frame)/.85,false);tl.pause();}
    else if(reduced.matches){tl.progress(1);}
    else {gsap.delayedCall(.25,()=>timeline===tl&&tl.play());}
    document.documentElement.dataset.introReady='true';
    window.preloader={replay,duration:tl.duration()*.85,stages:Object.fromEntries(Object.entries(tl.labels).map(([k,v])=>[k,+(v*.85).toFixed(4)]))};
  }
  addEventListener('keydown',e=>{
    if(e.target instanceof HTMLElement && (e.target.isContentEditable || e.target.closest('input,textarea,select'))) return;
    if(e.key.toLowerCase()==='r'&&!e.ctrlKey&&!e.metaKey&&!e.altKey)replay();
  });
  // Only an unfinished introduction needs re-measuring. Afterwards the hero is sized in
  // viewport units, and mobile browsers fire resize whenever their address bar moves.
  addEventListener('resize',()=>{
    clearTimeout(restartTimer);
    if(document.documentElement.classList.contains('intro-complete'))return;
    restartTimer=setTimeout(()=>{if(!document.documentElement.classList.contains('intro-complete'))replay();},150);
  });
  document.addEventListener('visibilitychange',()=>{if(!timeline||reduced.matches)return;document.hidden?timeline.pause():timeline.resume()});
  Promise.all([document.fonts.ready,...all('.image').map(img=>img.decode().catch(()=>{}))]).then(()=>requestAnimationFrame(()=>requestAnimationFrame(replay)));
})();
