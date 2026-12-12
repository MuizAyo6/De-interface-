(function () {
  var form = document.getElementById('form');
  var btn = document.getElementById('submit');
  var loadedAt = Date.now();
  var submitting = false;
  var required = ['name', 'surname', 'email', 'phone', 'school', 'reason', 'area'];

  document.getElementById('cta').addEventListener('click', function (e) {
    e.preventDefault();
    var t = document.getElementById('register');
    t.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });

  function setErr(field, msg) {
    var el = document.getElementById('err-' + field);
    if (!el) return;
    el.textContent = msg || '';
    el.classList.toggle('show', !!msg);
    var input = form.elements[field];
    if (input && input.setAttribute && input.type !== 'radio') {
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (msg) input.setAttribute('aria-describedby', (input.getAttribute('aria-describedby') || '').split(' ').filter(function (x) { return x && x.indexOf('err-') !== 0; }).concat('err-' + field).join(' '));
    }
  }

  function clientValidate(d) {
    var e = {};
    required.forEach(function (f) { if (!d[f]) e[f] = 'This field is required.'; });
    if (d.email && !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(d.email)) e.email = 'Enter a valid email address, like name@example.com.';
    if (d.phone && !/^(?:\+?234|0)[789][01]\d{8}$/.test(d.phone.replace(/[\s\-().]/g, ''))) e.phone = 'Enter a Nigerian number, like 0803 123 4567 or +234 803 123 4567.';
    if (d.reason && d.reason.length < 20) e.reason = 'Tell us a little more (at least 20 characters).';
    if (!d.proximity) e.proximity = 'Choose how close you are to Ikeja.';
    if (!d.availability) e.availability = 'Let us know if you’d be available.';
    return e;
  }

  function data() {
    var fd = new FormData(form), d = {};
    fd.forEach(function (v, k) { d[k] = typeof v === 'string' ? v.trim() : v; });
    return d;
  }

  function showErrors(errs) {
    ['name', 'surname', 'email', 'phone', 'school', 'reason', 'profession', 'area', 'proximity', 'availability']
      .forEach(function (f) { setErr(f, errs[f]); });
    var first = Object.keys(errs)[0];
    if (first) {
      var target = form.elements[first];
      if (target && target.length && target[0]) target = target[0];
      if (target && target.focus) target.focus();
    }
  }

  form.addEventListener('input', function (e) {
    var n = e.target.name;
    if (n) setErr(n, '');
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (submitting) return;
    var formErr = document.getElementById('err-form');
    formErr.textContent = ''; formErr.classList.remove('show');
    var d = data();
    var errs = clientValidate(d);
    if (Object.keys(errs).length) { showErrors(errs); return; }

    d.elapsed = Date.now() - loadedAt;
    submitting = true; btn.disabled = true; btn.textContent = 'Sending…';

    var url = (window.PICNIC_CONFIG || {}).SCRIPT_URL || '';
    if (!/^https:\/\/script\.google\.com\//.test(url)) {
      submitting = false; btn.disabled = false; btn.textContent = 'Submit My Interest';
      formErr.textContent = 'This form isn’t connected yet, so your response was not sent. Please try again later.';
      formErr.classList.add('show');
      return;
    }

    function reset() { submitting = false; btn.disabled = false; btn.textContent = 'Submit My Interest'; }

    // text/plain keeps this a "simple" request, so the browser doesn't need a CORS preflight.
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(d)
    }).then(function (r) { return r.json(); }).then(function (res) {
      if (res && res.ok) {
        document.getElementById('formView').hidden = true;
        var t = document.getElementById('thanks');
        t.hidden = false; t.focus();
        t.scrollIntoView({ behavior: 'auto', block: 'start' });
        return;
      }
      reset();
      if (res && res.errors) { showErrors(res.errors); return; }
      formErr.textContent = (res && res.error) || 'Something went wrong. Please try again.';
      formErr.classList.add('show');
    }).catch(function () {
      reset();
      formErr.textContent = 'We couldn’t confirm your response was received. Check your connection and try again. Repeat submissions are ignored, so you won’t be counted twice.';
      formErr.classList.add('show');
    });
  });
})();
