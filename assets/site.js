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
})();
