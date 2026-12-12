// Header panels: one open at a time; Escape, outside click and Close return focus to the trigger.
(() => {
  const hdr = document.querySelector('.cg-hdr'), nav = document.getElementById('cg-nav'), tog = document.querySelector('.cg-toggle');
  if (!hdr || !nav || !tog) return;
  const trigs = [...nav.querySelectorAll('.cg-trig')];
  const panel = t => document.getElementById(t.getAttribute('aria-controls'));
  const close = back => trigs.forEach(t => {
    if (t.getAttribute('aria-expanded') !== 'true') return;
    t.setAttribute('aria-expanded', 'false'); panel(t).hidden = true; if (back) t.focus();
  });
  const menuLbl = tog.dataset.menu || 'Menu', closeLbl = tog.dataset.close || 'Close';
  const closeAll = () => { close(); nav.classList.remove('open'); tog.setAttribute('aria-expanded', 'false'); tog.textContent = menuLbl; document.body.classList.remove('cg-menu-open'); };
  const desktopMQ = window.matchMedia('(min-width: 861px)');
  desktopMQ.addEventListener('change', e => { if (e.matches && nav.classList.contains('open')) closeAll(); });
  trigs.forEach(t => t.addEventListener('click', () => {
    const open = t.getAttribute('aria-expanded') === 'true'; close();
    if (!open) { t.setAttribute('aria-expanded', 'true'); panel(t).hidden = false; panel(t).querySelector('a').focus({ preventScroll: true }); }
  }));
  nav.querySelectorAll('.cg-x').forEach(b => b.addEventListener('click', () => close(true)));
  tog.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    tog.setAttribute('aria-expanded', String(open)); tog.textContent = open ? closeLbl : menuLbl;
    document.body.classList.toggle('cg-menu-open', open); if (!open) close();
  });
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', closeAll));
  document.addEventListener('click', e => {
    if (hdr.contains(e.target)) return;
    const t = trigs.find(t => t.getAttribute('aria-expanded') === 'true'), f = document.activeElement, back = t && (panel(t).contains(f) || f === document.body);   // a click on blank space, not on another control
    closeAll(); if (back) t.focus({ preventScroll: true });
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Tab' && nav.classList.contains('open') && !desktopMQ.matches) {
      const els = [tog, ...nav.querySelectorAll('a[href],button:not([disabled])')].filter(el => el.getClientRects().length > 0 && !el.closest('[hidden]'));
      if (els.length) {
        const first = els[0], last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        else if (!els.includes(document.activeElement)) { e.preventDefault(); first.focus(); }
      }
      return;
    }
    if (e.key !== 'Escape') return;
    const t = trigs.find(t => t.getAttribute('aria-expanded') === 'true');
    if (t) close(true); else if (nav.classList.contains('open')) { closeAll(); tog.focus(); }
  });
})();
