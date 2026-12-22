// Beta gate for PeMA and PillPal: the code is today's date as ddmmyy (UK time, or the visitor's own date).
// A light gate for testers, not a password: nothing is stored by this page. The code is passed to the app in the
// part of the address after #, which browsers never send over the network, so the app does not ask again.
(function () {
  'use strict';
  var APPS = {
    'pema-open': { name: 'PeMA', url: 'https://pema.bimuti.com/', icon: 'gate-icon-pema' },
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
    dlg.showModal();
    input.focus();
  }
  Object.keys(APPS).forEach(function (id) {
    document.getElementById(id).addEventListener('click', function () { openGate(APPS[id]); });
  });
  document.getElementById('gate-cancel').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  input.addEventListener('input', function () { input.value = input.value.replace(/\D/g, '').slice(0, 6); msg.textContent = ''; });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var code = input.value;
    var ok = code.length === 6 && (code === ddmmyy('Europe/London') || code === ddmmyy());
    if (ok) { msg.textContent = 'Opening ' + app.name + '…'; window.location.href = app.url + '#beta=' + code; return; }
    input.setAttribute('aria-invalid', 'true');
    msg.textContent = code.length < 6 ? 'Please enter all 6 digits.' : 'That code is not right. Please try again.';
    input.select();
  });
})();
