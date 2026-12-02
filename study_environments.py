"""Commands and terminology for the learner's chosen terminal."""

POSIX_COMMANDS = {
    "python": "python3",
    "venv_python": "./.venv/bin/python",
    "curl": "curl",
    "list_files": "pwd and ls -la",
    "setup_code": 'mkdir -p "$HOME/fde-practice"\ncd "$HOME/fde-practice"\npython3 --version\nnano quote.py',
}

ENVIRONMENTS = {
    "windows": {
        "label": "Windows",
        "shell": "PowerShell",
        "commands": {
            "python": "python",
            "venv_python": r".\.venv\Scripts\python.exe",
            "curl": "curl.exe",
            "list_files": "Get-Location and Get-ChildItem",
            "setup_code": (
                'New-Item -ItemType Directory -Path "$HOME/fde-practice" -Force | Out-Null\n'
                'Set-Location "$HOME/fde-practice"\npython --version\nnotepad quote.py'
            ),
            "setup_note": (
                "Run these lines in PowerShell. Create quote.py when Notepad asks, and save it before running it. "
                "If python isn't available, try py -3 --version and use py -3 for commands that start with python."
            ),
        },
    },
    "macos": {
        "label": "macOS",
        "shell": "Terminal (zsh)",
        "commands": {
            **POSIX_COMMANDS,
            "setup_note": (
                "Open Terminal and run these lines. In Nano, save with Ctrl+O, press Enter, then exit with Ctrl+X. "
                "If you prefer another editor, create and save quote.py in the same practice folder. "
                "If python3 is missing, see the macOS Python setup guide below."
            ),
        },
    },
    "linux": {
        "label": "Linux",
        "shell": "Bash",
        "commands": {
            **POSIX_COMMANDS,
            "setup_note": (
                "Run these lines in a Bash terminal. In Nano, save with Ctrl+O, press Enter, then exit with Ctrl+X. "
                "If Nano isn't installed, use your editor to create quote.py in the same practice folder. "
                "If python3 is missing, install Python 3 through your distribution's package manager."
            ),
        },
    },
}
