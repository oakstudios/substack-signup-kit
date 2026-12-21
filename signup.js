/*! Substack Signup Kit | oakstudios */
(function () {
  'use strict';
  // Standalone function: the generator can embed this exact source inline.
  function mount(form, options = {}) {
    if (typeof form === 'string') form = document.querySelector(form);
    if (!form) throw new Error('Signup form not found.');
    if (form.__substackSignup) {
      Object.assign(form.__substackSignup.options, options);
      return form.__substackSignup;
    }
    const input = form.querySelector('input[type=email]');
    const button = form.querySelector('button[type=submit]');
    const status = form.querySelector('[data-signup-status]');
    const link = form.querySelector('[data-signup-fallback]');
    if (!input || !button) throw new Error('Signup form needs an email input and submit button.');
    const config = Object.assign({
      loadingText: 'Subscribing…',
      successText: 'Check your inbox to confirm your subscription.',
      errorText: 'We couldn’t complete the request. Use the link below to finish signing up.',
      timeout: 5000
    }, options);
    const instance = {form, input, button, status, link, options: config};
    form.__substackSignup = instance;
    const notify = (name, detail) => {
      try {
        if (typeof config[name] === 'function') config[name](detail, instance);
      } catch (error) {
        console.error('Substack Signup Kit callback:', name, error);
      }
      form.dispatchEvent(new CustomEvent('substack:' + name.slice(2).toLowerCase(), {detail}));
    };
    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      if (!form.reportValidity() || button.disabled) return;
      const email = input.value.trim();
      const fallback = new URL(form.action);
      fallback.searchParams.set('email', email);
      if (link) {
        link.href = config.demo ? '#' : fallback.href;
        link.hidden = true;
      }
      button.disabled = true;
      form.setAttribute('aria-busy','true');
      if (status) status.textContent = config.loadingText;
      notify('onStart', {state:'submitting', email, simulated: !!config.demo});
      let result = {state:'unconfirmed', email, fallbackUrl:fallback.href, httpStatus:null, simulated:!!config.demo};
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), config.timeout);
      try {
        if (config.demo) {
          await new Promise(resolve => setTimeout(resolve, 450));
        } else {
          const response = await fetch(new URL('/api/v1/free', fallback.origin), {
            method:'POST', mode:'cors', credentials:'omit', redirect:'error',
            body:new URLSearchParams({
              email, source:'subscribe_page', first_url: location.href, current_url: location.href
            }), signal:controller.signal
          });
          if (response.type !== 'opaque' && response.type !== 'opaqueredirect') {
            result.httpStatus = response.status;
            result.state = response.ok ? 'accepted' : 'rejected';
          }
        }
      } catch {
        // A blocked or interrupted response does not tell us whether the email was sent.
      } finally {
        clearTimeout(timer);
        button.disabled = false;
        form.removeAttribute('aria-busy');
      }
      if (status) status.textContent = result.state === 'rejected' ? config.errorText : config.successText;
      if (link) link.hidden = false;
      if (result.state === 'rejected') notify('onError', result);
      else if (result.state === 'accepted') notify('onAccepted', result);
      else notify('onUnconfirmed', result);
      notify('onComplete', result);
    });
    if (link) link.addEventListener('click', event => {
      if (config.demo) {
        event.preventDefault();
        if (status) status.textContent = 'This is a demo. Generate your own form to send a real signup.';
      }
    });
    return instance;
  }
  function init(root = document) {
    root.querySelectorAll('form[data-substack-signup]').forEach(form => mount(form));
  }
  window.SubstackSignup = {mount, init};
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => init());
  else init();
})();
