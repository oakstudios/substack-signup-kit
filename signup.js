/*! Substack Signup Kit | oakstudios | MIT */
(function () {
  'use strict';

  const forms = new WeakMap();

  /**
   * Attach signup handling to a form or CSS selector.
   * Calling mount again updates its options without adding another listener.
   */
  function mount(form, options = {}) {
    if (typeof form === 'string') form = document.querySelector(form);
    if (!form) throw new Error('Signup form not found.');

    const existing = forms.get(form);
    if (existing) {
      Object.assign(existing.options, options);
      return existing;
    }

    const input = form.querySelector('input[type=email]');
    const button = form.querySelector('button[type=submit]') ||
      form.querySelector('input[type=submit]');
    const status = form.querySelector('[data-signup-status]');
    const link = form.querySelector('[data-signup-fallback]');

    if (!input || !button) {
      throw new Error('Signup form requires an email input and submit control.');
    }

    const config = {
      loadingText: 'Subscribing…',
      successText: 'Check your inbox to confirm your subscription.',
      errorText: 'We couldn’t complete the request. Use the link below to finish signing up.',
      timeout: 5000,
      ...options
    };

    const ui = { form, input, button, status, link, options: config };
    forms.set(form, ui);

    // Callbacks and DOM events let the host page customize the UI.
    function notify(name, result) {
      try {
        config[name]?.(result, ui);
      } catch (error) {
        console.error('Substack Signup Kit callback:', name, error);
      }

      form.dispatchEvent(new CustomEvent(
        'substack:' + name.slice(2).toLowerCase(),
        { detail: result }
      ));
    }

    async function submit(event) {
      event.preventDefault();
      if (!form.reportValidity() || button.disabled) return;

      const email = input.value.trim();
      const welcome = new URL(form.action);
      welcome.searchParams.set('email', email);

      if (link) {
        link.href = welcome.href;
        link.hidden = true;
      }

      button.disabled = true;
      form.setAttribute('aria-busy', 'true');
      if (status) status.textContent = config.loadingText;

      const result = {
        state: 'unconfirmed',
        email,
        fallbackUrl: welcome.href,
        httpStatus: null
      };

      notify('onStart', { ...result, state: 'submitting' });

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), config.timeout);

      try {
        // Substack's undocumented free signup endpoint.
        const response = await fetch(new URL('/api/v1/free', welcome.origin), {
          method: 'POST',
          mode: 'cors',
          credentials: 'omit',
          // Match the original demo regardless of the embedding page's policy.
          referrerPolicy: 'no-referrer',
          redirect: 'error',
          body: new URLSearchParams({
            email,
            source: 'subscribe_page',
            first_url: location.href,
            current_url: location.href
          }),
          signal: controller.signal
        });

        if (response.type !== 'opaque' && response.type !== 'opaqueredirect') {
          result.httpStatus = response.status;
          result.state = response.ok ? 'accepted' : 'rejected';
        }
      } catch {
        // CORS and network failures do not prove the signup failed.
        // Leave the result unconfirmed and offer the normal signup link.
      } finally {
        clearTimeout(timer);
        button.disabled = false;
        form.removeAttribute('aria-busy');
      }

      if (status) {
        status.textContent = result.state === 'rejected'
          ? config.errorText
          : config.successText;
      }
      if (link) link.hidden = false;

      const callback = {
        accepted: 'onAccepted',
        rejected: 'onError',
        unconfirmed: 'onUnconfirmed'
      }[result.state];

      notify(callback, result);
      notify('onComplete', result);
    }

    form.addEventListener('submit', submit);
    return ui;
  }

  function init(root = document) {
    root.querySelectorAll('form[data-substack-signup]').forEach(form => mount(form));
  }

  window.SubstackSignup = { mount, init };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => init());
  } else {
    init();
  }
})();
