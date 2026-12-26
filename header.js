(() => {
  const $=selector=>document.querySelector(selector);
  const header=$('#site-header'),scrim=$('#header-scrim');
  const panels={menu:$('#hotel-menu'),dates:$('#booking-calendar'),guest:$('#guest-panel'),support:$('#support-panel'),detail:$('#header-detail')};
  let active=null,returnFocus=null,guests=1,rooms=null,roomType=null;
  let panelMotion=null,scrimMotion=null;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const benefits=$('#benefits-card');
  const animated=[benefits,...Object.values(panels)];

  function setPanel(name,trigger,focus=false,instant=false,updateContent) {
    if(trigger) {
      const toggle={menu:$('#menu-toggle'),dates:$('#dates-toggle'),guest:$('#guest-hub'),support:$('#guest-support')};
      const insidePanel=trigger.closest('#hotel-menu,#booking-calendar,#guest-panel,#support-panel,#header-detail');
      returnFocus=insidePanel ? toggle[name==='detail'?active:name] || $('#dates-toggle') : trigger;
    }
    active=name;
    window.dispatchEvent(new CustomEvent('tisha:header-state',{detail:{open:Boolean(name)}}));
    panelMotion?.kill();scrimMotion?.kill();
    const useMotion=!instant&&!reduced.matches;
    gsap.killTweensOf(animated);
    const readBox=element=>{
      const style=getComputedStyle(element);
      return {height:element.hidden?0:element.getBoundingClientRect().height,
        opacity:element.hidden?0:Number(style.opacity),
        paddingTop:element.hidden?0:parseFloat(style.paddingTop)||0,
        paddingBottom:element.hidden?0:parseFloat(style.paddingBottom)||0,
        marginBottom:parseFloat(style.marginBottom)||0,visible:!element.hidden,
        scrollTop:element.scrollTop};
    };
    const before=new Map(animated.map(element=>[element,readBox(element)]));
    const visible=new Set(name?[panels[name]]:[]);
    if(!['menu','dates','detail'].includes(name)) visible.add(benefits);
    updateContent?.();
    // Measure the destination layout synchronously, before the browser paints.
    // The children, rather than the stack, own the expansion and collapse.
    gsap.set(animated,{clearProps:'height,opacity,transform,overflowY,marginBottom,paddingTop,paddingBottom,flexShrink'});
    animated.forEach(element=>{element.hidden=!visible.has(element);element.inert=!visible.has(element);});
    const after=new Map(animated.map(element=>[element,readBox(element)]));
    const focusPanel=()=>{
      if(focus && name==='dates') calendar.focus();
      else if(focus && name) panels[name].querySelector('button')?.focus({preventScroll:true});
    };
    if(useMotion) {
      panelMotion=gsap.timeline({onComplete:()=>{
        animated.forEach(element=>{
          element.hidden=!visible.has(element);
          gsap.set(element,{clearProps:'height,opacity,overflowY,marginBottom,paddingTop,paddingBottom,flexShrink'});
        });
        focusPanel();
      }});
      animated.forEach(element=>{
        const from=before.get(element),to=after.get(element);
        if(!from.visible&&!to.visible) return;
        const gap=parseFloat(getComputedStyle(element.parentElement).rowGap)||8;
        element.hidden=false;
        element.inert=!to.visible;
        gsap.set(element,{height:from.height,opacity:from.opacity,
          paddingTop:from.paddingTop,paddingBottom:from.paddingBottom,
          marginBottom:from.visible?from.marginBottom:-gap,overflowY:'hidden',flexShrink:0});
        element.scrollTop=from.visible?from.scrollTop:0;
        panelMotion.to(element,{height:to.height,opacity:to.visible?1:0,
          paddingTop:to.paddingTop,paddingBottom:to.paddingBottom,
          marginBottom:to.visible?0:-gap,duration:.42,ease:'power2.inOut'},0);
      });
    } else focusPanel();
    if(name) {
      const wasHidden=scrim.hidden;scrim.hidden=false;
      if(useMotion) scrimMotion=gsap.fromTo(scrim,{opacity:wasHidden?0:Number(getComputedStyle(scrim).opacity)},
        {opacity:1,duration:.3,ease:'power2.out'});
      else gsap.set(scrim,{opacity:1});
    } else if(useMotion && !scrim.hidden) {
      scrimMotion=gsap.to(scrim,{opacity:0,duration:.28,ease:'power1.out',onComplete:()=>scrim.hidden=true});
    } else { scrim.hidden=true;gsap.set(scrim,{clearProps:'opacity'}); }
    const menu=$('#menu-toggle');
    menu.setAttribute('aria-expanded',String(name==='menu'));
    menu.setAttribute('aria-label',name==='menu'?'Close menu':'Open menu');
    $('#dates-toggle').setAttribute('aria-expanded',String(name==='dates'));
    $('#book-stay').setAttribute('aria-expanded',String(name==='dates'));
    $('#guest-hub').setAttribute('aria-expanded',String(name==='guest'));
    $('#guest-support').setAttribute('aria-expanded',String(name==='support'));
  }

  function closePanel(restore=true,instant=false) {
    setPanel(null,undefined,false,instant);
    if(restore && returnFocus?.isConnected && !returnFocus.closest('[hidden]')) returnFocus.focus({preventScroll:true});
  }

  const calendar=new window.TishaStayCalendar({
    onChange:({start,end})=>{
      const format=date=>new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short'}).format(date);
      $('#dates-summary').textContent=start?`${format(start)} – ${end?format(end):'Out'}`:'Check in – Out';
    },
    onContinue:selection=>showStay(selection)
  });

  const topics={
    hotel:{title:'A warm welcome. A memorable stay.',body:'<p>Welcome to Tisha Hotel. Start planning your stay by choosing your preferred dates and the number of guests.</p><button class="availability-button" data-action="dates">Plan your stay </button>'},
    booking:{title:'Booking with Tisha.',body:'<p>Choose your preferred check-in and check-out dates and let us know how many guests will be staying.</p><p>Room availability, payment arrangements and arrival details are confirmed with the hotel. For an existing reservation, keep your booking confirmation handy.</p><button class="availability-button" data-action="dates">Choose your dates </button>'},
    arrival:{title:'Before you arrive.',body:'<p>Refer to your booking confirmation for your arrival details and the hotel’s contact information.</p><p>If you have a special request or expect to arrive late, speak with the hotel team before your stay.</p><button class="availability-button" data-action="guest">Guest information </button>'},
    payments:{title:'Payment information.',body:'<p>Ask the hotel team about cash and mobile money payment options for your reservation.</p><p>Confirm payment instructions and any balance directly with the hotel using the contact details on your booking confirmation.</p><button class="availability-button" data-topic="booking">Booking information </button>'}
  };

  function showTopic(topic,trigger) {
    const content=topics[topic];
    if(!content) return;
    setPanel('detail',trigger,true,false,()=>{
      $('#detail-title').textContent=content.title;
      $('#detail-body').innerHTML=content.body;
    });
  }

  function showStay({start,end,nights}) {
    const format=date=>new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric'}).format(date);
    $('#detail-title').textContent='Your stay at Tisha.';
    $('#detail-body').innerHTML=`<dl class="stay-summary">${roomType?`<div><dt>Room type</dt><dd>${roomType}</dd></div>`:''}${rooms?`<div><dt>Rooms</dt><dd>${rooms}</dd></div>`:''}<div><dt>Check in</dt><dd>${format(start)}</dd></div><div><dt>Check out</dt><dd>${format(end)}</dd></div><div><dt>Stay</dt><dd>${nights} ${nights===1?'night':'nights'}</dd></div><div><dt>Guests</dt><dd>${guests}</dd></div></dl><p>These are your preferred stay dates. Room availability and booking arrangements are confirmed with the hotel.</p><button class="availability-button" data-action="dates">Change dates </button>`;
    setPanel('detail',$('#dates-toggle'),true);
  }

  $('#menu-toggle').addEventListener('click',event=>{
    if(active==='menu') closePanel();
    else setPanel('menu',event.currentTarget,event.detail===0);
  });
  header.addEventListener('click',event=>{
    const button=event.target.closest('button[data-action],button[data-topic],button[data-close-panel]');
    if(!button) return;
    if(button.hasAttribute('data-close-panel')) return closePanel();
    if(button.dataset.topic) return showTopic(button.dataset.topic,button);
    const action=button.dataset.action;
    if(action===active) closePanel();
    else setPanel(action,button,event.detail===0);
  });
  $('#detail-close').addEventListener('click',()=>closePanel());
  scrim.addEventListener('click',()=>closePanel());
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape' && active) { event.preventDefault();closePanel(); }
  });
  function changeGuests(delta) {
    guests=Math.max(1,guests+delta);
    $('#guest-count').value=String(guests);
    $('#guest-minus').disabled=guests===1;
    if(!reduced.matches) {
      const count=$('#guest-count');gsap.killTweensOf(count);
      gsap.fromTo(count,{y:delta>0?3:-3,opacity:.5},{y:0,opacity:1,duration:.18,ease:'power2.out',
        onComplete:()=>gsap.set(count,{clearProps:'transform,opacity'})});
    }
  }
  $('#guest-minus').addEventListener('click',()=>changeGuests(-1));
  $('#guest-plus').addEventListener('click',()=>changeGuests(1));
  window.addEventListener('tisha:intro-start',()=>{
    closePanel(false,true);header.inert=true;header.setAttribute('aria-hidden','true');
  });
  function revealHeader() { header.inert=false;header.removeAttribute('aria-hidden'); }
  window.addEventListener('tisha:intro-complete',revealHeader);
  window.addEventListener('tisha:open-header',event=>{
    const action=event.detail.action;
    if(['1','2','3','4+'].includes(event.detail.rooms))rooms=event.detail.rooms;
    if(['Junior Suite','Standard Room','Master Room'].includes(event.detail.roomType))roomType=event.detail.roomType;
    if(action==='dates'||action==='guest')setPanel(action,event.detail.trigger|| (action==='dates'?$('#dates-toggle'):$('#guest-hub')),true);
    else showTopic(action,$('#menu-toggle'));
  });
  if(document.documentElement.classList.contains('intro-complete')) revealHeader();
})();
