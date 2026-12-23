/* The public archive uses the storefront's original news and pagination styles. */
(function () {
  'use strict';
  const origin = 'https://klimat5ervis.ru';
  const perPage = 24;
  const archives = { doityourself: 'Новости', pokupatelyam: 'Покупателям' };
  // The article index supplies archive paths, but no topic tags.
  // Keep the original links and counts instead of guessing membership.
  const topics = [
    ['vybor', 'Выбор кондиционера', 76],
    ['sravnenie', 'Сравнения и бренды', 56],
    ['montazh', 'Установка и монтаж', 106],
    ['uhod', 'Эксплуатация и уход', 223],
    ['oshibki', 'Ошибки и неисправности', 69],
    ['multi', 'Мульти-сплит-системы', 22],
    ['ventilyaciya', 'Вентиляция и бризеры', 146],
    ['vozduh', 'Качество воздуха', 80],
    ['otoplenie', 'Отопление и тепловые насосы', 135],
    ['sistemy', 'Коммерческие системы', 87]
  ];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));
  const clean = text => String(text).toLocaleLowerCase('ru').replace(/ё/g, 'е');
  const external = 'target="_blank" rel="noopener noreferrer"';
  const arrow = '<span class="ks-blog-out" role="img" aria-label="На основном сайте в новой вкладке">↗</span>';
  const link = path => window.PAGES?.[path]
    ? 'href="#' + esc(path) + '"'
    : 'href="' + origin + esc(path) + '" ' + external;

  function card(a) {
    const attrs = link(a.url);
    const image = a.img && (a.img.startsWith('/') ? window.asset(a.img) : a.img);
    return `<li class="news__item">
      ${image ? `<a class="news__img-box" ${attrs}><img class="news__img" src="${esc(image)}" width="380" height="256" alt="${esc(a.title)}" decoding="async" loading="lazy"></a>` : ''}
      <div class="news__content"><a ${attrs}><h3>${esc(a.title)}${window.PAGES?.[a.url] ? '' : arrow}</h3></a><p>${esc(a.description)}</p></div>
    </li>`;
  }

  function pagination(base, page, last, query) {
    if (last < 2) return '';
    const start = Math.max(1, Math.min(page - 2, last - 4));
    const end = Math.min(last, start + 4);
    const suffix = query ? '?q=' + encodeURIComponent(query) : '';
    const button = (n, label = n) => {
      const url = '#' + base + (n === 1 ? '' : 'page-' + n + '/') + suffix;
      return `<a href="${esc(url)}" class="pagination__link" aria-label="Страница ${n}"><span>${label}</span></a>`;
    };
    const controls = [];
    if (start > 1) controls.push(button(1, '←'));
    for (let n = start; n <= end; n++) {
      controls.push(n === page ? `<span class="pagination__current" aria-current="page">${n}</span>` : button(n));
    }
    if (end < last) controls.push(button(last, '→'));
    return `<div class="pagination" role="navigation" aria-label="Страницы блога">${controls.join('')}</div>`;
  }

  window.showBlog = function showBlog(host, path, params) {
    const all = window.ARTICLES || [];
    const section = path.match(/^\/blog\/(pokupatelyam|doityourself)\//)?.[1];
    const base = section ? '/blog/' + section + '/' : '/blog/';
    const title = archives[section] || 'Блог';
    const query = params?.get('q')?.trim() || '';
    const words = query ? clean(query).split(/\s+/) : [];
    const results = all.filter(a => {
      if (!a.url.startsWith(base)) return false;
      if (!words.length) return true;
      const text = clean(a.title + ' ' + a.description);
      return words.every(w => text.includes(w));
    });
    const last = Math.max(1, Math.ceil(results.length / perPage));
    const requested = Number(path.match(/\/page-(\d+)\/?$/)?.[1]) || 1;
    const page = Math.min(requested, last);
    const items = results.slice((page - 1) * perPage, page * perPage);
    const trail = section ? `<a href="#/blog/">Блог</a> / <span>${title}</span>` : '<span>Блог</span>';
    const current = 'aria-current="page" data-ks-blue-press="1"';
    const categories = topics.map(([slug, name, count]) =>
      `<a href="${origin}/blog/${slug}/" ${external} aria-label="${name}, ${count}, на основном сайте в новой вкладке">${name} <span>${count}</span></a>`).join('');
    const archiveLinks = Object.entries(archives).map(([slug, name]) => {
      const prefix = '/blog/' + slug + '/';
      const count = all.filter(a => a.url.startsWith(prefix)).length;
      return `<a href="#${prefix}" ${slug === section ? current : ''}>${name} <span>${count}</span></a>`;
    }).join('');
    host.innerHTML = `<div class="page ks-blog" role="main" id="main-content"><div class="container">
      <p class="breadcrumbs"><a href="#/">Главная</a> / ${trail}</p>
      <div class="news_inner">
        <h1>${title}</h1>
        <nav class="ks-topics" aria-label="Разделы блога"><a href="#/blog/" ${section ? '' : current}>Все статьи <span>${all.length}</span></a>${categories}</nav>
        <div class="ks-archive">${archiveLinks}</div>
        ${query ? `<p>По запросу «${esc(query)}» найдено статей — ${results.length}. <a href="#${base}">Сбросить поиск</a></p>` : ''}
        <ul class="news__list">${items.map(card).join('')}</ul>
        ${pagination(base, page, last, query)}
      </div>
      <div class="feedback">
        <p><strong>Остались вопросы?</strong> Задайте их сейчас, позвонив по телефону<br> <a class="ks-public-phone" href="tel:+79054113948">8 (905) 411-39-48</a> или через форму обратной связи</p>
        <a href="#" data-demo data-ks-blue-press="1">Написать нам</a>
      </div>
    </div></div>`;
  };
})();
