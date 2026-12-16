(() => {
  const links = document.querySelectorAll('#return-link, [data-reading-return]');
  if (new URLSearchParams(location.search).get('from') !== 'start') return;
  for (const link of links) {
    const url = new URL(link.href);
    url.hash = url.hash.replace(/-end$/, '-start');
    link.href = url.href;
  }
})();
