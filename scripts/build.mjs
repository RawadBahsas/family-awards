// Bundles the player and TV screens into public/app.js, compiled for browsers as old as Chrome 38 (2016 TVs).
// Run `npm run build` after changing client/ or any script it imports from public/, and commit the result.
import { build } from "esbuild";
import { transformAsync } from "@babel/core";
import presetEnv from "@babel/preset-env";
import polyfills from "babel-plugin-polyfill-corejs3";

const root = new URL("..", import.meta.url).pathname;
// The browser modules import each other by site path, such as "/common.js".
const sitePaths = { name: "site-paths", setup: (b) => b.onResolve({ filter: /^\/[a-z]+\.js$/ }, (a) => ({ path: root + "public" + a.path })) };

const bundle = await build({
  stdin: { contents: 'import "./client/shims.js"; import "./client/player.js";', resolveDir: root },
  bundle: true, format: "esm", target: "esnext", write: false, plugins: [sitePaths],
});
const { code } = await transformAsync(bundle.outputFiles[0].text, {
  configFile: false, babelrc: false, compact: false, sourceType: "module",
  targets: { chrome: "38" },
  presets: [[presetEnv, { modules: false }]],
  plugins: [[polyfills, { method: "usage-global", version: "3.52" }]],
});
await build({
  stdin: { contents: code, resolveDir: root },
  bundle: true, format: "iife", target: "es5", minify: true, charset: "utf8", outfile: root + "public/app.js",
  banner: { js: "/* Built from client/ by `npm run build`. Do not edit. */" },
});
