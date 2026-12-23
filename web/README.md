# Morse Code Trainer: web version

The desktop app's exercises in the browser: flashcards, Koch lessons, translation drills, keyer
practice, the timed test, the sandbox, and the daily practice with a progress overview. It is a static site in plain HTML, CSS and JavaScript,
with no dependencies and no build step.

It is published at <https://sandersirge.github.io/MorseCodeTrainer/> from `main`.

## Run it

```bash
python -m http.server 8000 --directory web
```

Then open <http://localhost:8000>. Opening `index.html` directly from disk doesn't work, because
browsers load JavaScript modules only from a web server. Any static host can serve the folder.

Progress is saved in the browser (`localStorage`), separately from the desktop app.

## Where things are

| Path | Contents |
| --- | --- |
| `js/app.js` | Start-up and routing (`#/ope/koch` and so on) |
| `js/screens/` | One file per screen |
| `js/ui.js`, `css/style.css` | Shared page layout, widgets and styling |
| `js/morse.js`, `scoring.js`, `training.js`, `practice.js`, `testSession.js`, `keyer.js` | Exercise logic, no DOM access |
| `js/audio.js` | Morse timing, sound and WAV files |
| `js/progress.js` | Saved progress and audio settings |
| `js/data.js` | **Generated**: UI texts, Morse tables, exercises, words |

## Changing texts or exercises

Edit them in the Python package (`strings.py`, `resources/`), then regenerate:

```bash
python web/tools/export_data.py
```

`pytest` fails if you forget.

## Tests

```bash
cd web
node --test
```

`python-parity.test.js` checks the JavaScript logic against results from the Python code.
`logic.test.js` covers the rest. Node 20 or newer is enough; nothing needs installing.

## Differences from the desktop app

- Progress is separate, and saving audio downloads a file instead of writing to Documents
