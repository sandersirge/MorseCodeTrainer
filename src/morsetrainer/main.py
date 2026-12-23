"""Entry point of the installed ``morse-trainer`` command."""

from __future__ import annotations

from .application import launch


def main() -> None:
	"""Start the app with its loading screen."""
	launch()
