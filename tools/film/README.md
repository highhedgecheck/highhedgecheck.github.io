# The film

Everything in `video/` is made by the code in this folder. Nothing is recorded or bought.

| File | What it does |
|---|---|
| `script.js` | The words, line by line |
| `voice.js` | Speaks the words |
| `plan.js` | Works out when everything happens, from the length of each spoken line |
| `pen.js`, `cast.js`, `scenes.js` | The drawing tools, the characters and the ten scenes |
| `mskweb-tile.png`, `mskweb-round.png` | The two MSKWEB logos on the turning coin |
| `sound.js` | The music, the effects and the mix |
| `make.js`, `mp4.js` | Draw every picture and write the files |

## To make it again

1. In an empty folder outside the project, run `npm install --ignore-scripts playwright-core`. You also need Google Chrome.
2. For the voice, put these files in another folder (about 115 MB, needed only if the words change):
   - `kokoro.web.js` from the npm package `kokoro-js` 1.2.1
   - `ort-wasm-simd-threaded.jsep.mjs` and `.wasm` from the npm package `@huggingface/transformers` 3.5.1
   - in a folder called `model`: `config.json`, `tokenizer.json`, `tokenizer_config.json`, `voices/bf_emma.bin` and `onnx/model_quantized.onnx` from [Kokoro-82M-v1.0-ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX)
3. `node tools/film/voice.js <playwright folder> <voice files folder> <voice folder>`
4. `node tools/film/make.js <playwright folder> <voice folder> <output folder>`, then copy `guide.mp4`, `guide.vtt` and `guide.jpg` to `video/`.

To see a few moments without making the whole film, add the seconds at the end, such as `3,12,40`.
