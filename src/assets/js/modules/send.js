// One way to send a request to the Roots team from any page: the family leaves one contact detail and presses Send.
// Where a forms backend is configured (Netlify Forms, see the hidden "request" form in the page), the request is
// posted and the family sees a reference to quote. Anywhere else (previews, GitHub Pages, no network) the page
// says so plainly and offers the same request by email, Gmail or copy, so nothing is lost and nothing is faked.
import { el } from './dom.js';
import { track } from './track.js';

const script = document.querySelector('script[data-email]');
const EMAIL = script?.dataset.email || '';
const BACKEND = script?.dataset.forms || '';
const canPost = () => BACKEND === 'netlify' && !/claude|localhost|127\.0\.0\.1|github\.io/.test(location.hostname);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[\d\s()-]{8,18}$/;
const contactOk = (v) => EMAIL_RE.test(v) || (PHONE_RE.test(v) && v.replace(/\D/g, '').length >= 8);

/** A short reference the family can quote, e.g. R-4K7Q. Not a secret; it only helps the team find the request. */
const reference = () => `R-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

/**
 * kind: 'homecoming' | 'research' | 'package' | 'custom'
 * subject: string or () => string; text: () => string (the request as plain text)
 * facts: small ids for the funnel event (district, package id)
 * reply: how soon the team replies, e.g. 'two working days'
 */
export function requestBox({ kind, subject, text, facts = {}, reply = 'two working days', label = 'Send the request' }) {
  const id = `req-${kind}-${Math.random().toString(36).slice(2, 7)}`;
  const subj = () => (typeof subject === 'function' ? subject() : subject);
  const input = el('input', { id: `${id}-c`, name: 'contact', autocomplete: 'email', inputmode: 'email', required: true, maxlength: '80',
    'aria-describedby': `${id}-h ${id}-e` });
  const err = el('p', { class: 'req-err', id: `${id}-e`, 'aria-live': 'polite' });
  const btn = el('button', { class: 'btn', type: 'submit' }, label);
  const status = el('div', { class: 'req-status', role: 'status', 'aria-live': 'polite' });
  const check = () => {
    const v = input.value.trim();
    const ok = contactOk(v);
    err.textContent = !v ? 'Add an email address or a phone number with the country code, so we can reply.' : ok ? '' : 'That does not look like an email address or a phone number. Check it and try again.';
    input.setAttribute('aria-invalid', String(!ok));
    return ok;
  };
  input.addEventListener('blur', () => { if (input.value.trim()) check(); });
  input.addEventListener('input', () => { if (input.getAttribute('aria-invalid') === 'true') { err.textContent = ''; input.removeAttribute('aria-invalid'); } });

  const fallback = (body) => {
    const mailHref = `mailto:${EMAIL}?subject=${encodeURIComponent(subj())}&body=${encodeURIComponent(body)}`;
    const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(EMAIL)}&su=${encodeURIComponent(subj())}&body=${encodeURIComponent(body)}`;
    const copy = el('button', { class: 'btn btn--ghost', type: 'button', on: { click: async (e) => {
      try { await navigator.clipboard.writeText(`To: ${EMAIL}\nSubject: ${subj()}\n\n${body}`); e.currentTarget.textContent = 'Copied'; } catch { e.currentTarget.textContent = 'Copy not available'; }
    } } }, 'Copy the request');
    return el('div', { class: 'req-acts' },
      el('a', { class: 'btn', href: mailHref, on: { click: () => track('request_click', { kind, via: 'email', ...facts }) } }, 'Email the request'),
      el('a', { class: 'btn btn--ghost', href: gmailHref, target: '_blank', rel: 'noopener noreferrer', on: { click: () => track('request_click', { kind, via: 'gmail', ...facts }) } }, 'Write it in Gmail'),
      copy);
  };

  const form = el('form', { class: 'req-form', novalidate: true, on: { submit: async (e) => {
    e.preventDefault();
    if (!check()) { input.focus(); return; }
    const contact = input.value.trim();
    const ref = reference();
    const body = `${text()}\n\nReply to: ${contact}\nReference: ${ref}`;
    btn.disabled = true; btn.textContent = 'Sending…';
    let sent = false;
    if (canPost()) {
      try {
        const res = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ 'form-name': 'request', kind, subject: subj(), contact, reference: ref, request: body }).toString() });
        sent = res.ok;
      } catch { sent = false; }
    }
    track(sent ? 'request_sent' : 'request_unsent', { kind, ...facts });
    if (sent) {
      form.replaceChildren(el('div', { class: 'req-done', role: 'status' },
        el('p', { class: 'req-done-h' }, `Request sent. Your reference is ${ref}.`),
        el('p', {}, `A Roots team member will reply to ${contact} within ${reply}. Nothing is booked or paid until you agree.`)));
      return;
    }
    btn.disabled = false; btn.textContent = label;
    status.replaceChildren(
      el('p', {}, el('b', {}, 'This copy of the site cannot send requests itself. '), `Send it by email instead: it is ready, with your reply address and reference ${ref}.`),
      fallback(body));
  } } },
    el('label', { for: input.id }, 'Your email or WhatsApp number'),
    el('div', { class: 'req-row' }, input, btn),
    el('small', { id: `${id}-h` }, `We reply within ${reply}. Used only to answer this request.`),
    err);
  return el('div', { class: 'req-box' }, form, status);
}
