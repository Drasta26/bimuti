// Beta gate for PeMA and PillPal: the code is today's date as ddmmyy (UK time, or the visitor's own date).
// PeMA also takes the words "Mental Spa", capitals or not.
// A light gate for testers, not a password: nothing is stored by this page. The code is passed to the app in the
// part of the address after #, which browsers never send over the network, so the app does not ask again.
(function () {
  'use strict';
  var APPS = {
    'pema-open': { name: 'PeMA', url: 'https://pema.bimuti.com/', icon: 'gate-icon-pema', words: 'mental spa' },
    'pillpal-open': { name: 'PillPal', url: 'https://pillpal.bimuti.com/', icon: 'gate-icon-pillpal' }
  };
  var app = null;
  var dlg = document.getElementById('beta-gate');
  if (!dlg || typeof dlg.showModal !== 'function') return;
  var form = document.getElementById('gate-form');
  var input = document.getElementById('gate-code');
  var msg = document.getElementById('gate-msg');

  function ddmmyy(timeZone) {
    var opts = { day: '2-digit', month: '2-digit', year: '2-digit' };
    if (timeZone) opts.timeZone = timeZone;
    var parts = {};
    new Intl.DateTimeFormat('en-GB', opts).formatToParts(new Date()).forEach(function (p) { parts[p.type] = p.value; });
    return parts.day + parts.month + parts.year;
  }

  function openGate(chosen) {
    app = chosen;
    Object.keys(APPS).forEach(function (id) { document.getElementById(APPS[id].icon).hidden = APPS[id] !== app; });
    document.getElementById('gate-title').textContent = app.name + ' beta';
    document.getElementById('gate-go-text').textContent = 'Open ' + app.name;
    input.value = ''; msg.textContent = ''; input.removeAttribute('aria-invalid');
    // Digits only, unless this app also takes words
    var help = document.getElementById('gate-help');
    if (app.words) {
      help.textContent = 'Enter the entry code or today\u2019s code.';
      input.setAttribute('inputmode', 'text'); input.removeAttribute('pattern');
      input.setAttribute('maxlength', '30'); input.setAttribute('autocapitalize', 'words');
      input.setAttribute('autocorrect', 'off'); input.setAttribute('aria-label', 'Entry code');
    } else {
      help.textContent = 'Enter today\u2019s 6-digit beta code.';
      input.setAttribute('inputmode', 'numeric'); input.setAttribute('pattern', '[0-9]*');
      input.setAttribute('maxlength', '6'); input.removeAttribute('autocapitalize');
      input.removeAttribute('autocorrect'); input.setAttribute('aria-label', 'Beta code');
    }
    dlg.showModal();
    input.focus();
  }
  Object.keys(APPS).forEach(function (id) {
    document.getElementById(id).addEventListener('click', function () { openGate(APPS[id]); });
  });
  document.getElementById('gate-cancel').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  input.addEventListener('input', function () {
    if (!app.words) input.value = input.value.replace(/\D/g, '').slice(0, 6);
    msg.textContent = '';
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var code = input.value.trim().replace(/\s+/g, ' ');
    // The words are passed on as today's date code, which the app reads from the address
    if (app.words && code.toLowerCase() === app.words) code = ddmmyy('Europe/London');
    var ok = code.length === 6 && (code === ddmmyy('Europe/London') || code === ddmmyy());
    if (ok) { msg.textContent = 'Opening ' + app.name + '…'; window.location.href = app.url + '#beta=' + code; return; }
    input.setAttribute('aria-invalid', 'true');
    msg.textContent = app.words
      ? (code ? 'That code is not right. Please try again.' : 'Please enter the entry code.')
      : (code.length < 6 ? 'Please enter all 6 digits.' : 'That code is not right. Please try again.');
    input.select();
  });
})();
