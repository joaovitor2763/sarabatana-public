# Drawings and checks

`gen.py` asks an image model for a picture (`IMPOSSIBL_API_KEY` in the environment). `prompts/` holds the prompts as they were run, a record of how the drawings in `tools/refs` came to be. Only the folders were renamed: `/repo` is this repository and `/work` a scratch folder, so change those before running one again. The arms of the first person are `fpv.py`, then `fpv2.py`, then `tools/fp_layers.py`.

`tools/check` drives the real game in a headless Chromium and saves pictures or numbers: `SCEN=tools/check/lake_path.js node shot.js out/name 860x600 t 0 high`. `soak.js` plays twelve waves (`soak 0 low`), `triangles.js` counts what is drawn, `touch.js` plays with two thumbs. They expect Playwright and a copy of `three.min.js` (r160) in `vend/`.
