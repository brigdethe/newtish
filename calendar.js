/* Local date selection for the header. No booking is submitted here. */
(() => {
  const day = date => new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const key = date => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
  const fromKey = value => day(new Date(`${value}T12:00:00`));
  const same = (a,b) => Boolean(a && b && key(a) === key(b));
  const short = date => new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short'}).format(date);
  const nights = (start,end) => Math.round((Date.UTC(end.getFullYear(),end.getMonth(),end.getDate())-Date.UTC(start.getFullYear(),start.getMonth(),start.getDate()))/86400000);

  window.TishaStayCalendar = class {
    constructor({onChange,onContinue}) {
      this.today = day(new Date());
      this.month = new Date(this.today.getFullYear(),this.today.getMonth(),1);
      this.start = null;
      this.end = null;
      this.onChange = onChange;
      this.onContinue = onContinue;
      this.grid = document.getElementById('calendar-grid');
      this.previous = document.getElementById('month-previous');
      this.next = document.getElementById('month-next');
      this.continue = document.getElementById('check-availability');
      this.previous.addEventListener('click',()=>this.moveMonth(-1));
      this.next.addEventListener('click',()=>this.moveMonth(1));
      this.grid.addEventListener('click',event=>{
        const button = event.target.closest('button[data-date]');
        if (button && !button.disabled) this.choose(fromKey(button.dataset.date));
      });
      this.grid.addEventListener('keydown',event=>this.navigate(event));
      document.getElementById('dates-clear').addEventListener('click',()=>{
        this.start=null; this.end=null; this.render(); this.onChange(this.selection()); this.focus();
      });
      this.continue.addEventListener('click',()=>{
        if(this.start && this.end) this.onContinue(this.selection());
      });
      this.render();
    }

    selection() {
      return {start:this.start,end:this.end,nights:this.start&&this.end?nights(this.start,this.end):0};
    }

    choose(date) {
      if(date < this.today) return;
      if(!this.start || this.end || date <= this.start) { this.start=date; this.end=null; }
      else this.end=date;
      this.month=new Date(date.getFullYear(),date.getMonth(),1);
      this.render(key(date));
      this.onChange(this.selection());
    }

    moveMonth(direction) {
      const target=new Date(this.month.getFullYear(),this.month.getMonth()+direction,1);
      if(target < new Date(this.today.getFullYear(),this.today.getMonth(),1)) return;
      this.month=target;
      this.render();
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        this.monthMotion?.cancel();
        this.monthMotion=this.grid.animate([
          {opacity:.35,transform:`translateX(${direction*8}px)`},
          {opacity:1,transform:'translateX(0)'}
        ],{duration:220,easing:'cubic-bezier(.2,.7,.2,1)'});
      }
    }

    navigate(event) {
      const button=event.target.closest('button[data-date]');
      if(!button) return;
      const changes={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7};
      let delta=changes[event.key];
      const current=fromKey(button.dataset.date);
      if(event.key==='Home') delta=-current.getDay();
      if(event.key==='End') delta=6-current.getDay();
      if(delta===undefined) return;
      event.preventDefault();
      const target=new Date(current.getFullYear(),current.getMonth(),current.getDate()+delta);
      if(target < this.today) return;
      this.month=new Date(target.getFullYear(),target.getMonth(),1);
      this.render(key(target));
    }

    focus() {
      const target=this.grid.querySelector(`[data-date="${key(this.start || this.today)}"]`)
        || this.grid.querySelector('button:not(:disabled)');
      target?.focus({preventScroll:true});
    }

    render(focusKey) {
      const year=this.month.getFullYear(), month=this.month.getMonth();
      const label=new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric'}).format(this.month);
      document.getElementById('calendar-month').textContent=label;
      this.previous.disabled=year===this.today.getFullYear() && month===this.today.getMonth();
      const count=new Date(year,month+1,0).getDate(), offset=this.month.getDay();
      const cells=Math.max(35,Math.ceil((count+offset)/7)*7);
      let rows='';
      for(let i=0;i<cells;i++) {
        if(i%7===0) rows+='<tr>';
        const date=new Date(year,month,i-offset+1), value=key(date);
        const selected=same(date,this.start)||same(date,this.end);
        const classes=['calendar-day',date.getMonth()!==month?'is-outside':'',same(date,this.today)?'is-today':'',
          selected?'is-selected':'',this.start&&this.end&&date>this.start&&date<this.end?'is-in-range':''].filter(Boolean).join(' ');
        const spoken=new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(date);
        rows+=`<td><button type="button" class="${classes}" data-date="${value}" aria-label="${spoken}" aria-pressed="${selected}" ${date<this.today?'disabled':''}>${date.getDate()}</button></td>`;
        if(i%7===6) rows+='</tr>';
      }
      this.grid.innerHTML=`<table class="calendar-table" aria-label="${label}"><thead><tr>${['Su','Mo','Tu','We','Th','Fr','Sa'].map(d=>`<th scope="col">${d}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
      this.continue.disabled=!(this.start&&this.end);
      document.getElementById('calendar-instruction').textContent=this.start&&!this.end?'Now choose your check-out date':'When would you like to stay?';
      const selection=document.getElementById('calendar-selection');
      selection.hidden=!this.start;
      document.getElementById('selected-stay').textContent=this.start
        ? this.end?`${short(this.start)} — ${short(this.end)} · ${nights(this.start,this.end)} ${nights(this.start,this.end)===1?'night':'nights'}`:`Check in: ${short(this.start)}`:'';
      if(focusKey) {
        const selected=this.grid.querySelector(`[data-date="${focusKey}"]`);
        selected?.focus({preventScroll:true});
        if(selected && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
          selected.animate([{opacity:.6,transform:'scale(.94)'},{opacity:1,transform:'scale(1)'}],
            {duration:160,easing:'cubic-bezier(.2,.7,.2,1)'});
        }
      }
    }
  };
})();
