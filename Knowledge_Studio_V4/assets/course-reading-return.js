(() => {
  const link = document.getElementById('return-link');
  if (!link || new URLSearchParams(location.search).get('from') !== 'start') return;
  const url = new URL(link.href);
  url.hash = url.hash.replace(/-end$/, '-start');
  link.href = url.href;
})();
