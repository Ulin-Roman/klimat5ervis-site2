/* Local catalogue for the Klimat-Service public preview. All state stays in the browser. */
(function () {
  'use strict';
  const pageSize = 24;
  const root = '/category/';
  const rubles = new Intl.NumberFormat('ru-RU');
  const collator = new Intl.Collator('ru', { numeric: true, sensitivity: 'base' });
  const str = v => String(v ?? '');
  const esc = v => str(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const norm = v => str(v).toLocaleLowerCase('ru').replace(/ё/g,'е').replace(/[^a-zа-я0-9]+/g,'');
  const fmt = n => rubles.format(+n) + ' ₽';
  const amount = v => Number(str(v).replace(/\D/g,''));
  const plural = (n,one,two,many) => n%100>=11 && n%100<=14 ? many : n%10===1 ? one : n%10>=2 && n%10<=4 ? two : many;
  const brands = {96:'Aurum',44:'Aurus',8:'AUX',45:'Axioma',9:'Ballu',48:'Bosch',17:'Casarte',51:'Coolberg',97:'Coolup',2:'Daichi',3:'Daikin',98:'Ecoletta',11:'Electrolux',56:'Energolux',60:'Ferrum',22:'Gree',23:'Haier',68:'Hisense',71:'Ishimatsu',73:'Kalashnikov',36:'Kentatsu',13:'LG',28:'MDV',29:'Midea',30:'Mitsubishi Heavy',16:'Panasonic',99:'Primera'};
  const names = [...Object.values(brands),'Tion','Funai','Royal Clima','Zanussi','Lessar','Mitsubishi Electric','Sakata','Tosot','TCL','Hisense','Toshiba','Aeronik','Roda','Hitachi','Systemair','Cooper & Hunter','Shuft','Samsung','Dantex','Timberk','Quattroclima','Dahatsu','Fujitsu','Pioneer','Jax','Neoclima','Breezart','General Climate','Almacom','Airnanny','VAKIO','Aero','Airwave','ZILON'];
  const brandMatch = names.map(name => [name,new RegExp('(?:^|[^a-z0-9])'+name+'(?=$|[^a-z0-9])','i')]);
  const attrs = new WeakMap();
  function profile(p) {
    if (attrs.has(p)) return attrs.get(p);
    const pairs = [...(p.facts||[]), ...(p.params||[])].filter(pair => Array.isArray(pair) && pair[0] && pair[1]);
    const val = re => str(pairs.find(pair => re.test(pair[0]))?.[1]).trim();
    const vendor = p.vendor || p.brand || val(/^(Производитель|Бренд)$/i) || brandMatch.find(pair => pair[1].test(p.title))?.[0] || '';
    const area = val(/площадь/i).replace(/^(\d+)$/, '$1 м²');
    const power=val(/^мощность охлаждения$/i);
    const unit=power.match(/(к?вт)$/i)?.[1];
    const nominal=parseFloat(power.replace(',','.'))/(unit?.length===2?1:1000);
    const ranges=[2,2.5,3.5,5,7,10,15,20,30,50,100,200,500];
    const bin=ranges.findIndex(max=>max>=nominal);
    const kw=!unit||!(nominal>0)?'':bin<0?'Свыше 500 кВт':bin===0?'До 2 кВт':
      (ranges[bin-1]+'–'+ranges[bin]+' кВт').replaceAll('.',',');
    const btu = str(pairs.find(([k,v])=>/холодопроизводительность|тыс.*BTU/i.test(k)&&/BTU/i.test(k+v))?.[1]);
    const prof = {
      brand: brands[vendor] || vendor, area, kw, inverter:val(/^инвертор/i).replace(/^(Да|Нет) .*/, '$1'),
      wifi:val(/wi.*fi/i), capacity:btu, pairs:[...new Map(pairs)],
      tokens:norm([p.title,p.sku,vendor,p.id].join(' '))
    };
    attrs.set(p,prof);
    return prof;
  }
  window.catalogBrand = p => profile(p).brand;
  const icon = {
    like:'<path d="M12 21 3.7 12.6C-1 7.8 4 1 9.4 4.3L12 6.4l2.6-2.1C20 1 25 7.8 20.3 12.6Z"/>',
    compare:'<path d="M5 19v-7m7 7V5m7 14V9"/>',
    copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 5V3H3v13h2"/>',
    grid:'<path stroke-width="6" d="M6 3v6m12-6v6M6 15v6m12-6v6"/>',
    list:'<path stroke-width="3" d="M3 5h18M3 12h18M3 19h18"/>'
  };
  const svg = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icon[name]+'</svg>';
  const action = (p,name,label) => '<button type="button" class="kcp-icon" title="'+label+'" aria-label="'+label+' — '+esc(p.title)+'" aria-pressed="false" data-'+name+'="'+esc(p.id)+'">'+svg(name)+'</button>';
  const controls = p => action(p,'compare','Добавить в сравнение') + action(p,'like','В избранное');
  const buy = p => +p.price>0 ? '<button type="button" class="kcp-blue" data-buy="'+esc(p.id)+'" aria-label="В корзину — '+esc(p.title)+'">В корзину</button>' : '<a class="kcp-blue" href="#/kontakty/">Уточнить цену</a>';
  const onSale = p => +p.price>0 && +p.old>+p.price;
  const price = p => '<div class="kcp-price'+(onSale(p)?' kcp-discount':'')+'"><strong>'+(+p.price>0?fmt(p.price):'Цена по запросу')+'</strong>'+(onSale(p)?'<del>'+fmt(p.old)+'</del>':'')+'</div>';
  const sku = p => p.sku ? '<button type="button" class="kcp-copy" data-kcp-copy="'+esc(p.sku)+'" aria-label="Скопировать артикул '+esc(p.sku)+'" title="Скопировать артикул">'+esc(p.sku)+svg('copy')+'</button>' : '';
  function score(p) {
    const n = Math.min(5,parseFloat(str(p.rating).replace(',','.')));
    if (!(n>0)) return '';
    return '<span class="kcp-stars" aria-label="Оценка '+n+' из 5">'+n.toFixed(1)+' <span style="--score:'+(n*20)+'%" aria-hidden="true">★★★★★</span>'+(+p.reviews>0?'<small>('+esc(p.reviews)+')</small>':'')+'</span>';
  }
  function photos(p) {
    const source=p.images?.length?p.images:[p.img];
    const list=[...new Set(source.filter(Boolean).map(s=>window.asset(s)).filter(Boolean))];
    return list.length ? list : [''];
  }
  function facts(pairs) {
    return '<dl class="kcp-facts">'+pairs.map(([label,value])=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl>';
  }
  function card(p) {
    const list=photos(p), href='#'+esc(p.url), label=esc(p.title);
    return '<article class="kcp-card" data-kcp-card="'+esc(p.id)+'">'+
      '<div class="kcp-actions">'+(onSale(p)?'<span class="kcp-sale">Распродажа</span>':'')+controls(p)+'</div>'+
      '<a class="kcp-cover" href="'+href+'"><img width="360" height="270" loading="lazy" decoding="async" src="'+esc(p.img?window.asset(p.img):list[0])+'" alt="'+label+'"></a>'+
      '<div class="kcp-dots">'+(list.length>1 ? list.slice(0,6).map((src,i)=>'<button type="button" aria-label="Фото '+(i+1)+'" aria-pressed="'+(i===0)+'" data-kcp-src="'+esc(src)+'"></button>').join(''):'')+'</div>'+
      '<h2><a href="'+href+'">'+label+'</a></h2><div class="kcp-meta">'+score(p)+sku(p)+'</div>'+
      '<div class="kcp-spec">'+facts((p.facts||[]).slice(0,6))+'</div><div class="kcp-bottom">'+price(p)+buy(p)+'</div></article>';
  }
  window.catalogCard=card;
  function showPhoto(btn) {
    const container=btn.closest('[data-kcp-card],.kcp-gallery');
    const target=container?.querySelector('.kcp-cover img, .kcp-main-img');
    if(!target) return;
    if(btn.dataset.kcpSrc) target.src=btn.dataset.kcpSrc;
    container.querySelectorAll('[data-kcp-src]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
    btn.closest('.kcp-thumbs')?.scrollTo({left:btn.offsetLeft-btn.parentNode.offsetLeft,behavior:'smooth'});
  }
  document.addEventListener('pointerover',e=>{
    if(e.pointerType!=='touch'&&e.target.matches('.kcp-dots [data-kcp-src]')) showPhoto(e.target);
  });
  document.addEventListener('click',async e=>{
    const photo=e.target.closest('[data-kcp-src]');
    if(photo) showPhoto(photo);
    const b=e.target.closest('[data-kcp-copy]');
    if(b) {
      const value=b.dataset.kcpCopy;
      try {
        await navigator.clipboard.writeText(value);
        b.textContent='Скопировано';
        setTimeout(()=>{b.innerHTML=esc(value)+svg('copy')},1500);
      } catch {
        const range=document.createRange(); range.selectNodeContents(b);
        const sel=window.getSelection(); sel.removeAllRanges();sel.addRange(range);
      }
    }
  });
  function href(path,params) {
    const query=new URLSearchParams(params);
    for(const [k,v] of [...query]) if(!v || (k==='page' && v==='1') || (k==='sort' && v==='popular'))query.delete(k);
    return '#'+path+(query.toString()?'?'+query.toString():'');
  }
  function matches(p,query) {
    const f=profile(p);
    const min=amount(query.get('min')),max=amount(query.get('max'));
    if((min && +p.price<min)||(max && +p.price>max))return false;
    const words=(query.get('q')||'').trim().split(/\s+/).map(norm);
    if(!words.every(w=>f.tokens.includes(w)))return false;
    const brand=query.get('brand');
    if(brand&&norm(brands[brand]||brand)!==norm(f.brand))return false;
    return ['inverter','area','wifi','kw','capacity'].every(k=>!query.get(k)||f[k]===query.get(k));
  }
  const opts=(entries,selected)=>entries.map(([value,label])=>'<option value="'+esc(value)+'"'+(selected===value?' selected':'')+'>'+esc(label)+'</option>').join('');
  const sortNames=[['popular','По популярности'],['name','По названию'],['price-up','Сначала дешевле'],['price-down','Сначала дороже']];
  const filters=[['brand','Бренд','Все бренды'],['inverter','Инвертор'],['area','Площадь помещения'],['kw','Мощность охлаждения'],['capacity','Холодопроизводительность'],['wifi','Wi-Fi']];
  let view='grid';
  window.showCatalog=function(host,path,params){
    const q=new URLSearchParams(params||''), groups=window.GROUPS||{};
    if(Object.hasOwn(brands,q.get('brand')))q.set('brand',brands[q.get('brand')]);
    const title=path===root?'Каталог кондиционеров':groups[path]||'Каталог оборудования';
    const industrial=['multizonalnye-sistemy-mrv','chillery-i-fankoyly','kolonnye-i-konsolnye-konditsionery'];
    const industrialPage=path===root+'promyshlennye-kondicionery/';
    const pool=window.ITEMS.filter(p=>path===root||p.groups?.includes(path)||p.url.slice(0,p.url.lastIndexOf('/',p.url.length-2)+1)===path||(industrialPage&&industrial.some(s=>p.url.startsWith(root+s+'/'))));
    const results=pool.filter(p=>matches(p,q)),sort=q.get('sort')||'popular';
    if(sort==='popular')results.sort((a,b)=>(+b.reviews||0)-(+a.reviews||0));
    if(sort==='name')results.sort((a,b)=>collator.compare(a.title,b.title));
    if(['price-up','price-down'].includes(sort))results.sort((a,b)=>!a.price||!b.price?!!b.price-!!a.price:(a.price-b.price)*(sort==='price-up'?1:-1));
    const total=Math.ceil(results.length/pageSize);
    let num=Math.max(1,Math.min(parseInt(q.get('page'),10)||1,total));
    let low=Infinity,high=0;
    for(const p of pool){if(+p.price>0){low=Math.min(low,p.price);high=Math.max(high,p.price)}}
    if(!high)low=0;
    const fields=filters.map(([k,label,empty])=>{
      const values=[...new Set(pool.map(p=>profile(p)[k]).filter(Boolean))].sort(collator.compare);
      if(!values.length&&!q.get(k))return '';
      if(k==='kw')values.sort((a,b)=>(parseFloat(a.replace(',','.'))||(/До/.test(a)?0:Infinity))-(parseFloat(b.replace(',','.'))||(/До/.test(b)?0:Infinity)));
      if(q.get(k)&&!values.includes(q.get(k))) values.unshift(q.get(k));
      return '<label>'+label+'<select name="'+k+'" aria-label="'+label+'">'+opts([['',empty||'Любой вариант'],...values.map(v=>[v,v])],q.get(k))+'</select></label>';
    }).join('');
    const base=path.split('/').slice(0,3).join('/')+'/';
    const visibleGroups=Object.entries(groups).filter(([u])=>u!==root && u.startsWith(root) && (u.split('/').length===4||u.startsWith(base)));
    const groupNav=[[root,'Всё оборудование'],...visibleGroups].map(([u,name])=>'<a href="#'+esc(u)+'"'+(u===path?' aria-current="page"':'')+'>'+esc(name)+'</a>').join('');
    const chips=[...q].filter(([k,v])=>v && ['q','min','max',...filters.map(a=>a[0])].includes(k)).map(([k,v])=>{
      const s=new URLSearchParams(q);s.delete('page');s.delete(k);
      const label=({min:'От ',max:'До ',inverter:'Инвертор ',wifi:'Wi-Fi '})[k]||'';
      return '<a href="'+esc(href(path,s))+'">'+label+esc(v)+' ×</a>';
    }).join('');
    host.innerHTML='<main id="main" class="kcp kcp-catalog">'+
      '<span class="kcp-eyebrow">Для дома и бизнеса</span><h1>'+esc(title)+'</h1><p class="kcp-intro">Сравните модели по мощности, инвертору и Wi-Fi.</p>'+
      '<form class="kcp-search" role="search"><input type="search" name="q" value="'+esc(q.get('q'))+'" aria-label="Модель, бренд или артикул" placeholder="Модель, бренд или артикул" maxlength="100"><button class="kcp-blue" type="submit">Найти</button></form>'+
      '<nav class="kcp-chips" aria-label="Категории оборудования">'+groupNav+'</nav>'+
      '<div class="kcp-layout"><aside class="kcp-side"><button type="button" class="kcp-toggle" aria-expanded="false" aria-controls="kcp-filter">Фильтры и сортировка</button>'+
      '<form id="kcp-filter"><h2>Подобрать модель</h2><div class="kcp-range"><span>Цена, ₽</span>'+
      ['min','max'].map((k,i)=>'<input name="'+k+'" type="number" aria-label="Цена '+(i?'до':'от')+'" min="0" inputmode="numeric" placeholder="'+(i?'до ':'от ')+rubles.format(i?high:low)+'" value="'+esc(q.get(k))+'">').join('')+'</div>'+
      (high>low?'<div class="kcp-sliders">'+['min','max'].map((k,i)=>'<input type="range" min="'+low+'" max="'+high+'" value="'+(amount(q.get(k))||(i?high:low))+'" data-bound="'+k+'" aria-label="'+(i?'Максимальная':'Минимальная')+' цена">').join('')+'</div>':'')+fields+
      '<output aria-live="polite"></output><button type="submit" class="kcp-blue">Показать модели</button><a class="kcp-reset" href="#'+esc(path)+'">Сбросить фильтры</a></form></aside>'+
      '<section class="kcp-results" aria-label="Результаты подбора">'+(chips?'<div class="kcp-chips">'+chips+'</div>':'')+
      '<div class="kcp-toolbar"><span>Найдено <strong>'+rubles.format(results.length)+'</strong></span><small>По 24 товара на странице</small><select aria-label="Сортировка товаров" name="sort">'+opts(sortNames,sort)+'</select>'+
      ['grid','list'].map((v,i)=>'<button type="button" class="kcp-icon" data-kcp-view="'+v+'" aria-label="'+(i?'Список':'Плитка')+'" aria-pressed="'+(view===v)+'">'+svg(v)+'</button>').join('')+'</div>'+
      '<div class="kcp-grid" data-style="'+view+'"></div><div class="kcp-pager"></div></section></div></main>';
    const get=sel=>host.querySelector(sel);
    const grid=get('.kcp-grid'),pager=get('.kcp-pager'),form=get('#kcp-filter'),search=get('.kcp-search'),order=get('[name="sort"]');
    function nextPage(n){const p=new URLSearchParams(q);p.set('page',n);return esc(href(path,p))}
    function showSlice(){
      grid.insertAdjacentHTML('beforeend',results.slice((num-1)*pageSize,num*pageSize).map(card).join(''));
      if(!results.length){grid.innerHTML='<div class="kcp-empty"><h2>Подходящих моделей не найдено</h2><a href="#'+esc(path)+'">Сбросить фильтры</a></div>';return}
      if(total<2)return;
      const more=Math.min(pageSize,results.length-num*pageSize);
      const ids=[...new Set([1, ...Array.from({length:5},(_,i)=>Math.min(total-4,Math.max(1,num-2))+i),total])].filter(n=>n>0);
      pager.innerHTML=(more?'<button type="button" class="kcp-more">Показать ещё '+more+' '+plural(more,'товар','товара','товаров')+'</button>':'')+
        '<nav aria-label="Страницы каталога">'+(num>1?'<a aria-label="Предыдущая страница" href="'+nextPage(num-1)+'">‹</a>':'')+
        ids.map((n,i)=>(n-ids[i-1]>1?'<span>…</span>':'')+'<a href="'+nextPage(n)+'" aria-label="Страница '+n+'" '+(n===num?'aria-current="page"':'')+'>'+n+'</a>').join('')+
        (num<total?'<a aria-label="Следующая страница" href="'+nextPage(num+1)+'">›</a>':'')+'</nav>';
      pager.querySelector('.kcp-more')?.addEventListener('click',()=>{num++;showSlice()});
    }
    showSlice();
    get('.kcp-toggle').onclick=e=>{const open=form.classList.toggle('kcp-open');e.currentTarget.setAttribute('aria-expanded',String(open))};
    host.querySelectorAll('[data-kcp-view]').forEach(btn=>btn.onclick=()=>{
      view=btn.dataset.kcpView;grid.dataset.style=view;host.querySelectorAll('[data-kcp-view]').forEach(b=>b.setAttribute('aria-pressed',String(btn===b)));
    });
    function draft(){
      const qs=new URLSearchParams(new FormData(form));qs.set('q',search.elements.q.value.trim());qs.set('sort',order.value);return qs;
    }
    const count=()=>{const v=draft();form.querySelector('output').textContent='Подобрано товаров '+rubles.format(pool.filter(p=>matches(p,v)).length)};
    form.addEventListener('input',e=>{
      const t=e.target,field=t.dataset.bound;
      if(field)form.elements[field].value=t.value;
      if(t.name==='min'||t.name==='max'){
        const slider=form.querySelector('[data-bound="'+t.name+'"]');if(slider)slider.value=t.value||(t.name==='min'?low:high);
      }
      form.elements.max.setCustomValidity('');count();
    });
    const run=e=>{
      e.preventDefault();e.stopPropagation();
      if(form.elements.max.value&&+form.elements.min.value>+form.elements.max.value){
        form.classList.add('kcp-open');form.elements.max.setCustomValidity('Минимальная цена выше максимальной');form.reportValidity();return;
      }
      location.hash=href(path,draft());
    };
    search.onsubmit=run;form.onsubmit=run;order.onchange=run;count();
  };
  window.showProduct=function(host,p) {
    const {brand,pairs}=profile(p),list=photos(p),title=esc(p.title);
    const groups=window.GROUPS||{},group=p.groups?.find(u=>groups[u]&&u!==root)||root;
    const similar=window.ITEMS.filter(a=>a.id!==p.id&&(group===root||a.groups?.includes(group)))
      .sort((a,b)=>Math.abs(+a.price-p.price)-Math.abs(+b.price-p.price)).slice(0,4);
    const breadcrumbs='<a href="#/">Главная</a><a href="#/category/">Каталог</a>'+
      (group===root?'':'<a href="#'+esc(group)+'">'+esc(groups[group])+'</a>')+
      (brand?'<a href="'+esc(href(group,{brand}))+'">'+esc(brand)+'</a>':'')+'<span>'+title+'</span>';
    host.innerHTML='<main class="kcp kcp-detail"><nav class="kcp-crumbs" aria-label="Навигация">'+breadcrumbs+'</nav>'+
      '<h1>'+title+'</h1><div class="kcp-meta">'+score(p)+(p.sku?'Артикул '+sku(p):'')+'</div>'+
      '<div class="kcp-product"><section class="kcp-gallery" aria-label="Фотографии товара">'+
      (list.length>1?'<div class="kcp-thumbs">'+list.map((src,i)=>'<button type="button" aria-pressed="'+(i===0)+'" aria-label="Фото '+(i+1)+'" data-kcp-src="'+esc(src)+'"><img loading="lazy" src="'+esc(src)+'" alt=""></button>').join('')+'</div>':'')+
      '<button class="kcp-photo" aria-label="Увеличить фото" type="button"><img class="kcp-main-img" fetchpriority="high" src="'+esc(list[0])+'" alt="'+title+'"></button></section>'+
      '<div class="kcp-summary">'+(brand?'<a href="'+esc(href(group,{brand}))+'">'+esc(brand)+'</a>':'')+
      (pairs.length?'<h2>Характеристики</h2>'+facts(pairs.slice(0,7))+'<button type="button">Все характеристики ↓</button>':'')+'</div>'+
      '<aside class="kcp-purchase"><div class="kcp-actions">'+(onSale(p)?'<span class="kcp-sale">−'+fmt(p.old-p.price)+'</span>':'')+controls(p)+'</div>'+price(p)+buy(p)+'</aside></div>'+
      '<section class="kcp-info">'+(p.description?'<h2>Описание</h2><p>'+esc(p.description)+'</p>':'')+
      (pairs.length?'<h2>Характеристики</h2>'+facts(pairs):'')+'</section>'+
      (similar.length?'<h2>Похожие товары</h2><section class="kcp-grid">'+similar.map(card).join('')+'</section>':'')+
      '<dialog class="kcp-modal" aria-label="Увеличенное фото"><button type="button" aria-label="Закрыть">×</button><img alt="'+title+'"></dialog></main>';
    const go=host.querySelector('.kcp-summary button'),dialog=host.querySelector('.kcp-modal');
    if(go)go.onclick=()=>host.querySelector('.kcp-info .kcp-facts').scrollIntoView({block:'start'});
    host.querySelector('.kcp-photo').onclick=()=>{
      dialog.querySelector('img').src=host.querySelector('.kcp-main-img').src;
      dialog.showModal();
    };
    dialog.onclick=()=>dialog.close();
  };
})();
