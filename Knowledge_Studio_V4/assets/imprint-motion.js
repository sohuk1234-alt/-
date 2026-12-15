window.StudioMotion = {
  enter(element) {
    if (!element.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    element.animate([{opacity:.65,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:210,easing:'ease-out'});
  },
  navigate(url) { location.assign(url); }
};
