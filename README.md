# On Our Way Home

**[Play the game](https://on-our-way-home-v9.valiyw207.chatgpt.site/)** · [Download the complete source ZIP](https://github.com/vw2335/on-our-way-home/releases/download/v9.0.0/On-Our-Way-Home-v9-source.zip) · [Read the project notes](https://on-our-way-home-notes.valiyw207.chatgpt.site/)

Walk home with an autistic boy and his mom. When he pauses, is he waiting for a sound to fade or hoping to hear it again?

[![In the washing machine, a yellow sock becomes a fish and a blue shirt turns into a whale.](project-notes/wash.png)](https://on-our-way-home-v9.valiyw207.chatgpt.site/)

## The walk

- **Sunday Wash** — Follow the clothes with your mouse, finger or an optional hand gesture. Your movements make a tune. Mom listens and plays it back a little more slowly.
- **The crossing** — Traffic interrupts Mom’s voice. Cover an ear, turn toward her and listen again. You can let a green light pass.
- **Field Market** — Look at one box at a time through the glare. Ask for help, turn down a hint or take a break by the door.

The ending remembers choices from the walk. This is one fictional child’s story. We made it for exhibition visitors and teachers in training to explore how an adult can respond when a child pauses.

## How to play

Choose **Start walking**. Use **← / →** or **A / D** to walk, **Space** to jump or interact, and **Esc** to pause. Touch controls are available on screen.

At the crossing, hold **Space** to cover an ear and **→** to listen. When traffic interrupts, tap **Space** again and keep listening. Hold **↑** to check the signal. At the market door, release the walk key and press it again to leave.

The game includes traffic noise and brief, sharp sounds. Choose **Soft sounds** on the title screen or use the pause menu for captions, reduced motion, clearer labels and volume controls. You can play with sound off and without a camera. Hand tracking runs on your device when you opt in. Saved walks stay in browser storage.

## Run a local copy

**To play offline**, [download the single HTML file](https://github.com/vw2335/on-our-way-home/releases/download/v9.0.0/On-Our-Way-Home-v9.html) and open it in a browser. It contains the game, sounds and hand-tracking files.

**To work with the source**, unzip the [V9 source package](https://github.com/vw2335/on-our-way-home/releases/download/v9.0.0/On-Our-Way-Home-v9-source.zip) and run this command from the folder containing this README. You need Python 3, with no package installation or build step.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the game](http://127.0.0.1:8000/dist/) or [the English project page](http://127.0.0.1:8000/project-notes/). Use localhost or HTTPS for camera access. Press **Ctrl+C** in the terminal to stop the server.

## Inside the repository

| Path | Contents |
| --- | --- |
| [dist/](dist/) | Editable HTML, CSS and JavaScript for the V9 game. This folder can be served as a static site. |
| [dist/voices/](dist/voices/), [dist/mesmerize.mp3](dist/mesmerize.mp3) | Scene audio and the original score recording. |
| [dist/vendor/mediapipe/](dist/vendor/mediapipe/) | Bundled hand model, browser runtimes, license and notices. |
| [project-notes/](project-notes/) | Standalone English project page, illustrations and [project brief](project-notes/project-brief.txt). |
| [tests/](tests/) | Scene, audio and simulated camera checks using Node.js built-ins. |
| [build-offline.py](build-offline.py) | Builds a self-contained copy of the game with Python 3. |

To rebuild the offline file, run `python3 build-offline.py On-Our-Way-Home-v9.html`.

To run the automated checks, use Node.js 22 or later.

```sh
node tests/check.mjs
node tests/audio.mjs
node tests/hands.mjs
```

The camera checks simulate permission and tracking events. For a device test, open Sunday Wash in a browser, choose **Use camera**, and move an open hand within view.

## Credits

- [Mesmerize](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1500005) by Kevin MacLeod, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The game loops the music, adjusts levels and adds reverb at home.
- Synthesized voices use [Piper](https://huggingface.co/rhasspy/piper-voices/tree/main/en/en_US/libritts_r/medium) and [LibriTTS-R](https://www.openslr.org/141/). See the in-game credits for attribution.
- MediaPipe Tasks Vision 0.10.21 by Google LLC. See the [license](dist/vendor/mediapipe/LICENSE) and [asset notice](dist/vendor/mediapipe/NOTICE.txt).
