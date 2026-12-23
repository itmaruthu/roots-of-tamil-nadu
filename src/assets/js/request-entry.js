// Keep rehearsal completely separate from authentication and live mutations.
if (new URLSearchParams(location.search).has('pitch')) import('./modules/demo-requests.js');
else if (location.pathname.endsWith('/nanbar.html') && new URLSearchParams(location.search).has('judge')) import('./modules/judge-room.js');
else if(location.pathname.endsWith('/roots.html') && new URLSearchParams(location.search).get('admin')==='1') location.replace('admin.html');
else {
  // Keep the visitor's choice while the account and research modules download.
  for (const link of document.querySelectorAll('.service-options [data-package]')) {
    const row = link.closest('article');
    link.dataset.label = [row.querySelector('h3'), row.querySelector('.package-price')]
      .map(node => node.textContent).join(' · ');
    link.addEventListener('click', () => {
      const start = document.querySelector('#service-start');
      start.dataset.choice = link.dataset.package;
      const choice = document.querySelector('#service-choice');
      choice.textContent = link.dataset.label;
      choice.hidden = Boolean(start.querySelector('select[name=kind]'));
    });
  }
  import('./requests.js').catch(() => {
    const status = document.querySelector('#sync-state');
    if (status) status.textContent = document.documentElement.lang === 'ta'
      ? 'கணக்கைத் திறக்க முடியவில்லை. இணைய இணைப்பைச் சரிபார்த்து பக்கத்தை மீண்டும் திறக்கவும்.'
      : 'Account tools could not load. Check your connection and reload the page.';
  });
}
