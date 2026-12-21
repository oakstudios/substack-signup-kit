/* Demo and embed generator */
(function () {
  'use strict';

  const CDN = 'https://cdn.jsdelivr.net/gh/oakstudios/substack-signup-kit@8b0d0c90972afa83b2f10dc8396002022acb92c1/signup.js';

  const themes = [
    {
      name: 'Minimal',
      background: '#fff',
      text: '#191919',
      muted: '#5d5d5d',
      border: '#c5c5c5',
      input: '#fff',
      button: '#171717',
      buttonText: '#fff',
      radius: '7px',
      font: 'system-ui, sans-serif',
      padding: '12px'
    },
    {
      name: 'Editorial',
      background: '#fff7e8',
      text: '#342a20',
      muted: '#645346',
      border: '#ba9c7e',
      input: '#fffdfa',
      button: '#9f3d20',
      buttonText: '#fff',
      radius: '2px',
      font: 'Georgia, serif',
      padding: '21px'
    },
    {
      name: 'Midnight',
      background: '#181825',
      text: '#f3f1ff',
      muted: '#cdcae1',
      border: '#77758b',
      input: '#2a293b',
      button: '#c9b6ff',
      buttonText: '#211039',
      radius: '12px',
      font: 'system-ui, sans-serif',
      padding: '21px'
    }
  ];

  const $ = selector => document.querySelector(selector);
  const form = $('#newsletter');
  const emailInput = form.querySelector('input');
  const subscribe = form.querySelector('button');
  const status = $('[data-signup-status]');
  const fallback = $('[data-signup-fallback]');
  const publication = $('#publication');
  const destination = $('#destination');
  const snippet = $('#snippet');
  const copy = $('#copy');
  const copyStatus = $('#copy-status');
  const error = $('#error');

  let themeIndex = 2;
  let validPublication = false;

  // Accept a Substack username or a full custom domain.
  function publicationOrigin(value) {
    const name = value.trim();
    if (!name) throw new Error('Enter a publication.');

    if (/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(name)) {
      return new URL('https://' + name.toLowerCase() + '.substack.com').origin;
    }

    const url = new URL(name.includes('://') ? name : 'https://' + name);
    if (url.protocol !== 'https:' || url.username || url.password ||
        !url.hostname.includes('.') || url.port) {
      throw new Error('Enter a Substack username or HTTPS domain.');
    }

    return url.origin;
  }

  function renderSnippet(welcomeUrl) {
    // Themes belong to the preview, not the embed.
    snippet.value = `<form id="newsletter" data-substack-signup action="${welcomeUrl}" method="get">
  <input type="email" name="email" aria-label="Email address" placeholder="Email address" autocomplete="email" required>
  <button type="submit">Subscribe</button>
  <p><small>By subscribing, you agree to Substack’s <a href="https://substack.com/tos">Terms</a> and <a href="https://substack.com/privacy">Privacy Policy</a>.</small></p>
  <p data-signup-status role="status" aria-live="polite"></p>
  <a data-signup-fallback href="${welcomeUrl}" hidden>Didn’t receive it?</a>
</form>
<script src="${CDN}" defer></script>`;
  }

  function updatePublication() {
    copyStatus.textContent = '';
    status.hidden = true;
    fallback.hidden = true;
    subscribe.textContent = 'Subscribe';

    try {
      const origin = publicationOrigin(publication.value);
      const welcome = new URL('/welcome', origin);

      form.action = welcome.href;
      fallback.href = welcome.href;
      destination.textContent = 'Live signup for ' + welcome.hostname + '.';
      validPublication = true;

      error.hidden = true;
      renderSnippet(welcome.href);
    } catch {
      validPublication = false;
      form.removeAttribute('action');
      destination.textContent = 'Enter a publication to activate the demo.';
      error.textContent = 'Enter a valid publication username or HTTPS domain.';
      error.hidden = false;
      snippet.value = '';
    }

    emailInput.disabled = !validPublication;
    subscribe.disabled = !validPublication;
    copy.disabled = !validPublication;
  }

  function applyTheme() {
    const theme = themes[themeIndex];
    $('#theme-name').textContent = theme.name;

    const variables = {
      bg: theme.background,
      text: theme.text,
      muted: theme.muted,
      border: theme.border,
      input: theme.input,
      button: theme.button,
      'button-text': theme.buttonText,
      radius: theme.radius,
      font: theme.font,
      padding: theme.padding
    };

    for (const [name, value] of Object.entries(variables)) {
      form.style.setProperty('--ssk-' + name, value);
    }
  }

  // The demo uses the same callbacks available to anyone embedding the kit.
  SubstackSignup.mount(form, {
    onStart(result, ui) {
      ui.button.textContent = 'Sending…';
      status.hidden = false;
      publication.disabled = true;
    },
    onComplete(result, ui) {
      ui.button.textContent = result.state === 'rejected' ? 'Try again' : '✓';
      publication.disabled = false;
    }
  });

  form.addEventListener('submit', event => {
    if (!validPublication) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  emailInput.addEventListener('input', () => {
    if (subscribe.disabled) return;
    subscribe.textContent = 'Subscribe';
    status.hidden = true;
    fallback.hidden = true;
  });

  publication.addEventListener('input', updatePublication);

  $('#theme-prev').addEventListener('click', () => {
    themeIndex = (themeIndex + themes.length - 1) % themes.length;
    applyTheme();
  });

  $('#theme-next').addEventListener('click', () => {
    themeIndex = (themeIndex + 1) % themes.length;
    applyTheme();
  });

  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(snippet.value);
      copyStatus.textContent = 'Copied.';
    } catch {
      snippet.focus();
      snippet.select();
      copyStatus.textContent = 'Select and copy the code.';
    }
  });

  updatePublication();
  applyTheme();
})();
