export default {
  "id": "slogan-block",
  "version": 1,
  "name": "Slogan block",
  "method": "Uppercase the explicit slogan or scene lettering, wrap at word boundaries, and scale the pinned Apache-licensed glyph atlas to fit the selected column. Seed selects the ink band.",
  "integers": {
    "column": [
      40,
      25,
      100
    ]
  },
  "constants": {
    "stock": "#e7dbc0",
    "ink": "#292e2c",
    "bands": [
      "#a94334",
      "#26544d",
      "#313c43"
    ],
    "face": "Open Sans Condensed Bold / coverage atlas 1",
    "marginPct": 5,
    "lineHeight": 58,
    "baseline": 44
  },
  "enums": {
    "side": [
      "left",
      "right"
    ]
  },
  "text": {
    "max": 160
  },
  "replay": {
    "pixelEntry": "../index.mjs#applyStyle",
    "pngEntry": "../png.mjs#encodePng",
    "digestAlgorithm": "SHA-256",
    "modules": {
      "../index.mjs": "feaebdbb13064f33d6dcc4f32f55c3a0f2060eeb1a85a9802acc5a17e83695b5",
      "../recipe.mjs": "16bc8badf8d84acf65164ab290939ed1df8ce342fc1904d09d979cc458df424b",
      "../png.mjs": "1a21789ffb9bca429bb2c75a54b7760d589277f57f175aeea416c51972388054",
      "../vendor/zlib.mjs": "a7c383147c4f36cb14046bab4be198888db9ff0cb35548a6e7c2d133c04ba45a",
      "../slogan.mjs": "e7d96a24aa8c16c06f321a96885403a74d4ada8384250853e7263d87f063b2d1",
      "../vendor/open-sans-condensed-v1.mjs": "535c60b1f95347d1b524ac0d1c79b961d3d6d643f144d4d24cd040ec75b8aa7a"
    },
    "output": "RGBA8 straight, PNG color type 6; one pass at the requested scope. Context lettering is an input when params.text is empty."
  }
};
