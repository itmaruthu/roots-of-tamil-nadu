// Load only the requested photograph. Keep the previous destination usable on failure.
const scenes = [
  ['dindigul-rock-fort','Dindigul Rock Fort','திண்டுக்கல் மலைக்கோட்டை'],
  ['samanar-hills','Samanar Hills · Madurai','சமணர் மலை · மதுரை'],
  ['thalaiyar-falls','Thalaiyar Falls · Dindigul','தலையாறு அருவி · திண்டுக்கல்'],
  ['koodal-azhagar-temple','Koodal Azhagar Temple · Madurai','கூடல் அழகர் கோயில் · மதுரை']
];
const controls = document.querySelector('.vista-controls');
const link = document.querySelector('.vista-place');
const tamil = document.documentElement.dataset.lang === 'ta';
const buttons = controls.querySelectorAll('button');
let current = 0;
let pending = 0;
async function change(direction) {
  pending = (pending + direction + scenes.length) % scenes.length;
  const next = pending;
  const [slug, en, ta] = scenes[next];
  const photo = new Image();
  const path = new URL('../img/places/' + slug, import.meta.url).href;
  photo.alt = tamil ? ta : en;
  photo.id = 'hero-img';
  photo.sizes = document.querySelector('#hero-img').sizes;
  photo.srcset = path + '-480.webp 480w, ' + path + '.webp 1200w';
  photo.src = path + '.webp';
  try { await photo.decode(); }
  catch {
    if (pending === next) {
      pending = current;
      controls.querySelector('b').textContent = '0' + (current + 1);
      link.title = tamil ? 'படம் கிடைக்கவில்லை' : 'Photo unavailable';
    }
    return;
  }
  if (pending !== next) return;
  current = next;
  document.querySelector('#hero-img').replaceWith(photo);
  link.removeAttribute('title');
  link.href = new URL('../../places/' + slug + '.html', import.meta.url);
  link.querySelector('span').textContent = photo.alt;
  controls.querySelector('b').textContent = '0' + (next + 1);
}
buttons.forEach((button, i) => {
  if (tamil) button.setAttribute('aria-label', i ? 'அடுத்த இடம்' : 'முந்தைய இடம்');
  button.onclick = () => change(i ? 1 : -1);
});
controls.hidden = false;
