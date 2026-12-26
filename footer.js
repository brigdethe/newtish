(() => {
  const $=selector=>document.querySelector(selector);
  const end=$('#page-end'),header=$('#site-header'),dialog=$('#footer-dialog');
  const title=$('#footer-dialog-title'),body=$('#footer-dialog-body');
  const enquiry=$('#enquiry-dialog'),form=$('#contact-form');
  const formHome=document.createComment('Contact form position');
  form.before(formHome);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const photo=$('.footer-photo');
  let frame=0;
  const revealEnd=()=>{end.inert=false;end.removeAttribute('aria-hidden');};
  window.addEventListener('tisha:intro-complete',revealEnd);
  window.addEventListener('tisha:intro-start',()=>{
    window.scrollTo({top:0,behavior:'instant'});
    end.inert=true;end.setAttribute('aria-hidden','true');
    header.classList.remove('is-scrolled-away');
    if(dialog.open)dialog.close();
    if(enquiry.open){enquiry.close();restoreForm();}
  });
  if(document.documentElement.classList.contains('intro-complete'))revealEnd();
  $('#footer-year').textContent=String(new Date().getFullYear());

  const reveals=end.querySelectorAll('.contact-title > *,.contact-kind,.contact-field,.contact-form-bottom');
  if(!reduced.matches&&'IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(!entry.isIntersecting)return;
      entry.target.style.opacity='';
      entry.target.animate([{opacity:0,transform:'translateY(24px)'},{opacity:1,transform:'translateY(0)'}],{
        duration:850,easing:'cubic-bezier(.22,.68,0,1.01)',fill:'both'
      });
      observer.unobserve(entry.target);
    }),{threshold:.25});
    reveals.forEach(element=>{element.style.opacity='0';observer.observe(element);});
  }

  function scrollToTarget(target){
    target.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'start'});
  }
  end.addEventListener('click',event=>{
    if(event.target.closest('[data-footer-enquire]')){openEnquiry();return;}
    const anchor=event.target.closest('a[href="#contact"]');
    if(anchor){event.preventDefault();scrollToTarget($('#contact'));return;}
    const action=event.target.closest('[data-footer-action]');
    if(action){
      window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
      header.classList.remove('is-scrolled-away');
      window.dispatchEvent(new CustomEvent('tisha:open-header',{detail:{action:action.dataset.footerAction}}));
      return;
    }
    const info=event.target.closest('[data-footer-info]');
    if(info)showInfo(info.dataset.footerInfo);
  });
  $('#footer-top').addEventListener('click',()=>{
    header.classList.remove('is-scrolled-away');
    window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
  });
  function openDialog(){
    if(!dialog.open)dialog.showModal();
    if(!reduced.matches)dialog.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'translateY(0)'}],{duration:240,easing:'cubic-bezier(.2,.7,.2,1)'});
  }
  function openEnquiry(){
    $('#enquiry-form-slot').append(form);
    enquiry.showModal();document.documentElement.classList.add('enquiry-open');
    if(!reduced.matches){
      enquiry.animate([{opacity:0},{opacity:1}],{duration:500,easing:'ease-out'});
      $('.enquiry-sheet').animate([{transform:'translateX(105%)'},{transform:'translateX(0)'}],{duration:850,easing:'cubic-bezier(.22,.68,0,1.01)'});
    }
  }
  function restoreForm(){formHome.after(form);document.documentElement.classList.remove('enquiry-open');}
  function closeEnquiry(){
    if(enquiry.dataset.closing)return;
    enquiry.dataset.closing='true';
    const finish=()=>{enquiry.close();restoreForm();delete enquiry.dataset.closing;};
    if(reduced.matches){finish();return;}
    const exit=enquiry.animate([{opacity:1},{opacity:0}],{duration:400,easing:'ease-in'});
    $('.enquiry-sheet').animate([{transform:'translateX(0)'},{transform:'translateX(105%)'}],{duration:400,easing:'cubic-bezier(.4,0,.6,1)'});
    exit.finished.then(finish,finish);
  }
  window.addEventListener('tisha:open-enquiry',()=>{if(!enquiry.open)openEnquiry();});
  $('#enquiry-close').addEventListener('click',closeEnquiry);
  enquiry.addEventListener('cancel',event=>{event.preventDefault();closeEnquiry();});
  enquiry.addEventListener('click',event=>{if(event.target.closest('[data-footer-info="privacy"]'))showInfo('privacy');});
  function showInfo(topic){
    title.textContent=topic==='privacy'?'Your privacy.':'Stay connected.';
    body.replaceChildren();
    const p=document.createElement('p');
    p.textContent=topic==='privacy'
      ?'The contact form currently lets you prepare and review a message. It does not transmit your details or store them after you leave this page.'
      :'Our official social channels will be linked here soon. You can use the contact section to prepare an enquiry about your stay.';
    body.append(p);openDialog();
  }
  function closeInfo(){
    if(dialog.dataset.closing)return;
    if(reduced.matches){dialog.close();return;}
    dialog.dataset.closing='true';
    dialog.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(10px)'}],{duration:200,easing:'ease-in'}).finished.then(()=>{dialog.close();delete dialog.dataset.closing;});
  }
  $('#footer-dialog-close').addEventListener('click',closeInfo);
  dialog.addEventListener('cancel',event=>{event.preventDefault();closeInfo();});
  dialog.addEventListener('click',event=>{
    const rect=dialog.getBoundingClientRect();
    if(event.target===dialog&&(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom))closeInfo();
  });
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if(!form.reportValidity())return;
    const data=new FormData(form);
    title.textContent='Your message.';body.replaceChildren();
    const summary=document.createElement('dl');
    for(const[label,value]of [['Type',data.get('kind')],['Name',data.get('name')],['Phone',data.get('phone')||'Not provided'],['E-mail',data.get('email')]]){
      const row=document.createElement('div'),term=document.createElement('dt'),detail=document.createElement('dd');
      term.textContent=label;detail.textContent=value;row.append(term,detail);summary.append(row);
    }
    const message=document.createElement('p');message.textContent=data.get('comment');
    const note=document.createElement('p');note.textContent='Your message is ready to review. It has not been sent; online enquiries are not connected yet.';
    body.append(summary,message,note);openDialog();
  });
  const comment=$('#contact-comment');
  comment.addEventListener('input',()=>{
    const field=comment.closest('.contact-field');
    comment.style.height='0px';
    const height=Math.max(46,Math.min(comment.scrollHeight+1,240));
    comment.style.height='100%';
    if(reduced.matches)field.style.height=`${height}px`;
    else gsap.to(field,{height,duration:.25,ease:'power2.out',overwrite:true});
  });
  function updateHeader(){
    frame=0;
    header.classList.toggle('is-scrolled',scrollY>0);
    header.style.setProperty('--header-scroll',`${Math.max(0,scrollY)}px`);
    const rect=photo.getBoundingClientRect();
    if(rect.top<innerHeight&&rect.bottom>0){
      const progress=Math.max(0,Math.min(1,(innerHeight-rect.top)/rect.height));
      const shift=reduced.matches?0:-(1-progress)*rect.height*.6;
      photo.style.setProperty('--photo-shift',`${shift.toFixed(2)}px`);
    }
  }
  window.addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(updateHeader);},{passive:true});
  window.addEventListener('resize',()=>{if(!frame)frame=requestAnimationFrame(updateHeader);});
  document.addEventListener('focusin',event=>{if(header.contains(event.target))header.classList.remove('is-scrolled-away');});
})();
