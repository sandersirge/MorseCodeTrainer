# Changelog

## Unreleased (planned as 1.2.0)

### Added

- Web version in `web/`, published with GitHub Pages
- Koch listening lessons, keyer practice with the space bar, and drills with random words
- Daily practice, a progress overview and saved progress, which can also be deleted
- Interactive introduction
- Speed (WPM and Farnsworth), pitch and volume settings shared by the whole app
- Loading screen, screen transitions and hover effects
- Log file `app.log` next to the saved progress, so errors in the packaged app leave a trace

### Changed

- Sound is made in memory; the bundled `.wav` files are gone
- The window fits the screen and follows the system's light or dark mode
- Clearer Estonian texts and one button size
- Package moved to `src/morsetrainer`, with fewer dependencies

### Fixed

- Words with õ are accepted in keyer practice and in translation drills
- A Koch exercise unlocks at most one level
- The timed test adds up the time when you return to a question
- A damaged progress file no longer stops the app from starting
- Errors in buttons pressed from the keyboard are no longer hidden, and disabled buttons ignore the
  keyboard
- Dragging a sound slider saves the settings once instead of on every step
- "tee" was in the word list three times

## 1.1.1 (2026-02-28)

- Removed the macOS x64 build, because GitHub retired its build machine

## 1.1.0 (2026-02-28)

- Builds for more systems: Windows x86, Linux arm64 and macOS arm64

## 1.0.0 (2026-02-28)

- First release: flashcards, translation exercises, timed test and sandbox
