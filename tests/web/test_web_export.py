"""The web version's generated files must match the Python data they come from."""

import importlib.util
from pathlib import Path

import pytest

_SCRIPT = Path(__file__).resolve().parents[2] / "web" / "tools" / "export_data.py"


@pytest.fixture(scope="module")
def export_data():
	spec = importlib.util.spec_from_file_location("export_data", _SCRIPT)
	module = importlib.util.module_from_spec(spec)
	spec.loader.exec_module(module)
	return module


def test_site_data_is_up_to_date(export_data):
	message = "Run: python web/tools/export_data.py"
	assert export_data.DATA_FILE.read_text(encoding="utf-8") == export_data.render_data(), message


def test_fixtures_are_up_to_date(export_data):
	message = "Run: python web/tools/export_data.py"
	assert export_data.FIXTURES_FILE.read_text(encoding="utf-8") == export_data.render_fixtures(), (
		message
	)
