// Keep rehearsal completely separate from authentication and live mutations.
if (new URLSearchParams(location.search).has('pitch')) import('./modules/demo-requests.js');
else if (location.pathname.endsWith('/nanbar.html') && new URLSearchParams(location.search).has('judge')) import('./modules/judge-room.js');
else import('./requests.js');
