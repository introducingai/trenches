# Cut Room print styles, version 1

A treatment takes straight RGBA8 source pixels in row-major order, a versioned recipe, and a scope (`sheet` or `layer`). Each layer is processed before composition. The sheet is processed after composition. Effects use a seed in the range 0 through 4,294,967,295. The source pixels, operation order, text and seed are all replay inputs. Saving a style alone does not recover any missing artwork.

```js
import {applyStyle, encodePng} from './index.mjs';
const recipe = {id:'spot-ink',version:1,seed:1208,params:{inks:2,offset:3}};
const print = applyStyle(image, recipe, {scope:'sheet'});
const originalBytes = encodePng(print);
```

The six files in `definitions/` specify the v1 methods, operative constants and integer parameters (default, minimum and maximum). The definition reader rejects unknown parameters, versions and out-of-range seeds. The executable pixel rules live in `index.mjs` and `slogan.mjs`. Preserve these versions for old recipes. Any change to their pixels or PNG bytes requires a new version.

Slogan block accepts uppercaseable text and a percentage column width. A text layer can pass its lettering as context. A sheet can supply a short explicit slogan in `params.text`. Its pinned coverage atlas derives from Open Sans Condensed Bold, distributed under Apache-2.0. It includes Latin letters, Portuguese accents, numbers and common punctuation. Unsupported characters print a question mark. Original attribution and licences ship beside the atlas. The PNG writer uses a pinned synchronous encoder, a fixed row filter and no time-dependent metadata.

`proof.mjs` supplies an independent synthetic calibration image. `vectors-v1.json` records the hash of the input, the test seed, lettering and twelve expected output fingerprints. Run `node --test public/print-styles/verify.test.mjs` from the game directory. Each published vector checks the exact RGBA and PNG outputs, including accented lettering. A full-scene comparison must also use the same underlying scene and artwork in both environments.
