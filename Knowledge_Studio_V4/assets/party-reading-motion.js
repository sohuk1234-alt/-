(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const nativeTransition = 'onpageswap' in window && 'onpagereveal' in window && typeof CSSViewTransitionRule !== 'undefined';
  const key = 'studio-party-reading-transition';
  let leaving = false;
  function reveal() {
    leaving = false;
    root.classList.remove('reading-leave', 'reading-enter');
    if (reduced.matches) return;
    try {
      const token = JSON.parse(sessionStorage.getItem(key) || 'null');
      sessionStorage.removeItem(key);
      if (token?.url === location.href && Date.now() - token.time < 4000) root.classList.add('reading-enter');
    } catch {}
  }
  window.addEventListener('pageshow', reveal);
  if (document.readyState === 'complete') reveal();
  document.addEventListener('click', event => {
    const link = event.target.closest('a.party-reading-link, a#return-link, a[data-reading-return]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || reduced.matches || (nativeTransition && !link.matches('#return-link, [data-reading-return]'))) return;
    const next = new URL(link.href);
    if (next.origin !== location.origin || next.pathname === location.pathname) return;
    event.preventDefault();
    if (leaving) return;
    leaving = true;
    if (nativeTransition) {
      const style = document.createElement('style');
      style.textContent = '@view-transition { navigation: none; }';
      document.head.append(style);
      window.addEventListener('pageshow', () => style.remove(), {once:true});
    }
    try { sessionStorage.setItem(key, JSON.stringify({url:next.href,time:Date.now()})); } catch {}
    root.classList.remove('reading-enter');
    root.classList.add('reading-leave');
    setTimeout(() => location.assign(next.href), 145);
  });
})();

// Shared read-aloud player: load once from this asset's own directory.
(()=>{if(window.__studioReaderRequested)return;const src=document.currentScript?.src;if(!src)return;window.__studioReaderRequested=true;const script=document.createElement('script');script.src=new URL('studio-read-aloud.js',src).href;script.onerror=()=>{window.__studioReaderRequested=false};document.head.append(script)})();
