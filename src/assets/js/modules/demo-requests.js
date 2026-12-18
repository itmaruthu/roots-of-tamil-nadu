import { $, el } from './dom.js';

const mode = $('#live-requests').dataset.page;
const output = $('#request-data');
$('#sync-state').textContent = 'Simulation · Sample data only · No messages sent';
const key = 'pitch-request';
let state = 'Draft';
try { state = sessionStorage.getItem(key) || state; } catch { /* use sample snapshots */ }
if (mode === 'nanbar' && state === 'Draft') state = 'Requested';
if (mode === 'dept') {
  output.append(el('h3', {}, 'Sivaganga · Homecomings'),
    el('p', {}, '1 request  ·  ' + (state === 'Requested' ? '1 waiting  ·  0 accepted' : '0 waiting  ·  1 accepted')),
    el('p', {class:'note'}, 'District totals only. Family names and contact details stay private.'));
} else {
  const host = mode === 'nanbar';
  const status = el('h3');
  const action = el('button', { type:'button', class:'btn', id:'demo-action' });
  function draw() {
    status.textContent = 'Kanadukathan · ' + state;
    action.textContent = host ? 'Accept visit' : 'Request a local host';
    action.hidden = state !== (host ? 'Requested' : 'Draft');
  }
  action.onclick = () => {
    state = host ? 'Accepted' : 'Requested';
    try { sessionStorage.setItem(key, state); } catch { /* snapshots still work */ }
    draw();
  };
  output.append(status, el('p', {}, 'Sivaganga · Five days · Village walk and family temple visit'), action);
  draw();
}
output.dataset.sample = 'true';
