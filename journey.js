(() => {
  'use strict';
  const q = s => document.querySelector(s);
  const qa = s => [...document.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const credits = window.ALTITUDE_CREDITS || [];
  const base = [
    {key:'morning',label:'Утро над Тянь-Шанем',author:'Tadeáš Gregor',license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',source:'https://commons.wikimedia.org/wiki/File:View_on_central_Tien-Shan_from_Eastern_Taldysu_pass_(4400_m),_morning_view.jpg'},
    {key:'gorge',label:'Ущелье Ала-Арча',author:'Nikolai Bulykin',license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',source:'https://commons.wikimedia.org/wiki/File:%D0%90%D0%BB%D0%B0-%D0%90%D1%80%D1%87%D0%B0_%D1%81%D0%B2%D0%B5%D1%80%D1%85%D1%83_%281%29.jpg'}
  ];
  const photo = new Map([...base,...credits].map(item=>[item.key,item]));
  const locations = [
    {key:'gorge',name:'Ала-Арча',region:'ЧУЙСКАЯ ОБЛАСТЬ',description:'Горная река, скалистые склоны и хвойные леса.'},
    {key:'songkol',name:'Сон-Куль',region:'НАРЫНСКАЯ ОБЛАСТЬ',description:'Просторные высокогорные пастбища, юрты и открытый горизонт близ озера.'},
    {key:'issyk',name:'Иссык-Куль',region:'ИССЫК-КУЛЬСКАЯ ОБЛАСТЬ',description:'С южного берега видны синяя гладь озера и горы на противоположной стороне.'},
    {key:'karakol',name:'Каракол',region:'ИССЫК-КУЛЬСКАЯ ОБЛАСТЬ',description:'Долины и заснеженные вершины Тянь-Шаня в окрестностях Каракола.'}
  ];
  const fmt = n => String(n).padStart(2,'0');
  let current = 0;

  function animate(el) {
    if (reduced.matches) return;
    el.classList.remove('is-changing');
    void el.offsetWidth;
    el.classList.add('is-changing');
  }
  function selectLocation(index, initial=false) {
    current = (index + locations.length) % locations.length;
    const item = locations[current], info=photo.get(item.key);
    const n=fmt(current+1);
    qa('[data-location]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.location)===current)));
    qa('[data-route]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.route)===current)));
    q('#location-number').textContent=n+' / '+item.region;
    q('#location-name').replaceChildren(document.createTextNode(item.name),Object.assign(document.createElement('span'),{textContent:'.'}));
    q('#location-description').textContent=item.description;
    q('#location-credit').textContent='ФОТО: '+(info?.author ?? '').toUpperCase();
    q('#route-kicker').textContent='СТАНЦИЯ '+n+' / 04';
    q('#route-name').textContent=item.name;
    q('#route-description').textContent=item.description;
    q('#location-status').textContent=item.name+'. '+item.description;
    const pic=q('#location-picture'), img=pic.querySelector('img');
    pic.querySelector('source').srcset='assets/'+item.key+'-mobile-sm.webp 640w, assets/'+item.key+'-mobile.webp 1000w';
    img.srcset='assets/'+item.key+'-medium.webp 1440w, assets/'+item.key+'-large.webp 1920w, assets/'+item.key+'.webp '+(item.key==='gorge'?2870:2880)+'w';
    img.sizes='90vw';
    img.src='assets/'+item.key+'.webp';
    img.alt=info?.label ?? item.name;
    const route=q('#route-image'); route.src='assets/'+item.key+'-thumb.webp'; route.alt=img.alt;
    if(!initial){ animate(pic); animate(route); }
  }
  qa('[data-location]').forEach(btn=>btn.addEventListener('click',()=>selectLocation(Number(btn.dataset.location))));
  qa('[data-route]').forEach(btn=>btn.addEventListener('click',()=>selectLocation(Number(btn.dataset.route))));
  q('#location-prev').addEventListener('click',()=>selectLocation(current-1));
  q('#location-next').addEventListener('click',()=>selectLocation(current+1));
  q('#route-next').addEventListener('click',()=>selectLocation(current+1));
  selectLocation(0,true);

  // Static links preserve discoverability and allow access to photos without JS.
  const cards=qa('.gallery-card'), dialog=q('#lightbox');
  const entries=cards.map(card=>photo.get(card.dataset.photo));
  let activePhoto=0, opener=null;
  cards.forEach((card,i)=>card.addEventListener('click',event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0)return;
    event.preventDefault();opener=card;showPhoto(i);dialog.showModal();
    document.body.classList.add('lightbox-open');q('#lightbox-close').focus();
  }));
  function showPhoto(index){
    activePhoto=(index+entries.length)%entries.length;
    const item=entries[activePhoto];
    q('#lightbox-img').src='assets/'+item.key+'.webp';q('#lightbox-img').alt=item.label;
    q('#lightbox-title').textContent=item.label;
    q('#lightbox-credit').textContent=item.author+' · '+item.license;
    q('#lightbox-index').textContent=fmt(activePhoto+1)+' / '+fmt(entries.length);
  }
  q('#lightbox-close').addEventListener('click',()=>dialog.close());
  q('#lightbox-prev').addEventListener('click',()=>showPhoto(activePhoto-1));
  q('#lightbox-next').addEventListener('click',()=>showPhoto(activePhoto+1));
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  dialog.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();showPhoto(activePhoto+(e.key==='ArrowLeft'?-1:1))}
  });
  // Brief entrance motion, never hides content or blocks normal scrolling.
  if ('IntersectionObserver' in window) {
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries)if(entry.isIntersecting){
        if(!reduced.matches)entry.target.classList.add('entered');
        observer.unobserve(entry.target);
      }
    },{threshold:.15});
    qa('.section-heading, .gallery-card, .night-copy').forEach(el=>observer.observe(el));
  }
  let startTouch=null;
  const touchArea=q('.lightbox-image');
  touchArea.addEventListener('touchstart',e=>{if(e.touches.length===1)startTouch={x:e.touches[0].clientX,y:e.touches[0].clientY};else startTouch=null},{passive:true});
  touchArea.addEventListener('touchend',e=>{
    if(!startTouch)return;
    const dx=e.changedTouches[0].clientX-startTouch.x,dy=e.changedTouches[0].clientY-startTouch.y;
    startTouch=null;
    if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)showPhoto(activePhoto+(dx<0?1:-1));
  },{passive:true});
  touchArea.addEventListener('touchcancel',()=>{startTouch=null},{passive:true});
  dialog.addEventListener('close',()=>{document.body.classList.remove('lightbox-open');opener?.focus({preventScroll:true});opener=null});
})();

