# The Christmas film

36 s, 1080x1920. Needs Playwright, ffmpeg, a local three.min.js (r160) and, for the score, fluidsynth with MuseScore General.

1. `THREE=three.min.js node record.js SCENE r/SCENE 3` films one scene of `natal_scenes.js` (picture, see-through HUD, game sound).
2. `python3 ../music/demo.py` writes the score; its bars match the cutting table `CUT` in `lettering.js`.
3. From a folder with `r/`, these files, `bagel.ttf`, `logo.png` and `ribbon.png` (from `a/`), `node comp.js r out 0 1080` draws the frames with transitions and lettering.
4. `python3 mix.py r score_48k.wav mix.wav`, then ffmpeg joins `out/%04d.jpg` at 30 fps and the sound at -14 LUFS.
