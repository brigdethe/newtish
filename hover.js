(() => {
  const selector='button,a[href],[role="button"],label:has(input[type="radio"]),label:has(input[type="checkbox"])';
  const automaticNames=new WeakSet(),icons=new WeakSet();

  function accessibleText(element){
    const parts=[];
    function read(node){
      if(node.nodeType===Node.TEXT_NODE){if(node.data.trim())parts.push(node.data);return;}
      if(node.nodeType!==Node.ELEMENT_NODE)return;
      if(node.classList.contains('roll-label')){parts.push(node.textContent);return;}
      if(node.matches('svg,[aria-hidden="true"],script,style'))return;
      node.childNodes.forEach(read);
    }
    read(element);return parts.join(' ').replace(/\s+/g,' ').trim();
  }

  function decorate(control){
    const name=accessibleText(control);
    if(name){
      const namedControl=control.matches('label')?control.querySelector('input'):control;
      if(!namedControl.hasAttribute('aria-label'))automaticNames.add(namedControl);
      if(automaticNames.has(namedControl)&&namedControl.getAttribute('aria-label')!==name)namedControl.setAttribute('aria-label',name);
      const walker=document.createTreeWalker(control,NodeFilter.SHOW_TEXT,{
        acceptNode:node=>node.data.trim()&&!node.parentElement.closest('.roll-label,svg,script,style,textarea,output')?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT
      });
      const textNodes=[];while(walker.nextNode())textNodes.push(walker.currentNode);
      textNodes.forEach(node=>{
        const line=document.createElement('span');line.className='roll-label';line.setAttribute('aria-hidden','true');
        Array.from(node.data).forEach((char,index)=>{
          const letter=document.createElement('span');letter.className='roll-char';letter.textContent=char;
          letter.dataset.char=char;letter.style.setProperty('--char-index',index);line.append(letter);
        });
        node.replaceWith(line);
      });
      control.classList.add('has-roll');
    }
    if(icons.has(control))return;
    const svg=control.querySelector(':scope > svg');
    if(svg){
      const window=document.createElement('span'),track=document.createElement('span');
      window.className='roll-icon';track.className='roll-icon-track';window.setAttribute('aria-hidden','true');
      const clone=svg.cloneNode(true);clone.classList.add('roll-icon-copy');
      svg.before(window);track.append(svg,clone);window.append(track);
      control.classList.add('has-roll');icons.add(control);
    }else if(control.id==='menu-toggle'){
      const window=document.createElement('div'),track=document.createElement('div'),glyph=document.createElement('div');
      window.className='roll-menu-window';track.className='roll-icon-track';glyph.className='roll-menu-glyph';
      window.setAttribute('aria-hidden','true');
      glyph.append(...control.children);const clone=glyph.cloneNode(true);clone.classList.add('roll-icon-copy');
      track.append(glyph,clone);window.append(track);control.append(window);
      control.classList.add('has-roll');icons.add(control);
    }
  }
  function refresh(root){
    if(root.nodeType!==Node.ELEMENT_NODE&&root!==document)return;
    if(root.matches?.(selector))decorate(root);
    root.querySelectorAll(selector).forEach(decorate);
  }
  refresh(document);
  // Date selection and information panels replace their labels after loading.
  const observer=new MutationObserver(records=>{
    const controls=new Set(),roots=new Set();
    records.forEach(record=>{
      const parent=record.target.nodeType===Node.ELEMENT_NODE?record.target:record.target.parentElement;
      const control=parent?.closest(selector);if(control)controls.add(control);
      record.addedNodes.forEach(node=>{if(node.nodeType===Node.ELEMENT_NODE&&!node.matches('.roll-label,.roll-char,.roll-icon,.roll-icon-track,.roll-menu-window'))roots.add(node);});
    });
    roots.forEach(refresh);controls.forEach(decorate);
  });
  observer.observe(document.body,{childList:true,subtree:true,characterData:true});
})();
