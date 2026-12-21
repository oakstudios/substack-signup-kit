# Substack Signup Kit

A lightweight, independent project by **oakstudios** for adding a custom newsletter signup to your website.

## Get started

Open `index.html` in your browser. The default form is configured for oaskstudios.substack.com (verify this publication before public release). Enter your Substack publication username or custom HTTPS domain at the top; the live form and always-visible snippet update as you type. Use theme controls to cycle through Minimal, Editorial and Midnight (preview only). The snippet has no theme CSS. Test only with an address you control.

The default short embed loads the commit-pinned CDN script. You can also download and self-host `signup.js`. Alternatively choose the self-contained HTML + JavaScript format. Style the form with your own CSS. No backend, Worker, build tools, or API keys required.

## API

The external script auto-mounts forms with `data-substack-signup`. To customize a form, call `SubstackSignup.mount(selectorOrForm, options)` after loading the script. A mounted form can be configured again without adding duplicate submit handlers. Use distinct form IDs if embedding more than one snippet.

```html
<script src="signup.js"></script>
<script>
SubstackSignup.mount('#newsletter', {
  loadingText: 'Sending…',
  successText: 'Check your inbox to confirm your subscription.',
  errorText: 'Could not complete the request.',
  timeout: 5000,
  onStart(result, ui) {
    ui.button.textContent = 'Sending…';
  },
  onComplete(result, ui) {
    ui.button.textContent = result.state === 'rejected' ? 'Try again' : '✓';
  }
});
</script>
```

Place script tags after the form, or wait until the DOM loads. Generated snippets use default callbacks; customize them with the documented API when needed.

### Callbacks and events

Each callback receives `(result, ui)`, where `ui` contains `form`, `input`, `button`, optional `status` and `link`, and `options`. Callbacks may customize text, visibility, button content, classes, and analytics.

| Callback | Result state | DOM event |
| --- | --- | --- |
| onStart | submitting | substack:start |
| onAccepted | accepted; readable HTTP 2xx | substack:accepted |
| onUnconfirmed | unconfirmed; opaque, blocked or timed-out response | substack:unconfirmed |
| onError | rejected; readable non-2xx response | substack:error |
| onComplete | accepted, unconfirmed or rejected | substack:complete |

Final results include `state`, `httpStatus` (number or null), `email`, `fallbackUrl`, and `simulated`. Events carry the result in `event.detail`. Avoid forwarding email addresses to analytics. A readable HTTP success is not proof of a new subscription or confirmation email. Use `onComplete` or `onUnconfirmed` to show a check-inbox message without implying delivery was verified.

## GitHub CDN option

jsDelivr can serve JavaScript directly from a public GitHub commit. For example, **commit-pinned CDN path**:

```html
<script src="https://cdn.jsdelivr.net/gh/oakstudios/substack-signup-kit@8b0d0c90972afa83b2f10dc8396002022acb92c1/signup.js"></script>
```

The public source is at `oakstudios/substack-signup-kit`. The CDN URL pins the signup client to commit `8b0d0c90972afa83b2f10dc8396002022acb92c1`. Enable GitHub Pages from the main branch root if you want to host the demo on GitHub. Pin a specific tag or commit rather than a mutable branch. For offline use, use the inline snippet or self-host `signup.js`. GitHub Pages can serve the generator itself as a static site.

## How requests work and limitations

The script posts directly to the publication’s undocumented `/api/v1/free` endpoint; no page redirect is performed automatically. The “Didn’t receive it?” link opens `/welcome?email=...` with the address encoded; without JavaScript the native form opens the welcome page. The endpoint, welcome-page prefill and Substack behavior may change. Browser CORS rules can prevent reading the response even when a confirmation email is sent. Existing subscriptions and some failures cannot be detected reliably. Test both signup and fallback for your publication. The site must allow JavaScript and outbound requests. Never submit email without the visitor’s consent.

This project is independent and not affiliated with Substack. 

## Files

- `index.html` — demo and snippet generator
- `signup.js` — dependency-free browser client
- `test.cjs` — mock-based checks, run with `node test.cjs`

## License

MIT. See LICENSE.
