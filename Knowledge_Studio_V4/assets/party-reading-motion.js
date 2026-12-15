(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const nativeTransition = 'onpageswap' in window && 'onpagereveal' in window && typeof CSSViewTransitionRule !== 'undefined';
  const key = 'studio-party-reading-transition';
  let leaving = false;
  window.addEventListener('pageshow', () => {
    leaving = false;
    root.classList.remove('reading-leave', 'reading-enter');
    if (nativeTransition || reduced.matches) return;
    try {
      const token = JSON.parse(sessionStorage.getItem(key) || 'null');
      sessionStorage.removeItem(key);
      if (token?.url === location.href && Date.now() - token.time < 4000) root.classList.add('reading-enter');
    } catch {}
  });
  document.addEventListener('click', event => {
    const link = event.target.closest('a.party-reading-link, a#return-link');
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || reduced.matches || nativeTransition) return;
    const next = new URL(link.href);
    if (next.origin !== location.origin || next.pathname === location.pathname) return;
    event.preventDefault();
    if (leaving) return;
    leaving = true;
    try { sessionStorage.setItem(key, JSON.stringify({url:next.href,time:Date.now()})); } catch {}
    root.classList.remove('reading-enter');
    root.classList.add('reading-leave');
    setTimeout(() => location.assign(next.href), 145);
  });
})();
