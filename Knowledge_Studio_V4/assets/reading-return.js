(() => {
 const link = document.getElementById('return-link');
 if(!link) return;
 const from = new URLSearchParams(location.search).get('from');
 if (from !== 'start' && from !== 'end') return;
 const url = new URL(link.href);
 const chapter = url.hash.slice(1);
 if (!/^[a-z]+$/.test(chapter)) return;
 url.hash = 'reading-'+chapter+'-'+from;
 link.href = url.href;
})();
