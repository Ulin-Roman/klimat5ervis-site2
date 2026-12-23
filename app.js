(() => {
'use strict';
const source='https://klimat5ervis.ru', $=(selector,root=document)=>root.querySelector(selector);
const all=(selector,root=document)=>Array.from(root.querySelectorAll(selector));
window.asset=s=>s && s.startsWith('/') ? source+s : s || '';
const esc=s=>String(s??'').replace(/[<>&"']/g,k=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[k]));
const plain=s=>String(s).toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]/g,'');
const rub=n=>n?n.toLocaleString('ru-RU')+' ₽':'По запросу';
const index=new Map(ITEMS.map(p=>[p.id,p])), urls=new Map(ITEMS.map(p=>[p.url,p]));
const lookup=ITEMS.map(p=>[plain(p.title+' '+p.sku+' '+p.id),p]);
const store='klimat5ervis-site2-v1', host=$('#view'), home=host.innerHTML, heading=document.title;
const banner=$('#ks-newyear-2026'), header=$('header'), menu=$('.header-menu-toggle'), details=$('#ks-header-catalog');
const city=$('#ks-city-dialog'), cityInput=$('#ks-city-input'), topButton=$('#ks-back-to-top');
const paths={cart:'/category/cart/',like:'/category/favorite/',compare:'/compare/'};
const titles={cart:'Корзина',like:'Избранное',compare:'Сравнение товаров'};
const state={cart:{},like:{},compare:{},city:'Москва'};
try {
  const saved=JSON.parse(localStorage.getItem(store)||'{}');
  for(const key in paths) for(const [id,n] of Object.entries(saved[key]||{}))
    if(index.has(id)&&Number.isInteger(n)&&n>0) state[key][id]=Math.min(999,n);
  if(typeof saved.city==='string' && saved.city.length<61)state.city=saved.city;
  if(sessionStorage.getItem(store+'-banner'))banner.remove();
} catch {}
function persist(){try{localStorage.setItem(store,JSON.stringify(state))}catch{}}
let noticeTimer, slideTimer, curr='/', pendingJump='';
function notify(msg){
  const n=$('#ks-notice');n.textContent=msg;n.hidden=false;
  clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>n.hidden=true,2900);
}
function sync(){
  for(const k in paths){
    const count=Object.values(state[k]).reduce((a,b)=>a+b,0);
    all('a[href="#'+paths[k]+'"] .header-actions__counter').forEach(el=>el.textContent=count);
    if(k==='compare')$('.ks-shell-compare-link').setAttribute('aria-label','Сравнение товаров, выбрано '+count);
    if(k!=='cart') all('[data-'+k+']').forEach(el=>{
      const active=!!state[k][el.dataset[k]];
      el.setAttribute('aria-pressed',String(active));el.classList.toggle('is-active',active);
      el.title=(active?'Убрать из ':'Добавить в ')+(k==='like'?(active?'избранного':'избранное'):(active?'сравнения':'сравнение'));
    });
  }
  all('[data-ks-city-label]').forEach(x=>x.textContent=state.city);
  all('[data-ks-city-open]').forEach(x=>x.setAttribute('aria-label','Выбрать город. Сейчас '+state.city));
}
function listPage(key){
  const rows=Object.keys(state[key]).map(id=>index.get(id)).filter(Boolean);
  let inner='<h1>'+titles[key]+'</h1>';
  if(!rows.length)inner+='<div class="kcp-empty"><p>Здесь пока нет товаров</p><a href="#/category/">Перейти в каталог</a></div>';
  else if(key==='like')inner+='<div class="kcp-grid">'+rows.map(catalogCard).join('')+'</div>';
  else if(key==='cart'){
    let sum=0;
    for(const p of rows){
      const qty=state.cart[p.id]; sum+=qty*p.price;
      inner+='<div class="basket-row"><a href="#'+esc(p.url)+'"><img alt="" src="'+esc(asset(p.img))+'"></a><a href="#'+esc(p.url)+'">'+esc(p.title)+'</a>'+
      '<div class="basket-qty"><button data-less="'+p.id+'" aria-label="Уменьшить количество">−</button>'+qty+'<button data-buy="'+p.id+'" aria-label="Увеличить количество">+</button></div>'+
      '<b>'+rub(qty*p.price)+'</b><button data-remove="'+p.id+'" aria-label="Удалить из корзины">Удалить</button></div>';
    }
    inner+='<section class="basket-total"><h2>Итого '+rub(sum)+'</h2><p>Это копия магазина. Оформление заказа отключено.</p><a href="#/category/">Продолжить выбор</a></section>';
  } else {
    const facts=rows.map(p=>new Map([['Бренд',catalogBrand(p)],['Цена',rub(p.price)],['Артикул',p.sku],...p.facts,...(p.params||[])]));
    const keys=new Set(facts.flatMap(m=>Array.from(m.keys())));
    inner+='<div class="cmp-scroll"><table class="cmp-table"><thead><tr><th>Товары</th>'+rows.map(p=>'<th><button data-compare="'+p.id+'">Убрать</button><a href="#'+esc(p.url)+'"><img alt="" src="'+esc(asset(p.img))+'">'+esc(p.title)+'</a></th>').join('')+'</tr></thead><tbody>'+
      [...keys].map(f=>'<tr><th>'+esc(f)+'</th>'+facts.map(m=>'<td>'+esc(m.get(f)||'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  }
  host.innerHTML='<main class="kcp"><a href="#/">Главная</a> / <a href="#/category/">Каталог</a><br><br>'+inner+'</main>';
}
function setMenu(open){
  header.classList.toggle('is-menu-open',open);
  menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню');
  if(!open)details.open=false;
}
function slide(num){
  all('[data-ks-install-slide]').forEach(e=>{
    const yes=e.dataset.ksInstallSlide===String(num);
    e.classList.toggle('is-active',yes);e.toggleAttribute('inert',!yes);e.setAttribute('aria-hidden',String(!yes));
  });
  all('[data-ks-install-dot]').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.ksInstallDot===String(num))));
  clearTimeout(slideTimer);
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
    slideTimer=setTimeout(()=>slide(1-Number(num)),8500);
}
function render(){
  const url=location.hash.slice(1).split('?'), path=url[0]||'/', params=new URLSearchParams(url[1]||'');
  curr=path;
  const isBlog=/^\/blog\/(?:(?:pokupatelyam|doityourself)\/)?(?:page-\d+\/)?$/.test(path);
  const page=PAGES[isBlog?'/blog/':path], product=urls.get(path);
  const list=Object.keys(paths).find(k=>paths[k]===path);
  const kind=path==='/'?'home':product?'product':'catalog';
  document.body.className=page?.attrs?.class||'';
  document.body.dataset.ks9=page?.attrs?.['data-ks9']||kind;
  document.body.dataset.ks8Page=page?.attrs?.['data-ks8-page']||kind;
  const styles=$('#page-style');
  styles.textContent=(page?.styles||[]).map(i=>SHEETS[i]).join('\n');
  const links=page?.links||[];
  all('[data-skin]').forEach(n=>{if(!links.includes(n.href))n.remove()});
  for(const href of links)if(!all('[data-skin]').some(n=>n.href===href)){
    const el=document.createElement('link');el.rel='stylesheet';el.href=href;el.dataset.skin='';styles.after(el);
  }
  setMenu(false);hideSuggestions();clearTimeout(slideTimer);
  $('.ks-shell-desktop-search input').value=params.get('q')||'';
  host.replaceChildren();
  if(path==='/'){host.innerHTML=home;slide(0)}
  else if(isBlog)showBlog(host,path,params);
  else if(page)host.innerHTML=page.html;
  else if(list)listPage(list);
  else if(product)showProduct(host,product);
  else if(GROUPS[path])showCatalog(host,path,params);
  else host.innerHTML='<main class="kcp"><h1>Страница не найдена</h1><a href="#/">На главную</a></main>';
  document.title=path==='/'?heading:page?.title||((titles[list]||product?.title||GROUPS[path]||'Страница не найдена')+' — Климат-Сервис');
  sync();
  if(pendingJump==='catalog-query')$('.kcp-search input')?.focus();
  else if(pendingJump && document.getElementById(pendingJump))document.getElementById(pendingJump).scrollIntoView();
  else window.scrollTo({top:0,behavior:'instant'});
  pendingJump='';
}
const cities='Москва|Санкт-Петербург|Балашиха|Воронеж|Екатеринбург|Казань|Калуга|Краснодар|Красноярск|Люберцы|Нижний Новгород|Новосибирск|Одинцово|Омск|Пермь|Подольск|Ростов-на-Дону|Рязань|Самара|Тверь|Тула|Уфа|Челябинск'.split('|');
function cityOptions(){
  const val=cityInput.value.trim();
  const matches=cities.filter(x=>plain(x).includes(plain(val)));
  $('[data-ks-city-list]').innerHTML=matches.map(name=>'<button class="ks-city-option" type="button" data-place="'+name+'" aria-pressed="'+(state.city===name)+'">'+name+'</button>').join('');
  $('[data-ks-city-empty]').hidden=!!matches.length;$('[data-ks-city-custom]').hidden=!val;
  $('[data-ks-city-custom]').textContent='Выбрать '+val;
}
function pickCity(name){if(name){state.city=name;persist();sync();city.close()}}
function hideSuggestions(){
  all('.ks-search-suggestions').forEach(n=>{n.hidden=true;n.replaceChildren()});
  all('input[aria-controls^="ks-search-suggestions"]').forEach(n=>n.setAttribute('aria-expanded','false'));
}
function suggest(field){
  const el=document.getElementById(field.getAttribute('aria-controls')), q=plain(field.value);
  hideSuggestions();if(!el||q.length<2)return;
  const found=lookup.filter(([k])=>k.includes(q)).slice(0,5);
  if(!found.length)return;
  el.innerHTML=found.map(([,p])=>'<a class="mirror-hit" href="#'+esc(p.url)+'"><img src="'+esc(asset(p.img))+'" alt=""><span>'+esc(p.title)+'</span><b>'+rub(p.price)+'</b></a>').join('');
  el.hidden=false;field.setAttribute('aria-expanded','true');
}
function productImage(b){
  const card=b.closest('[data-mini-id]'), p=index.get(card?.dataset.miniId);
  if(!p)return;
  const buttons=all('button',b.parentNode),src=p.images[buttons.indexOf(b)]||p.img;
  const img=$('img',card);if(!img)return;
  img.removeAttribute('srcset');img.src=asset(src);
  for(const el of buttons)el.setAttribute('aria-pressed',String(el===b));
}
document.addEventListener('submit',e=>{
  e.preventDefault();
  if(e.target.id==='ks-city-form')return pickCity(cityInput.value.trim());
  if(e.target.matches('.ks-shell-desktop-search,.mh-search')){
    const q=e.target.elements.q.value.trim();
    const hash='#/category/'+(q?'?q='+encodeURIComponent(q):'');
    if(location.hash===hash)render();else location.hash=hash;
  }
});
document.addEventListener('input',e=>{
  if(e.target===cityInput)cityOptions();
  if(e.target.matches('input[aria-controls^="ks-search-suggestions"]'))suggest(e.target);
});
details.addEventListener('toggle',()=>{$('summary',details).setAttribute('aria-expanded',String(details.open))});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){hideSuggestions();setMenu(false)}});
document.addEventListener('pointerover',e=>{if(e.pointerType==='mouse'&&e.target.matches('.ks-catalog-photo-dots button'))productImage(e.target)});
document.addEventListener('click',e=>{
  const b=e.target.closest('button,a,[data-buy],.ks-drawer-backdrop');
  if(!e.target.closest('.ks-shell-desktop-search,.mh-search'))hideSuggestions();
  if(!details.contains(e.target))details.open=false;
  if(!b)return;
  const d=b.dataset;
  if(b.matches('[data-demo]')){e.preventDefault();notify('На копии отправка сообщений отключена');return}
  if(b.matches('.ks-newyear-close')){banner.remove();try{sessionStorage.setItem(store+'-banner',1)}catch{}return}
  if(b===menu)return setMenu(!header.classList.contains('is-menu-open'));
  if(b.matches('.ks-drawer-backdrop'))return setMenu(false);
  if(b===topButton)return window.scrollTo({top:0,behavior:'smooth'});
  if(b.matches('[data-ks-city-open]')){cityInput.value='';cityOptions();city.showModal();return}
  if(b.matches('[data-ks-city-close]'))return city.close();
  if(d.place)return pickCity(d.place);
  if(d.ksInstallDot!==undefined)return slide(d.ksInstallDot);
  if(d.ksCopySku){navigator.clipboard?.writeText(d.ksCopySku).then(()=>notify('Артикул скопирован')).catch(()=>notify('Артикул '+d.ksCopySku));return}
  if(b.matches('.ks-catalog-photo-dots button')){e.preventDefault();return productImage(b)}
  if(d.scroll!==undefined){e.preventDefault();(document.getElementById(d.scroll)||host).scrollIntoView();return}
  const id=d.buy||d.less||d.remove||d.compare||d.like;
  if(id && index.has(id)){
    e.preventDefault();
    const key=d.compare?'compare':d.like?'like':'cart', set=state[key];
    if(key==='cart'){
      const qty=d.remove?0:Math.min(999,(set[id]||0)+(d.less?-1:1));
      if(qty)set[id]=qty;else delete set[id];
      if(curr!==paths.cart)notify('Товар добавлен в корзину');
    }else{
      if(set[id])delete set[id];else set[id]=1;
      notify(set[id]?(key==='compare'?'Добавлено к сравнению':'Добавлено в избранное'):'Товар удалён из списка');
    }
    persist();if(curr===paths[key])listPage(key);sync();return;
  }
  if(b.matches('a[href^="#/"]')){
    pendingJump=d.jump||'';setMenu(false);
    if(location.hash===b.getAttribute('href')){e.preventDefault();render()}
  }
  if(b.matches('.kcp-more'))sync();
});
window.addEventListener('scroll',()=>topButton.hidden=window.scrollY<450,{passive:true});
window.addEventListener('hashchange',render);
if(all('.base-skin').every(l=>l.sheet))$('#fallback').disabled=true;
render();
})();
