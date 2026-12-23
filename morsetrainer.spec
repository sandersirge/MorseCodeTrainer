# -*- mode: python ; coding: utf-8 -*-
"""PyInstaller spec file for Morse Code Trainer."""
import sys
from pathlib import Path

block_cipher = None

# Paths
PROJECT_ROOT = Path(SPECPATH)
ICONS_PATH = PROJECT_ROOT / 'resources' / 'icons'

sys.path.insert(0, str(PROJECT_ROOT / 'src'))
from morsetrainer import __version__

# Determine icon based on platform
if sys.platform == 'win32':
    icon_file = str(ICONS_PATH / 'morsetrainer.ico')
elif sys.platform == 'darwin':
    icon_file = str(ICONS_PATH / 'morsetrainer.icns')
else:
    icon_file = None

# Audio is synthesized at runtime, so the only data files are the window icons
# (loaded by views/window.py from <bundle>/resources/icons).
datas = [
    (str(ICONS_PATH / _name), 'resources/icons')
    for _name in ('morsetrainer.ico', 'morsetrainer-256.png')
    if (ICONS_PATH / _name).is_file()
]

a = Analysis(
    ['run.py'],
    pathex=[str(PROJECT_ROOT / 'src')],
    binaries=[],
    datas=datas,
    hiddenimports=[
        'customtkinter',
        'pygame',
    ],
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    win_no_prefer_redirects=False,
    win_private_assemblies=False,
    cipher=block_cipher,
    noarchive=False,
)

pyz = PYZ(a.pure, a.zipped_data, cipher=block_cipher)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name='MorseCodeTrainer',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    console=False,  # GUI app, no console window
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
    icon=icon_file,
)

coll = COLLECT(
    exe,
    a.binaries,
    a.zipfiles,
    a.datas,
    strip=False,
    upx=True,
    upx_exclude=[],
    name='MorseCodeTrainer',
)

# macOS app bundle
if sys.platform == 'darwin':
    app = BUNDLE(
        coll,
        name='Morse Code Trainer.app',
        icon=icon_file,
        bundle_identifier='com.sandersirge.morsetrainer',
        info_plist={
            'CFBundleName': 'Morse Code Trainer',
            'CFBundleDisplayName': 'Morse Code Trainer',
            'CFBundleVersion': __version__,
            'CFBundleShortVersionString': __version__,
            'NSHighResolutionCapable': True,
        },
    )
