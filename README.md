# High Hedge Check

A free calculator that shows whether a hedge is too tall by the UK government's published method: **[highhedgecheck.github.io](https://highhedgecheck.github.io/)**

It asks five questions, gives one answer and shows every source. It is a guide, not legal advice, and it is not an official tool.

## What is in here

- Three pages in plain HTML, CSS and JavaScript. No framework, cookies or tracking.
- One calculation file, `js/hedge.js`, used by the calculator and by the checks.
- 60 checks: 23 official examples and 37 of our own. Run them with `node tools/run-checks.js`, or with the button on the [How it works](https://highhedgecheck.github.io/how-it-works.html#checks) page.
- A short animated film in `video/`. The drawings, the music and the sound effects are made by the code in `tools/film/`.

The hero pictures are given their movement by `tools/animate-heroes.js`.

To see the site on your own computer, run `node tools/serve.js` and open http://localhost:4174/.

## Credits

- Made by [MSKWEB](https://mskweb.org), with help from Claude, an AI assistant by Anthropic.
- Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). Based on "[Hedge height and light loss](https://www.gov.uk/government/publications/hedge-height-and-light-loss/hedge-height-and-light-loss)" (Crown copyright 2004), published on GOV.UK.
- The voice in the film is made by [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), an open voice model (Apache 2.0).
- Font: Atkinson Hyperlegible Next, under the SIL Open Font License (see `font/LICENSE.txt`).
