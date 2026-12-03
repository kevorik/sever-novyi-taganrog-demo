(() => {
 'use strict';
 const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
 const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
 const animations=new Set(),elementAnimations=new WeakMap();
 const easing='cubic-bezier(.22, 1, .36, 1)';
 function animate(element,keyframes,options={}){
  if(!element||reducedMotion.matches||typeof element.animate!=='function')return;
  elementAnimations.get(element)?.cancel();
  const animation=element.animate(keyframes,{duration:420,easing,fill:'backwards',...options});
  elementAnimations.set(element,animation);animations.add(animation);
  animation.finished.then(()=>animations.delete(animation),()=>animations.delete(animation));
  return animation;
 }
 function revealRows(elements){elements.forEach((element,index)=>animate(element,[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'translateY(0)'}],{duration:360,delay:Math.min(index*35,180)}));}
 reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches){animations.forEach(animation=>animation.cancel());animations.clear();}});
 // One coordinated entrance. The page remains visible if motion or JavaScript is unavailable.
 if(!location.hash&&window.scrollY<100){
  [$('.hero-location'),$('#hero-title'),$('.hero-description'),$('.hero-actions'),$('.hero-rating')].forEach((el,i)=>animate(el,[{opacity:0,transform:'translateY(22px)'},{opacity:1,transform:'translateY(0)'}],{duration:650,delay:70+i*90}));
  const heroPhoto=$('.hero-main-photo'),radius=getComputedStyle(heroPhoto).borderRadius;
  animate(heroPhoto,[{opacity:0,clipPath:`inset(5% 0 0 0 round ${radius})`,transform:'translateY(20px)'},{opacity:1,clipPath:`inset(0 round ${radius})`,transform:'translateY(0)'}],{duration:950,delay:110});
  animate($('.hero-detail-photo'),[{opacity:0,transform:'translateY(25px) rotate(-4deg)'},{opacity:1,transform:'translateY(0) rotate(0)'}],{duration:850,delay:370});
  animate($('.hero-flower'),[{opacity:0,transform:'rotate(-35deg) scale(.7)'},{opacity:1,transform:'rotate(15deg) scale(1)'}],{duration:1000,delay:250});
 }
 const menu=$('#mobile-menu'),menuButton=$('.menu-toggle');
 function closeMenu(){menu.hidden=true;menuButton.setAttribute('aria-expanded','false');menuButton.setAttribute('aria-label','Открыть меню');}
 menuButton.addEventListener('click',()=>{menu.hidden=!menu.hidden;menuButton.setAttribute('aria-expanded',String(!menu.hidden));menuButton.setAttribute('aria-label',menu.hidden?'Открыть меню':'Закрыть меню');if(!menu.hidden)animate(menu,[{opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'translateY(0)'}],{duration:240});});
 menu.addEventListener('click',e=>{if(e.target.closest('a'))closeMenu();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){closeMenu();menuButton.focus();}});
 document.addEventListener('click',e=>{if(!menu.hidden&&!e.target.closest('.header'))closeMenu();});
 window.matchMedia('(min-width:901px)').addEventListener('change',e=>{if(e.matches)closeMenu();});
 const search=$('#service-search'),priceRows=$$('.service-row'),categoryButtons=$$('[data-price-category]'),more=$('#more-services');
 let category=categoryButtons[0]?.dataset.priceCategory,expanded=false;
 const normalize=s=>s.toLocaleLowerCase('ru').replaceAll('ё','е').replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim();
 function filterPrices(animateChange=false){
  const query=normalize(search.value),tokens=query.split(' ').filter(Boolean);
  const matching=priceRows.filter(row=>tokens.length?tokens.every(t=>normalize(row.dataset.search).includes(t)):row.dataset.category===category);
  priceRows.forEach(row=>row.hidden=true);
  const limit=tokens.length||expanded?matching.length:6;
  matching.slice(0,limit).forEach(row=>row.hidden=false);
  categoryButtons.forEach(b=>b.setAttribute('aria-pressed',String(!tokens.length&&b.dataset.priceCategory===category)));
  $('#service-count').textContent=tokens.length?`Найдено: ${matching.length}`:`Услуг: ${matching.length}`;
  $('#price-empty').hidden=matching.length>0;
  $('#clear-search').hidden=!search.value;
  more.hidden=tokens.length>0||expanded||matching.length<=6;
  more.textContent=`Показать все услуги (${matching.length})`;
  $$('[data-category-preview]').forEach(p=>p.hidden=p.dataset.categoryPreview!==category);
  if(animateChange){revealRows(matching.slice(0,limit));animate($('[data-category-preview]:not([hidden])'),[{opacity:.25,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:380});}
 }
 categoryButtons.forEach(b=>b.addEventListener('click',()=>{category=b.dataset.priceCategory;search.value='';expanded=false;filterPrices(true);}));
 search.addEventListener('input',()=>filterPrices());
 $('#clear-search').addEventListener('click',()=>{search.value='';filterPrices();search.focus();});
 more.addEventListener('click',()=>{const added=priceRows.filter(r=>r.hidden&&r.dataset.category===category);expanded=true;filterPrices();revealRows(added);added[0]?.querySelector('a')?.focus({preventScroll:true});});
 filterPrices();
 const galleryItems=$$('.gallery-item'),galleryFilters=$$('[data-gallery-filter]'),moreWorks=$('#more-works');
 let galleryCategory='all',galleryExpanded=false;
 function filterGallery(animateChange=false){
  const before=new Map(animateChange?galleryItems.filter(x=>!x.hidden).map(x=>[x,x.getBoundingClientRect()]):[]);
  const matching=galleryItems.filter(x=>galleryCategory==='all'||x.dataset.galleryCategory===galleryCategory);
  galleryItems.forEach(x=>x.hidden=true);const visible=matching.slice(0,galleryExpanded?matching.length:6);visible.forEach(x=>x.hidden=false);
  moreWorks.hidden=galleryExpanded||matching.length<=6;galleryFilters.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.galleryFilter===galleryCategory)));
  if(animateChange){const positions=visible.map(el=>[el,el.getBoundingClientRect()]);positions.forEach(([el,rect],index)=>{const prev=before.get(el);animate(el,[{opacity:prev?1:0,transform:prev?`translate(${prev.left-rect.left}px,${prev.top-rect.top}px)`:'translateY(14px) scale(.98)'},{opacity:1,transform:'translate(0,0) scale(1)'}],{duration:460,delay:prev?0:Math.min(index*45,160)});});}
 }
 galleryFilters.forEach(b=>b.addEventListener('click',()=>{galleryCategory=b.dataset.galleryFilter;galleryExpanded=false;filterGallery(true);}));
 moreWorks.addEventListener('click',()=>{const next=galleryItems.find(x=>x.hidden&&(galleryCategory==='all'||x.dataset.galleryCategory===galleryCategory));galleryExpanded=true;filterGallery(true);next?.focus({preventScroll:true});});
 filterGallery();
 const dialog=$('#photo-dialog'),photos=JSON.parse($('#gallery-data').textContent),lbImg=$('#lightbox-image');
 let photoIndex=0,photoTrigger=null;
 function activePhotoIds(){return galleryItems.filter(x=>galleryCategory==='all'||x.dataset.galleryCategory===galleryCategory).map(x=>Number(x.dataset.photo));}
 function showPhoto(index){photoIndex=index;const photo=photos[index];lbImg.src=photo.src;lbImg.alt=photo.alt;$('#photo-title').textContent=photo.title;const ids=activePhotoIds();$('#photo-number').textContent=`${ids.indexOf(index)+1} / ${ids.length}`;const onlyOne=ids.length<2;$('.lightbox-prev').disabled=onlyOne;$('.lightbox-next').disabled=onlyOne;lbImg.decode().then(()=>{if(photoIndex===index&&dialog.open)animate(lbImg,[{opacity:.2,transform:'scale(.985)'},{opacity:1,transform:'scale(1)'}],{duration:260});}).catch(()=>{});}
 function movePhoto(step){const ids=activePhotoIds(),position=ids.indexOf(photoIndex);showPhoto(ids[(position+step+ids.length)%ids.length]);}
 galleryItems.forEach(button=>button.addEventListener('click',()=>{photoTrigger=button;showPhoto(Number(button.dataset.photo));dialog.showModal();document.body.classList.add('dialog-open');animate($('.lightbox figure'),[{opacity:0,transform:'translateY(14px) scale(.97)'},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:340});$('.lightbox-close').focus();}));
 $('.lightbox-close').addEventListener('click',()=>dialog.close());
 $('.lightbox-prev').addEventListener('click',()=>movePhoto(-1));
 $('.lightbox-next').addEventListener('click',()=>movePhoto(1));
 dialog.addEventListener('click',e=>{if(e.target===dialog||e.target.classList.contains('lightbox'))dialog.close();});
 dialog.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();movePhoto(1);}if(e.key==='ArrowLeft'){e.preventDefault();movePhoto(-1);}});
 dialog.addEventListener('close',()=>{document.body.classList.remove('dialog-open');photoTrigger?.focus({preventScroll:true});});
 const mobileBar=$('.mobile-booking');
 if('IntersectionObserver' in window){new IntersectionObserver(entries=>{mobileBar.classList.toggle('is-hidden',entries[0].isIntersecting);},{threshold:0.25}).observe($('#contacts'));}
 // A single editorial reveal for the studio photographs, instead of moving every section.
 if('IntersectionObserver' in window){const studioObserver=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){animate($('.studio-main'),[{opacity:0,transform:'translateY(26px)'},{opacity:1,transform:'translateY(0)'}],{duration:850});animate($('.studio-detail'),[{opacity:0,transform:'translateY(32px) rotate(3deg)'},{opacity:1,transform:'translateY(0) rotate(0)'}],{duration:800,delay:130});studioObserver.unobserve(entry.target);}}},{threshold:.18});studioObserver.observe($('.studio-images'));}
 $$('.faq-list details').forEach(item=>item.addEventListener('toggle',()=>{if(item.open)animate(item.querySelector('p'),[{opacity:0,transform:'translateY(-5px)'},{opacity:1,transform:'translateY(0)'}],{duration:250});}));
const mapButton=$('.map-load'),mapFrame=$('.map-preview iframe');
 if(mapButton&&mapFrame){mapButton.hidden=false;mapButton.addEventListener('click',()=>{mapFrame.src=mapFrame.dataset.src;mapFrame.hidden=false;mapButton.hidden=true;});}
})();
