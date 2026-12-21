const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(
  fs.existsSync('dist/signup.js') ? 'dist/signup.js' : 'signup.js', 'utf8'
);

async function test(expected, fetch, submitSelector = 'button[type=submit]') {
  const input = { value: 'demo@example.com' };
  const button = { disabled: false, textContent: 'Subscribe' };
  const status = { textContent: '' };
  const link = { hidden: true };
  const elements = {
    'input[type=email]': input,
    [submitSelector]: button,
    '[data-signup-status]': status,
    '[data-signup-fallback]': link
  };

  const events = [];
  const listeners = [];
  const form = {
    action: 'https://example.substack.com/welcome',
    querySelector: selector => elements[selector],
    reportValidity: () => true,
    addEventListener: (name, handler) => {
      if (name === 'submit') listeners.push(handler);
    },
    dispatchEvent: event => events.push(event.type),
    setAttribute() {},
    removeAttribute() {}
  };

  const context = {
    window: {},
    document: {
      readyState: 'complete',
      querySelectorAll: () => [],
      querySelector: () => form
    },
    location: { href: 'https://website.example/' },
    URL, URLSearchParams, AbortController, setTimeout, clearTimeout, console, fetch,
    CustomEvent: class {
      constructor(type, { detail }) {
        this.type = type;
        this.detail = detail;
      }
    }
  };

  vm.runInNewContext(source, context);

  const states = [];
  const kit = context.window.SubstackSignup;
  kit.mount('#newsletter', {
    onStart: result => states.push(result.state),
    onComplete: (result, ui) => {
      states.push(result.state);
      ui.button.textContent = 'Done';
    }
  });
  kit.mount(form);
  assert.equal(listeners.length, 1);

  await listeners[0]({ preventDefault() {} });
  assert.deepEqual(states, ['submitting', expected]);
  assert.equal(button.disabled, false);
  assert.equal(button.textContent, 'Done');
  assert.equal(link.hidden, false);
  assert.equal(link.href, 'https://example.substack.com/welcome?email=demo%40example.com');
  assert.equal(events[0], 'substack:start');
  assert.equal(events.at(-1), 'substack:complete');
  console.log('PASS', expected);
}

(async () => {
  await test('accepted', async (url, request) => {
    assert.equal(url.href, 'https://example.substack.com/api/v1/free');
    assert.equal(request.body.get('email'), 'demo@example.com');
    assert.equal(request.referrerPolicy, 'no-referrer');
    assert.equal(request.redirect, 'error');
    assert.equal(request.credentials, 'omit');
    return { type: 'cors', status: 200, ok: true };
  });
  await test('accepted', async () => ({ type: 'cors', status: 200, ok: true }), 'input[type=submit]');
  await test('rejected', async () => ({ type: 'cors', status: 403, ok: false }));
  await test('unconfirmed', async () => { throw new TypeError('CORS'); });
  await test('unconfirmed', async () => ({ type: 'opaque', status: 0, ok: false }));
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
