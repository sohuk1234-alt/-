(() => {
  const units = new Map([[2,'functions'],[3,'origins'],[4,'cleavages'],[5,'ideology'],[6,'systems'],
    [7,'organization'],[8,'nomination'],[9,'government'],[12,'realignment']]);
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = '../assets/party-reading-motion.css';
  document.head.append(style);
  const motion = document.createElement('script');
  motion.src = '../assets/party-reading-motion.js';
  document.head.append(motion);
  const labStyle = document.createElement('link');
  labStyle.rel = 'stylesheet';
  labStyle.href = '../assets/party-concept-labs.css';
  document.head.append(labStyle);
  const labs = document.createElement('script');
  labs.src = '../assets/party-concept-labs.js';
  document.head.append(labs);
  function makeLink(week, id, position) {
    const link = document.createElement('a');
    link.className = 'btn party-reading-link';
    link.id = 'reading-'+id+'-'+position;
    link.href = 'readings/week-'+String(week).padStart(2,'0')+'.html?from='+position;
    link.textContent = '맥락 읽기 →';
    link.setAttribute('aria-label',week+'주차 맥락 읽기');
    return link;
  }
  for (const [week,id] of units) {
    const chapter = document.getElementById(id);
    const cover = chapter?.querySelector('.chapter-cover > .container');
    if (!cover || document.getElementById('reading-'+id+'-start')) continue;
    const header = document.createElement('p');
    header.append(makeLink(week,id,'start'));
    cover.append(header);
    const footer = document.createElement('footer');
    footer.className = 'reading party-reading-end';
    footer.append(makeLink(week,id,'end'));
    chapter.append(footer);
  }
  if (location.hash.startsWith('#reading-')) {
    const target = document.getElementById(location.hash.slice(1));
    if (target?.classList.contains('party-reading-link')) {
      target.scrollIntoView({block:'center',behavior:'instant'});
      target.focus({preventScroll:true});
    }
  }
})();
