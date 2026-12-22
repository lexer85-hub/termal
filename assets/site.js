(() => {
  'use strict';

  const tabList = document.getElementById('product_tab');
  if (tabList) {
    const tabs = Array.from(tabList.querySelectorAll('[role="tab"][aria-controls]'))
      .map(link => ({ link, panel: document.getElementById(link.getAttribute('aria-controls')) }))
      .filter(item => item.panel);

    function activate(tab, focus = false) {
      if (!tab) return;
      for (const { link, panel } of tabs) {
        const selected = link === tab.link;
        link.tabIndex = selected ? 0 : -1;
        link.setAttribute('aria-selected', String(selected));
        link.classList.toggle('active', selected);
        panel.hidden = !selected;
        panel.classList.toggle('active', selected);
        panel.classList.toggle('show', selected);
        panel.tabIndex = selected ? 0 : -1;
      }
      if (focus) tab.link.focus();
    }

    function fromHash() {
      const match = tabs.find(({ panel }) => '#' + panel.id === location.hash);
      if (match || !location.hash) activate(match || tabs[0]);
    }

    tabs.forEach((tab, index) => {
      tab.link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        activate(tab, true);
      });
      tab.link.addEventListener('keydown', event => {
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        let next;
        switch (event.key) {
          case 'ArrowLeft': next = (index + tabs.length - 1) % tabs.length; break;
          case 'ArrowRight': next = (index + 1) % tabs.length; break;
          case 'Home': next = 0; break;
          case 'End': next = tabs.length - 1; break;
          case ' ':
          case 'Enter': next = index; break;
          default: return;
        }
        event.preventDefault();
        activate(tabs[next], true);
      });
    });
    activate(tabs[0]);
    fromHash();
    window.addEventListener('hashchange', fromHash);
  }

  const menuButton = document.getElementById('top_menu_btn');
  const menu = document.querySelector('.menu-header-container');
  if (menuButton && menu) {
    function showMenu(open) {
      menu.classList.toggle('is-open', open);
      menuButton.setAttribute('aria-expanded', String(open));
    }
    showMenu(menu.classList.contains('is-open'));
    if (menu.id) menuButton.setAttribute('aria-controls', menu.id);
    menuButton.addEventListener('click', event => {
      event.preventDefault();
      showMenu(!menu.classList.contains('is-open'));
    });
    if (menuButton.tagName !== 'BUTTON') {
      menuButton.tabIndex = 0;
      menuButton.setAttribute('role', 'button');
      menuButton.addEventListener('keydown', event => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        menuButton.click();
      });
    }
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menu.classList.contains('is-open') && !document.querySelector('dialog[open]')) {
        showMenu(false);
        menuButton.focus();
      }
    });
  }

  const application = document.getElementById('application');
  const viewer = document.getElementById('viewer');
  const form = document.getElementById('request-fields');
  const email = 'mailto:baltic@termal.ru';

  for (const dialog of [application, viewer]) {
    if (!dialog || typeof dialog.showModal !== 'function') continue;
    dialog.querySelectorAll('button[data-close]').forEach(button => {
      button.type = 'button';
      button.addEventListener('click', () => dialog.close());
    });
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) {
        dialog.close();
      }
    });
  }

  document.querySelectorAll('a.zvonok').forEach(link => {
    link.href = email;
    if (!form || typeof application?.showModal !== 'function') return;
    link.setAttribute('aria-haspopup', 'dialog');
    link.setAttribute('aria-controls', 'application');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (!application.open) application.showModal();
    });
  });

  if (form) {
    form.autocomplete = 'off';
    application?.addEventListener('close', () => form.reset());
    form.addEventListener('submit', event => {
      event.preventDefault();
      const value = name => (form.elements.namedItem(name)?.value || '').trim();
      const title = (document.querySelector('h1')?.textContent || document.title).replace(/\s+/g, ' ').trim();
      const subject = title ? 'Заявка — ' + title : 'Заявка';
      const body = [
        'Имя: ' + value('person'),
        'Контакты: ' + value('contact'),
        '',
        value('message')
      ].join('\n').replace(/\r?\n/g, '\r\n');
      window.location.href = email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    });
  }

  const photo = viewer?.querySelector('img');
  if (photo && typeof viewer.showModal === 'function') {
    document.querySelectorAll('a[data-photo]').forEach(link => {
      link.setAttribute('aria-haspopup', 'dialog');
      link.setAttribute('aria-controls', 'viewer');
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if (!['http:', 'https:', 'file:'].includes(link.protocol)) return;
        photo.alt = link.querySelector('img')?.alt || link.title || '';
        photo.src = link.href;
        if (!viewer.open) viewer.showModal();
      });
    });
    viewer.addEventListener('close', () => photo.removeAttribute('src'));
  }

  document.querySelectorAll('button[data-map]').forEach(button => {
    const frame = button.closest('.map-frame');
    if (!frame) return;
    button.type = 'button';
    button.addEventListener('click', () => {
      if (button.disabled) return;
      let url;
      try {
        url = new URL(button.dataset.map);
      } catch {
        return;
      }
      if (url.origin !== 'https://api-maps.yandex.ru' || url.username || url.password ||
          url.pathname !== '/services/constructor/1.0/js/') return;

      button.disabled = true;
      frame.setAttribute('aria-busy', 'true');
      const script = document.createElement('script');
      script.async = true;
      script.src = url.href;
      script.addEventListener('load', () => {
        frame.removeAttribute('aria-busy');
        button.remove();
      });
      script.addEventListener('error', () => {
        script.remove();
        frame.removeAttribute('aria-busy');
        button.disabled = false;
        button.textContent = 'Не удалось загрузить карту. Повторить';
      });
      frame.appendChild(script);
    });
  });

  const results = document.getElementById('results');
  if (results) {
    const input = document.getElementById('top_search');
    const count = document.getElementById('result-count');
    const query = new URLSearchParams(location.search).get('s') || '';
    const normalize = value => value.normalize('NFC').toLowerCase().replace(/ё/g, 'е')
      .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    const entries = Array.from(results.querySelectorAll('li[data-keywords]'), row => ({
      row, text: normalize(row.textContent + ' ' + row.dataset.keywords)
    }));
    function filter(value) {
      const words = normalize(value).split(' ').filter(Boolean);
      let found = 0;
      for (const { row, text } of entries) {
        const matches = words.every(word => text.includes(word));
        row.hidden = !matches;
        if (matches) found++;
      }
      if (count) count.textContent = String(found);
    }
    if (input) {
      input.value = query;
      input.addEventListener('input', () => filter(input.value));
    }
    const localInput = document.querySelector('.local-search [name="s"]');
    if (localInput) {
      localInput.value = query;
      localInput.addEventListener('input', () => filter(localInput.value));
    }
    filter(query);
  }

  // Keep archived copies and local previews free of analytics.
  if (!['termal.ru', 'www.termal.ru'].includes(location.hostname)) return;
  const policy = document.querySelector('.footer .menu a[href$="/Politika-05112024.pdf"]');
  if (!policy) return;

  const counter = 45383022;
  const key = 'termal-analytics-v1';
  const lifetime = 180 * 86400000;
  const item = document.createElement('li');
  const settings = document.createElement('button');
  settings.type = 'button';
  settings.className = 'cookie-settings';
  settings.textContent = 'Настройки cookies';
  settings.setAttribute('aria-haspopup', 'dialog');
  settings.setAttribute('aria-controls', 'cookie-banner');
  item.append(settings);
  policy.closest('li').after(item);

  const banner = document.createElement('div');
  banner.id = 'cookie-banner';
  banner.hidden = true;
  banner.setAttribute('role', 'dialog');
  banner.setAttribute('aria-labelledby', 'cookie-title');
  banner.setAttribute('aria-describedby', 'cookie-copy');
  banner.innerHTML = `
    <div><strong id="cookie-title">Аналитика сайта</strong>
      <p id="cookie-copy">Разрешить Яндекс Метрике использовать cookies для сбора статистики посещений?
        <a target="_blank" rel="noopener">Политика обработки данных (PDF)</a></p>
    </div>
    <div class="cookie-actions">
      <button type="button" id="cookie-reject">Без аналитики</button>
      <button type="button" id="cookie-accept">Разрешить</button>
    </div>`;
  banner.querySelector('a').href = policy.href;
  document.body.append(banner);
  const reject = banner.querySelector('#cookie-reject');
  const accept = banner.querySelector('#cookie-accept');
  let editing = false;
  let allowed = null;
  let loading = false;
  let loaded = false;
  let running = false;

  function readChoice() {
    try {
      const choice = JSON.parse(localStorage.getItem(key));
      if (typeof choice?.allowed === 'boolean' && choice.until > Date.now()) return choice.allowed;
    } catch {} // No analytics by default when site storage is unavailable.
    return null;
  }

  function startCounter() {
    if (!allowed || running || loading || window['disableYaCounter' + counter]) return;
    if (!loaded) {
      loading = true;
      document.querySelectorAll('form').forEach(el => el.classList.add('ym-disable-submit'));
      document.querySelectorAll('input, textarea').forEach(el => el.classList.add('ym-disable-keys'));
      window.ym = window.ym || function () {
        (window.ym.a = window.ym.a || []).push(arguments);
      };
      window.ym.l = Date.now();
      const script = document.createElement('script');
      script.async = true;
      script.referrerPolicy = 'origin';
      script.src = 'https://mc.yandex.ru/metrika/tag.js?id=' + counter;
      script.onload = () => {
        loading = false;
        loaded = true;
        startCounter(); // Consent may have been withdrawn during loading.
      };
      script.onerror = () => {
        loading = false;
        script.remove();
      };
      document.head.append(script);
      return;
    }
    running = true;
    window.ym(counter, 'init', {
      defer: true, webvisor: false, clickmap: false, trackLinks: false,
      accurateTrackBounce: false, ecommerce: false, disableYtm: true
    });
    // Send only the page path, never search terms or other URL parameters.
    window.ym(counter, 'hit', location.origin + location.pathname, {
      referer: document.referrer.split(/[?#]/)[0]
    });
  }

  function showBanner(open) {
    banner.hidden = !open;
    settings.setAttribute('aria-expanded', String(open));
    if (!open && editing) settings.focus({ preventScroll: true });
    if (!open) editing = false;
  }

  function applyChoice(choice) {
    allowed = choice;
    showBanner(choice === null);
    if (choice) startCounter();
    else if (running) {
      running = false;
      window.ym(counter, 'destruct');
    }
  }

  function choose(choice) {
    try {
      localStorage.setItem(key, JSON.stringify({ allowed: choice, until: Date.now() + lifetime }));
    } catch {} // The explicit choice still applies on this page.
    applyChoice(choice);
  }
  settings.onclick = () => {
    editing = true;
    showBanner(true);
    reject.focus({ preventScroll: true });
  };
  banner.onkeydown = event => {
    if (event.key === 'Escape') showBanner(false);
  };
  reject.onclick = () => choose(false);
  accept.onclick = () => choose(true);
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) applyChoice(readChoice());
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) applyChoice(readChoice());
  });
  applyChoice(readChoice());
})();
