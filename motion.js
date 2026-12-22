(() => {
  const root = document.documentElement;
  const header = document.querySelector('.header');
  const hero = document.querySelector('.hero');
  const scene = document.querySelector('.scene');
  const about = document.querySelector('#about');
  const nav = document.querySelector('#nav');
  const menu = document.querySelector('.menu');
  const chapter = document.querySelector('#chapter-num');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = window.matchMedia('(max-width: 600px)');
  const menuBreakpoint = window.matchMedia('(max-width: 820px)');
  const sections = [...document.querySelectorAll('main>section')];
  const rail = document.querySelector('.chapter-rail');
  const night=document.querySelector('#night');
  const clamp = (v,min=0,max=1) => Math.min(max,Math.max(min,v));
  let queued = false;
  function paint(){
    queued = false;
    const y = window.scrollY, h = window.innerHeight, top2 = scene.getBoundingClientRect().top;
    const stage = clamp(y / Math.max(1, hero.offsetHeight-h));
    const entering = clamp(1-top2/h);
    let index=0, paper=false;
    sections.forEach((s,i)=>{const box=s.getBoundingClientRect();if(box.top<h*.48)index=i;if(box.top<45&&box.bottom>45)paper=s.classList.contains('editorial')});
    const active=sections[index]?.id || 'start';
    header.classList.toggle('scrolled',y>45);
    header.classList.toggle('on-paper',paper);
    rail.classList.toggle('on-paper',paper);
    chapter.textContent=String(index+1).padStart(2,'0');
    nav.querySelectorAll('a').forEach(a=>{
      if(a.getAttribute('href')==='#'+active) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    });
    const movement = reduce.matches?0:1;
    const amount = mobile.matches?.55:1;
    root.style.setProperty('--hero-shift',(-stage*22*movement*amount)+'px');
    root.style.setProperty('--hero-scale',1.015+stage*.095*movement*amount);
    root.style.setProperty('--hero-copy',(-stage*46*movement*amount)+'px');
    root.style.setProperty('--hero-opacity',1-stage*.46*movement);
    root.style.setProperty('--scene-shift',((1-entering)*-25*movement*amount)+'px');
    root.style.setProperty('--scene-copy',((1-entering)*52*movement*amount)+'px');
    root.style.setProperty('--night-shift',((clamp(1-night.getBoundingClientRect().top/h)*2-1)*16*movement*amount)+'px');
    root.style.setProperty('--scroll',clamp(y/Math.max(1,document.documentElement.scrollHeight-h))*100+'%');
  }
  function schedule(){if(!queued){queued=true;requestAnimationFrame(paint)}}
  function setMenu(open, focusBack=false){
    menu.setAttribute('aria-expanded',String(open));
    menu.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню');
    nav.classList.toggle('open',open);
    if(focusBack)menu.focus();
  }
  menu.addEventListener('click',()=>setMenu(menu.getAttribute('aria-expanded')!=='true'));
  nav.addEventListener('click',e=>{const link=e.target.closest('a');if(!link)return;const wasOpen=menu.getAttribute('aria-expanded')==='true';setMenu(false);if(wasOpen)document.querySelector(link.getAttribute('href'))?.focus({preventScroll:true})});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true')setMenu(false,true)});
  document.addEventListener('click',e=>{if(!header.contains(e.target)&&menu.getAttribute('aria-expanded')==='true')setMenu(false)});
  mobile.addEventListener('change',schedule);
  menuBreakpoint.addEventListener('change',()=>{setMenu(false);schedule()});
  document.querySelectorAll('a[href="#credits"]').forEach(a=>a.addEventListener('click',()=>{document.querySelector('#credits').open=true}));
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule,{passive:true});
  reduce.addEventListener('change',schedule);
  paint();
})();



