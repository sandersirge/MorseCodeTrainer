# Morse Code Trainer

[![Python 3.10+](https://img.shields.io/badge/python-3.10%2B-blue.svg)](https://www.python.org/downloads/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE.md)
[![CI](https://github.com/sandersirge/MorseCodeTrainer/actions/workflows/ci.yml/badge.svg)](https://github.com/sandersirge/MorseCodeTrainer/actions/workflows/ci.yml)
[![Coverage](https://img.shields.io/endpoint?url=https://sandersirge.github.io/MorseCodeTrainer/coverage.json)](https://sandersirge.github.io/MorseCodeTrainer/coverage/)
[![Web version](https://img.shields.io/badge/web-open-2563eb.svg)](https://sandersirge.github.io/MorseCodeTrainer/)

An interactive Morse code learning application built with Python and CustomTkinter. Learn Morse code with flashcards, Koch-method listening lessons, translation drills, a straight-key practice mode, free-form translation and timed tests. The UI is in Estonian.

![Python](https://img.shields.io/badge/Python-3776AB?style=flat&logo=python&logoColor=white)
![CustomTkinter](https://img.shields.io/badge/CustomTkinter-UI-blue)
![Pygame](https://img.shields.io/badge/Pygame-Audio-green)

## ✨ Features

### 📅 Daily Practice and Progress

Five minutes of short questions about your weakest characters: read them, hear them or write them in
Morse. Finishing a session every day builds a streak. The progress page shows how well you know every
character.

### 🔤 Translation Training

Translate in both directions with hints, audio and immediate feedback. Choose the built-in sentences or
a fresh random word drill every run.

### 🃏 Flashcard Drills

Category-based flashcard decks covering letters, numbers, and symbols, with audio. After flipping a card,
mark whether you knew it; characters you miss come up earlier and more often in later runs.

### 👂 Koch Listening Lessons

The Koch method: hear random 5-character groups made from the characters unlocked so far and type what
you heard. Start with two characters (K, M); scoring 90 % or more unlocks the next one. The newest
character is played more often. Levels can also be changed by hand.

### 🔑 Keyer Practice

Send Morse by holding the space bar (or the on-screen pad) like a straight key, with a side tone.
The app decodes your timing live, shows your estimated speed and checks it against a target word.

### 📈 Saved Progress

Per-character results (from flashcards, Koch lessons, translation drills and keying), the Koch level and
the audio settings are saved in the user data folder (`%APPDATA%`, `~/Library/Application Support` or
`~/.local/share`, under `MorseCodeTrainer/progress.json`). Random translation drills pick words that
contain your weakest characters.

### 🎮 Sandbox Mode (Katsetamine)

Free-form translator for experimenting with Morse code. Features adjustable audio settings:

- Volume control
- Character speed and overall speed in WPM (Farnsworth timing)
- Pitch customization
- Save as WAV (default folder: `Documents/MorseCodeTrainer`)

Morse input accepts three spaces, `/` or a new line as a word break. Decoded text is
shown in uppercase, since Morse has no letter case.

### ⏱️ Timed Tests

Challenge yourself with randomized prompts, accuracy scoring, and detailed timing metrics. Supports:

- Words and sentences
- Backward navigation and answer persistence
- A review of every answer afterwards

### 🔊 Audio Engine

Morse audio is synthesized in memory and played with pygame-ce; no audio files are shipped
or written to the temp folder.

- **One set of settings everywhere**: the speed, pitch and volume chosen in the sandbox apply to
  flashcards and translation exercises too
- **Standard timing**: one dot = 1200 ms / WPM; when the overall speed is lower than the
  character speed, letters stay fast and only the gaps grow (ARRL Farnsworth timing)
- **Click-free tones**: each tone fades in and out over 5 ms
- **No sound device?** The app still starts; play buttons are disabled and saving still works

### 🎨 Interface

- **Two-level menu**: Tutvustus, Õpe (Õppekaardid, Kuulamine), Harjutused (Tõlkimine,
  Saatmine), Test, Katsetamine
- **Motion**: loading screen with progress, screens slide in (deeper from the right, back from the
  left), cards settle into place, buttons fade on hover and darken when pressed, results fade in.
  Set `MORSETRAINER_NO_ANIMATIONS=1` to turn animations off
- **Clear button roles**: one filled main action per screen, outline buttons for other actions, red
  outline for cancel/stop, and a "← back" link in the top-left corner
- **Full-height layouts** on a faint Morse-pattern background; light and dark themes

## 🚀 Getting Started

### Prerequisites

- **Python 3.10+** (tested up to 3.14)
- **pip** package manager
- **Windows/macOS/Linux** (GUI requires display)

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/sandersirge/MorseCodeTrainer.git
   cd MorseCodeTrainer
   ```

2. **Create and activate virtual environment**

   **Windows (PowerShell):**

   ```powershell
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   ```

   **macOS/Linux:**

   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   ```

3. **Install dependencies**

   ```bash
   pip install -r requirements/requirements.txt
   ```

   For development (includes pytest):

   ```bash
   pip install -r requirements/requirements-dev.txt
   ```

### Running the Application

```bash
python run.py
```

Or install it as a package and use the `morse-trainer` command (or `python -m morsetrainer`):

```bash
pip install -e .
morse-trainer
```

### Web Version

The same exercises run in the browser at <https://sandersirge.github.io/MorseCodeTrainer/>. Every push to `main`
publishes the site with `.github/workflows/pages.yml`. To run it from [`web/`](web/README.md) locally:

```bash
python -m http.server 8000 --directory web
```

## 🧪 Testing

The tests cover models, controllers, services, utilities, resources, exceptions and the UI text catalog. Run them from the repository root.

### Run Tests

```bash
pytest
```

### Run Only Smoke Tests (fast, < 1 s)

```bash
pytest -m smoke -q
```

### Run with Coverage Report

```bash
pytest --cov --cov-report=html
```

The badge at the top and the [published report](https://sandersirge.github.io/MorseCodeTrainer/coverage/) are updated on every push
to `main`. They cover the Python code; the JavaScript code has its own tests in `web/tests/`.

### HTML Test Report

After running tests, an HTML report is generated at `reports/report.html`.

### Test Categories

| Category                | Description                                         |
| ----------------------- | --------------------------------------------------- |
| `tests/model/`          | Domain entities and session state                   |
| `tests/controllers/`    | Presenter logic and UI coordination                 |
| `tests/services/`       | Audio cache, data providers, settings               |
| `tests/utils/`          | Morse translator — unit, parametrized, and property |
| `tests/resources/`      | Asset loading and constants                         |
| `tests/exceptions/`     | Exception hierarchy, error codes, user messages     |
| `tests/application/`    | DI wiring and bootstrap integration                 |
| `tests/views/`          | Theme, widgets, and a walk through every screen     |
| `tests/test_smoke.py`   | Fast bootstrap sanity checks (`pytest -m smoke`)    |

## 📁 Project Structure

```text
MorseCodeTrainer/
├── run.py                    # Start from a source checkout (also used by PyInstaller)
├── morsetrainer.spec         # PyInstaller build spec
├── pyproject.toml            # Package metadata, ruff and pytest config
├── DEVPLAN.md                # Development roadmap
├── docker/                   # Dockerfile and docker-compose.yml
├── requirements/             # runtime, build (PyInstaller), lint (ruff) and dev (all + tests)
├── resources/icons/          # Application icons (ICO, ICNS, PNG)
├── reports/                  # HTML test report (generated)
├── src/
│   └── morsetrainer/         # The application package
│       ├── application.py    # App wiring & dependency setup
│       ├── main.py           # Entry point (morse-trainer / python -m morsetrainer)
│       ├── strings.py        # All UI text (Estonian), looked up with t("key")
│       ├── navigator.py      # Routing callbacks
│       ├── view_stack.py     # Frame-swap navigation
│       ├── controllers/      # Presenters: flashcards, translation, test, sandbox, Koch, keyer, daily practice
│       ├── exceptions/       # Typed exceptions with user messages
│       ├── model/            # Sessions, scoring, Koch/word-drill logic, keyer decoder
│       ├── resources/        # Morse tables, exercise texts, word list
│       ├── services/         # Audio synthesis/playback, settings, saved progress, data
│       ├── utils/            # Morse translator
│       └── views/            # CustomTkinter screens, theme, window scaling
├── web/                      # Browser version (static site, see web/README.md)
└── tests/                    # pytest suite (mirrors the package layout)
```

## 🏗️ Architecture

The application follows an **MVC-style architecture**:

- **Controllers** — Hold all domain logic, coordinate between models and views
- **Models** — Exercise sessions, scoring and decoding, without any UI code
- **Views** — Presentation-only CustomTkinter components
- **Services** — Audio synthesis and caching, data providers, settings management

### Key Design Decisions

- **Navigator Pattern**: A frozen `Navigator` dataclass provides named `Callable` fields for all routes. Views depend on `Navigator` instead of individual callbacks — adding a screen doesn't change the existing views
- **ViewStack Frame-Swap**: `ViewStack` registers a persistent `CTkFrame` per view. Navigation uses `pack_forget()`/`pack()` to swap visible frames — no widgets are destroyed on screen transitions
- **Protocol-Based Decoupling**: Views annotate presenter parameters with `Protocol` types from `controllers/protocols.py`. Concrete presenters satisfy protocols implicitly — no inheritance required
- **Dynamic Audio**: presenters expose the Morse to play; `AudioPlayer` renders it in memory with the shared `AudioSettings` and caches the sounds
- **Generated exercise data**: exercises are stored as text only; their Morse is produced by the translator, so prompts and answers can't disagree
- **Cross-platform window**: `views/window.py` opens the window at a size that fits the screen and scales every widget and font to it (rescaling on resize). It also handles HiDPI on Linux, sets the icon per OS (`.ico` on Windows, PNG elsewhere), and starts in the OS light/dark mode
- **One place for UI text**: every user-facing string lives in `strings.py` and is looked up with `t("key")` (or `t("key", value=...)` for messages with values). A test checks that every key used in the code exists and gets the right values. To add a language, add a catalog with the same keys and call `set_language()` at startup
- **Immutable State**: Presenters hand views frozen dataclass snapshots, so a view can't change a session by accident
- **Decoupled Audio**: pygame-ce integration is mocked in tests for CI stability
- **Theme Tokens**: Centralized font/color constants in `views/theme.py`; all views call `get_colors()` at render time for correct light/dark theming
- **Typed Exceptions**: `exceptions/` package provides an `ErrorCode` enum, Estonian user-facing messages, and a `get_user_message()` helper — no raw strings in error paths
- **Separated Resource Concerns**: `resources/` split into `morse_data`, `exercise_data` and `word_list` modules

## 🛠️ Development

### Code Style

- Python type hints throughout
- Frozen dataclasses for state
- No direct UI manipulation in controllers

### Adding Tests

Tests use pytest with fixtures defined in `tests/conftest.py`. Audio playback is automatically mocked.

```python
# Example test
def test_translation_session_advances(sample_translation_items):
	session = TranslationSession.create(sample_translation_items)
	assert session.current_index == 0
```

### Theme Customization

Edit `src/morsetrainer/views/theme.py` to modify:

- Font families and sizes
- Color palette
- Widget presets

## 🐳 Docker

### Run Tests in Docker

```bash
# Build and run tests
docker build -t morse-trainer -f docker/Dockerfile .
docker run --rm morse-trainer

# Or using docker compose
docker compose -f docker/docker-compose.yml run --rm test
```

### Development Shell

```bash
docker compose -f docker/docker-compose.yml run --rm dev
```

### Run Application (Linux with X11)

```bash
xhost +local:docker
docker compose -f docker/docker-compose.yml run --rm app
```

> **Note**: GUI applications in Docker require X11 forwarding. On Windows, use WSLg or VcXsrv.

## 📦 Packaging & Releases

The application uses [PyInstaller](https://pyinstaller.org/) to create standalone executables for all platforms.

### Build Locally

```bash
# Install PyInstaller
pip install pyinstaller

# Build for your platform
pyinstaller morsetrainer.spec

# The built application will be in dist/MorseCodeTrainer/
```

### Platform-Specific Outputs

| Platform | Architecture | Artifact |
| -------- | ------------ | -------- |
| Windows | x64 | `MorseCodeTrainer-windows-x64.zip` |
| Windows | x86 | `MorseCodeTrainer-windows-x86.zip` |
| macOS | arm64 (Apple Silicon) | `MorseCodeTrainer-macos-arm64.dmg` |
| Linux | x64 | `MorseCodeTrainer-linux-x64.tar.gz` |
| Linux | arm64 | `MorseCodeTrainer-linux-arm64.tar.gz` |

### Automated Releases

Set the new version in `src/morsetrainer/__init__.py` (packaging reads it from there), commit it, then
push a matching tag to trigger automatic builds:

```bash
git tag v1.2.0
git push origin v1.2.0
```

GitHub Actions will build executables for all 5 platform/architecture combinations and create a release with:

- **Windows**: `.zip` archives (x64, x86)
- **macOS**: `.dmg` disk image (Apple Silicon)
- **Linux**: `.tar.gz` archives (x64, arm64)
- **checksums.txt**: SHA256 hashes for all assets

### Adding Application Icons

Place your icons in `resources/icons/` (see [resources/icons/README.md](resources/icons/README.md) for required formats).

## 📋 Roadmap

See [DEVPLAN.md](DEVPLAN.md) for detailed development plans.

- [x] CI/CD pipeline with GitHub Actions
- [x] Docker containerization
- [x] PyInstaller packaging and release automation
- [x] Multi-platform builds (Windows x64/x86, macOS arm64, Linux x64/arm64)
- [x] Application icons
- [x] Accessibility improvements (keyboard navigation, light/dark mode)
- [x] Typed exception hierarchy with Estonian user messages
- [x] Property-based tests with Hypothesis
- [x] Smoke test suite (`pytest -m smoke`)
- [x] Navigator routing & ViewStack frame-swap architecture
- [x] Protocol-based presenter decoupling
- [x] In-memory audio synthesis with shared WPM/Farnsworth settings
- [ ] Custom deck import/export
- [ ] Analytics exports (CSV summaries)

## 🤝 Contributing

1. Clone the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

Please ensure all tests pass before submitting.

## 📄 License

This project is licensed under the MIT License - see [LICENSE.md](LICENSE.md) for details.

## 🙏 Acknowledgments

- [CustomTkinter](https://github.com/TomSchimansky/CustomTkinter) for modern UI components
- [pygame-ce](https://github.com/pygame-community/pygame-ce) for audio playback
- The Morse code learning community
