// District guide: show only the chosen kinds of place, and hide districts with none of them.
const form = document.getElementById('dg-filter');
const apply = () => {
  const on = new Set([...form.querySelectorAll('input:checked')].map((i) => i.value));
  for (const c of document.querySelectorAll('.dg-cat')) c.hidden = !on.has(c.dataset.cat);
  for (const s of document.querySelectorAll('.dg')) s.hidden = !s.querySelector('.dg-cat:not([hidden])');
};
form.addEventListener('change', apply);
apply();
