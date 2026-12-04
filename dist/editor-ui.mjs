/** Navigation and appearance only: these controls never change exported media. */
export function setTool(name, {focus = false} = {}) {
  const button = document.querySelector(`[data-tool="${name}"]`);
  if (!button) return;
  document.querySelectorAll('[data-tool]').forEach(tab => {
    const active = tab === button;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
  });
  document.getElementById('toolContent').scrollTop = 0;
  if (focus) button.focus();
}

export function initializeEditorUI({isBusy, onEditor}) {
  const tabs = [...document.querySelectorAll('[data-tool]')];
  tabs.forEach(tab => {
    tab.addEventListener('click', () => { if (!isBusy()) setTool(tab.dataset.tool); });
    tab.addEventListener('keydown', event => {
      const position = tabs.indexOf(tab);
      const index = {ArrowRight: (position + 1) % tabs.length, ArrowLeft: (position + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1}[event.key];
      if (index === undefined || isBusy()) return;
      event.preventDefault();
      setTool(tabs[index].dataset.tool, {focus: true});
    });
  });
  document.querySelectorAll('[data-next]').forEach(button => button.addEventListener('click', () => {
    if (!isBusy()) setTool(button.dataset.next, {focus: true});
  }));
  document.querySelectorAll('[data-source]').forEach(button => button.addEventListener('click', () => {
    if (isBusy()) return;
    const file = button.dataset.source === 'file';
    document.getElementById('fileSource').hidden = !file;
    document.getElementById('linkSource').hidden = file;
    document.querySelectorAll('[data-source]').forEach(item => {
      const active = item === button;
      item.setAttribute('aria-pressed', String(active));
      item.classList.toggle('active', active);
    });
  }));
  document.querySelector('.brand').addEventListener('click', event => {
    event.preventDefault();
    if (!isBusy()) onEditor();
  });

  function applyTheme(theme, persist = false) {
    const dark = theme === 'dark';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.getElementById('themeIcon').textContent = dark ? '☀' : '☾';
    const button = document.getElementById('themeToggle');
    button.setAttribute('aria-label', dark ? 'Activar tema claro' : 'Activar tema oscuro');
    button.setAttribute('aria-pressed', String(dark));
    document.querySelector('meta[name="theme-color"]').content = dark ? '#101012' : '#ffffff';
    if (persist) try { localStorage.setItem('sonito-theme', dark ? 'dark' : 'light'); } catch {}
  }
  applyTheme(document.documentElement.dataset.theme);
  document.getElementById('themeToggle').addEventListener('click', () => {
    applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark', true);
  });

  // Keep the editor above the on-screen keyboard on mobile browsers.
  function syncViewport() {
    const viewport = window.visualViewport;
    const root = document.documentElement;
    if (!viewport || !matchMedia('(max-width: 760px)').matches || viewport.scale > 1.05) {
      root.style.removeProperty('--app-height');
      root.classList.remove('keyboard-open');
      return;
    }
    root.style.setProperty('--app-height', `${Math.round(viewport.height)}px`);
    const input = document.activeElement;
    const typing = input && ['INPUT', 'TEXTAREA', 'SELECT'].includes(input.tagName) && !['range', 'file'].includes(input.type);
    root.classList.toggle('keyboard-open', viewport.height < innerHeight - 100 || (typing && viewport.height < 500));
  }
  window.visualViewport?.addEventListener('resize', syncViewport);
  window.addEventListener('resize', syncViewport);
  document.addEventListener('focusin', syncViewport);
  document.addEventListener('focusout', syncViewport);
  syncViewport();
}
