// Keep rehearsal completely separate from authentication and live mutations.
if (new URLSearchParams(location.search).has('pitch')) import('./modules/demo-requests.js');
else import('./requests.js');
