// Lens exhibit (10 Nov 2026): one open question at a time and the matching card on the board. Markup: _build/lens.py.
document.querySelectorAll('[data-lens]').forEach(x => {
  const qs = [...x.querySelectorAll('.lens-x-q')];
  const pick = q => qs.forEach(b => {
    const on = b === q, n = b.dataset.n;
    b.setAttribute('aria-expanded', on);
    x.querySelector(`.lens-x-a[data-n="${n}"]`).classList.toggle('is-on', on);
    x.querySelector(`.lens-x-hl[data-n="${n}"]`).classList.toggle('is-on', on);
  });
  qs.forEach(b => b.addEventListener('click', () => pick(b)));
  pick(qs[0]);
});
