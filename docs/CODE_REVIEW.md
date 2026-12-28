# Code review, 2026-12-23

Reviewed at commit `3f3a664` (`main`). All of `src/` was read, along with the build, CI and
documentation files. The tests were run and partly read. At this commit 847 tests pass, and
`ruff check` and `ruff format --check` are clean.

**Update, same day:** the bugs in section 1 are fixed, each with a test. The unused code is removed,
the comments in section 3 are corrected, and so are the version and README points in section 4. Everything else below is still open.

**Update, 2026-12-29:** also fixed: hidden errors in keyboard-pressed buttons and theme callbacks
(2.7), saving on every slider step, the repeated `tee`, and the outdated DEVPLAN.

## Overall state

The layering is sound: views → presenters → models and services, with all UI text in one catalog and
exercise Morse generated from text. The problems are a handful of behaviour bugs in the newer
training features, leftovers from earlier refactors, and documentation that has drifted.

## 1. Bugs (fixed)

Each of these was reproduced by running the code, except 1.6, which was found by reading.

| # | Bug | Where | Effect | Fix |
| --- | --- | --- | --- | --- |
| 1.1 | A word containing **õ** can never be keyed correctly | `controllers/keyer_controller.py`, `check` | `õ` is sent as `---.`, which decodes to `Ö`. Perfect keying of SÕNA gives SÖNA and is marked wrong. 7 of the 125 keyer words are affected. | Treat Õ and Ö as equal when comparing |
| 1.2 | The same õ/ö mismatch in Morse → text drills and in the statistics | `controllers/translation_controller.py`, `model/training.py` `score_copy` | Decoding `---.` as `ö` is marked wrong and counts against Õ. Weak characters are drilled more, so õ words then come up more often. | Same comparison helper, used in `score_copy` too |
| 1.3 | Pressing **Kontrolli** or Enter again on a passed Koch exercise unlocks another level each time | `controllers/koch_controller.py`, `check` | Three checks of one exercise went from level 2 to level 5. The statistics are counted again too. | Accept one check per exercise |
| 1.4 | Going back to a test question overwrites the time already spent on it | `model/test_session.py`, `record_response` | 20 s on a question and then a 1 s revisit is stored as 1 s, so the reported speed is too high | Add to the earlier time |
| 1.5 | A damaged but valid JSON progress file stops the app from starting | `services/progress_store.py`, `_load` | `[]`, `{"koch_level": null}` or `{"characters": {"A": 3}}` raises, because only the JSON parsing is inside the `try` | Validate each field and fall back to defaults |
| 1.6 | `except RuntimeError` can never match | `views/test_runner_screen.py`, `begin` | The presenter raises `SessionNotInitializedError`, which is not a `RuntimeError`. Hidden today because the menu checks for an empty test first. | Catch `MorseTrainerError` |

One smaller bug, also reproduced: in the fixed-sentence drills, the "already scored" set is shared by
both directions (`_scored` holds only the index). If you answer item 1 in one direction, return to
the menu and start the other direction, item 1 is not counted. Key it by `(mode, index)`.

## 2. Code smells and refactoring

### Worth doing

1. **`views/widgets.py` does too much (750 lines).** It holds button styles, keyboard helpers, fonts,
   Morse formatting, hover animation, page layout and the progress bar. Split it into `buttons.py`,
   `fonts.py`, `layout.py` and `progress_bar.py`, and move `pretty_morse` to
   `utils/morse_translator.py`, since it isn't a widget.
2. **The progress bar is a closure with methods attached to it** (`make_progress_bar`, 83 lines, three
   `type: ignore`). Make it a `CTkProgressBar` subclass, and use `motion.animate` instead of its own
   timer loop.
3. **Repeated view code.** "Destroy all children" is written out in eight views, and the "message
   with an OK button" page and the peak-progress logic are each written more than once. A small
   `BaseView` with `clear()`, `show_message()` and `update_progress()` would remove it.
4. **`Application` lists every screen many times.** Adding one means editing `__init__`,
   `attach_views`, `AppDependencies`, `Navigator`, `SCREEN_DEPTHS` and `_build_views`. A dictionary of
   screens (name, depth, view) would cut this to one place, along with the `| None` attributes and the
   `getattr(view, method)` lookup.
5. **Modes are bare strings** (`"text_to_morse"`, `"fixed"`, `"tähed"`). An `Enum` or `Literal` would
   catch typos. The flashcard keys are Estonian words used as identifiers.
6. **Two Morse checks that disagree.** `is_morse` (`model/test_session.py`) accepts any whitespace,
   `is_morse_text` (`views/widgets.py`) does not accept tabs. Keep one, in the translator.
7. **Broad `except Exception: pass`** in `widgets.py` and `theme.py`. `_invoke_button` is the one that
   matters: an error in any button command started from the keyboard disappears without a trace. Log it.
8. **The session raises `StopIteration`** from `next_question` and `previous_question`. That exception
   belongs to iterators and is easily swallowed by one. Use `SessionInvalidStateError`.
9. **`_reset_runtime_fields` in the test runner** checks nine widgets for being alive, right before the
   screen is cleared. Setting them all to `None` does the same.

### Unused code (removed)

Nothing in `src/` called these (some were only kept alive by their own tests):

- `views/test_shared.py` and `views/translation_sandbox_sections.py` (whole files)
- `widgets.py`: `bind_escape_to_back`, `unbind_escape`, `font_subtitle`, `font_button`, `font_timer`,
  `DEFAULT_FONT_FAMILY` (already marked deprecated)
- `theme.py`: `toggle_appearance_mode`
- `audio_section.py`: `_handle_home`, and with it the `on_home` argument
- `data_provider.py`: `load_letter_cards`, `load_number_cards`, `load_symbol_cards`
- `ErrorMessage` in `exceptions/base.py`
- `FlashcardSession.add_cards`, `TestSummary.answered_non_empty`, `MainWindow.ui_scale`

### Efficiency

There is no performance problem to solve. Rendering the longest exercise sentence took about 14 ms and
saving progress under 1 ms on this machine. Two small things:

- The keyer view reconfigures all its labels every 40 ms even when nothing changed. Render only when
  the state differs from the previous one (`KeyerState` is a frozen dataclass, so `==` works).
- Dragging a sandbox slider re-renders both panels and writes the progress file on every step. Save
  when the slider is released, or after a short delay.

## 3. Comments and docstrings

Generally good: they explain *why* (Farnsworth timing, the X11 key-repeat workaround, CustomTkinter
scaling order), which is the hard part. What to fix:

- **Missing module docstrings** (fixed) in `application.py`, `main.py`, and most controllers and views. The
  controllers matter most, as they hold the rules.
- **Out of date** (fixed, except `strings.py`)**:**
  - `theme.py`, module docstring: mentions module-level colour constants, which were removed.
  - `theme.py`, `set_appearance_mode`: mentions `_apply_colors()`, which doesn't exist.
  - `SandboxState`: described as "Mutable … exported as an immutable snapshot"; it is just immutable.
  - `ProgressStore.weakness`: "recent beginners count as 0.5" should say that characters not
    practised yet count as 0.5.
  - `strings.py`: says `set_language` must run before imports. That is a design limit (labels are read
    at import time in `base.py` and two controllers), so fix the lookup rather than the comment.
- **One UI text outside the catalog:** `exceptions/translation.py` hardcodes `Morsekood '…' pole tuntud.`
- **String keys** are shortened Estonian sentences (`error.seanss_pole_kaivitatud_palun`), so they are
  long and go stale when the wording changes. DEVPLAN already plans to rename them.

## 4. Documentation, packaging and data

- **Version numbers disagree** (fixed)**:** the latest tag is `v1.1.1`, but `pyproject.toml` and
  `morsetrainer.spec` (the macOS bundle) say `1.0.0`. Keep it in one place.
- **README claims that aren't true** (fixed)**:** the timed test has no *pause/resume*; there is no `audio_data`
  module; models are not all frozen dataclasses (the sessions are mutable, and need to be).
- **README's fixed test count** (fixed; 847, twice) has to be edited on every change. Drop it, or generate it.
- **DEVPLAN.md** is mostly finished items, with old paths (`src/main/python`) and an old count
  (337 tests). Move the finished parts to a changelog and keep only what is planned.
- **`word_list.py`** contains `tee` three times (noun and verb), so it is picked more often.
- **Koch lessons leave out 13 symbols** that have flashcards, such as `!`, `-`, `:` and `@`. Fine if
  intended; worth a comment on `KOCH_ORDER`.

## 5. Test gaps (closed with the fixes)

The bugs in section 1 got through because the tests use friendly data: the keyer is only tested with
"sos", Koch is checked once per exercise, and the corrupt-file test only covers invalid JSON.

## Suggested order

1. ~~Bugs 1.1–1.6, with a test for each~~ (done)
2. ~~Version numbers and README corrections~~ (done)
3. ~~Delete the unused code~~ (done)
4. `BaseView` and the `widgets.py` split
5. Screen registry in `Application`, then enums for modes
