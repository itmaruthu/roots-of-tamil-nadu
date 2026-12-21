// Keep rehearsal completely separate from authentication and live mutations.
if (new URLSearchParams(location.search).has('pitch')) import('./modules/demo-requests.js');
else if (location.pathname.endsWith('/nanbar.html') && new URLSearchParams(location.search).has('judge')) import('./modules/judge-room.js');
else if(location.pathname.endsWith('/roots.html') && new URLSearchParams(location.search).get('admin')==='1') location.replace('admin.html');
else {
  // Keep the visitor's choice while the account and research modules download.
  for (const link of document.querySelectorAll('[data-package]')) {
    link.addEventListener('click', () => {
      document.querySelector('#service-start').dataset.choice = link.dataset.package;
    });
  }
  import('./requests.js');
}
