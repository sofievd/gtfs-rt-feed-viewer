# gtfs-probuf-web

This template should help get you started developing with Vue 3 in Vite.

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Recommended Browser Setup

- Chromium-based browsers (Chrome, Edge, Brave, etc.):
  - [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd) 
  - [Turn on Custom Object Formatter in Chrome DevTools](http://bit.ly/object-formatters)
- Firefox:
  - [Vue.js devtools](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/)
  - [Turn on Custom Object Formatter in Firefox DevTools](https://fxdx.dev/firefox-devtools-custom-object-formatters/)

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

Use Node.js 24.11 or later on the Node 24 release line, or Node.js 22.22 or later on the Node 22 release line. GitHub Pages builds use Node.js 24.

```sh
npm install
```

### Compile and Hot-Reload for Development

Set `VITE_MAPTILER_API_KEY` in the root `.env` file (see `.env.example`) and restart Vite after changing it. Allow your local development hostname in the MapTiler key settings.

```sh
npm run dev
```

### Compile and Minify for Production

For GitHub Pages, add a browser key as the `MAPTILER_API_KEY` secret in the `github-pages` environment. The workflow passes it to Vite at build time. The key is included in the browser bundle, so set its allowed HTTP origin to `gtfsrt.com` in MapTiler.

```sh
npm run build
```
