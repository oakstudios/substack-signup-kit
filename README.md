# Substack Signup Kit

A lightweight, drop in signup form for your Substack publication. Fully customizable with HTML/CSS. No backend required.

[Open the generator](https://oakstudios.github.io/substack-signup-kit/) (once GitHub Pages is enabled).

## Usage

Enter your publication username or custom domain in the generator, then copy the embed code. Themes are preview examples only; style the HTML however you like.

The embed uses a commit-pinned script on jsDelivr. For self-hosting, download [signup.js](signup.js) and change the script URL.

## Callbacks

`SubstackSignup.mount(form, options)` accepts an HTML form or selector. Forms marked with `data-substack-signup` are initialized automatically; calling mount again updates their options.

```js
SubstackSignup.mount('#newsletter', {
  loadingText: 'Sending…',
  successText: 'Check your inbox to confirm your subscription.',
  errorText: 'Could not complete the request.',
  onStart(result, ui) {
    ui.button.textContent = 'Sending…';
  },
  onComplete(result, ui) {
    ui.button.textContent = result.state === 'rejected' ? 'Try again' : '✓';
  }
});
```

Call mount after the script and form have loaded.

| Callback | State | DOM event |
| --- | --- | --- |
| onStart | submitting | substack:start |
| onAccepted | accepted (readable HTTP 2xx) | substack:accepted |
| onUnconfirmed | unconfirmed (response unreadable) | substack:unconfirmed |
| onError | rejected (readable non-2xx) | substack:error |
| onComplete | all final states | substack:complete |

Callbacks receive `result` (state, HTTP status, email, fallback URL) and `ui` (form, input, button, status, link, options). DOM events carry the result in `event.detail`. Avoid forwarding email addresses to analytics.

## Limitations

The script uses Substack's undocumented `/api/v1/free` endpoint. CORS can hide a successful response, so a request isn't proof that a new subscription was created or an email was sent. The fallback link opens the normal welcome page with an encoded email query parameter. Test your publication before using this in production.

Independent project, not affiliated with Substack.

## Development

Open `index.html` to preview. Run `node test.cjs` for the client tests.

- `signup.js` — browser client
- `demo.js` — live demo and embed generator
- `index.html` — demo page

MIT license.
