
# Jitar | Website

The Jitar website introduces the Jitar runtime, what it does and how it works.
It's targeted at developers and architects who consider using Jitar for their applications.

The latest version of the website can be found online at [https://jitar.dev](https://jitar.dev).

To run and update the website locally, the instruction can be found below.

## Building the website

To run the website locally, you need to have [Node.js](https://nodejs.org) installed.
To build the website, execute the following commands:

```bash
npm install
npm run build
```

The website can be served from the ``dist`` folder with any static file server.
We use the [Live server](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer) extension for Visual Studio Code to run the website locally.

The build minifies the HTML, CSS and JavaScript with [minify](https://github.com/coderaiser/minify), configured in ``.minify.json``.
JavaScript is minified with terser, because the default minifier reorders statements in a way that breaks the script.

The version badge in the hero (the element with the ``data-jitar-version`` attribute) is filled in by ``scripts/version.mjs`` as the last build step.
It reads the version from ``packages/jitar/package.json`` and shows its major and minor part (for example ``v0.13``), so the website must be built from within the repository.
The version in ``src/index.html`` is only a placeholder for serving the ``src`` folder directly.

## Updating the website

The website is written in plain HTML, CSS and JavaScript, without dependencies. Its files are located in the ``src`` folder:

- ``index.html`` holds all content, including an SVG icon sprite, the static hero graphic and the static parts of the animations.
- ``site.css`` holds all styles. It's dark by default and follows the light color scheme of the operating system.
- ``site.js`` holds the page behavior and the animations: development versus deployment (how it works) and the topology explorer.
- ``llms.txt`` introduces Jitar to AI agents and links to the documentation, which has its own ``llms.txt`` with all pages. Update it when the message of the website or a linked page changes.

For developing and testing, the website can also be served from the ``src`` folder.
It must be served over HTTP (not opened as a file), because ``site.js`` is loaded as a module.

Animations only run while they are on screen, and are replaced by a static end state when the visitor prefers reduced motion.

## Updating the social image

The social (Open Graph) image ``src/images/jitar-og.png`` is rendered from ``og/og.html``, which isn't part of the published website.
After changing it, render a new 1200 x 630 image with headless Chrome (macOS path shown):

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 --screenshot=src/images/jitar-og.png "file://$PWD/og/og.html"
```
