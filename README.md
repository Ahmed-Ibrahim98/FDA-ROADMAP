# FDE Quest

FDE Quest is a local training website for transitioning from QA to AI-enabled QA, applied AI and forward deployed engineering. The core program covers 52 weeks and uses 17 study hours per week, with a 1-hour session on each of five working days and a 6-hour session on each of two days off. Sessions follow your progress, so you can pause and resume on your own schedule.

## Open the course

1. Double-click **start.cmd** in this folder. The launcher starts the server and opens your default browser.
2. Use **Start session** to open the worked example and focused reading or video. Continue to **Practice** when ready.
3. Open **Submit evidence**, add your code, results or notes, and tick each criterion once you've verified it yourself. Groq feedback is optional and can help you revise. Completing the session unlocks the next day.

Python 3.10 or later is sufficient for this website. It has no package installation step. The exercises call for additional tools as you advance.

From PowerShell you can also run:

```powershell
Set-Location -LiteralPath 'D:\code projects\fde'
python server.py --open
```

The standard address is `http://127.0.0.1:8765`. Keep the server window open while studying. Use the same address and browser profile for your saved progress. Use **Progress → Export backup** to keep a portable copy of drafts, completed assessments and feedback.

In **Settings → Study environment**, choose Windows (PowerShell), macOS (Terminal/zsh), or Linux (Bash). **Automatic** uses the OS reported by your browser. The preference is saved in your browser and controls the lesson's setup commands, Python CLI examples and OS-specific resources.

## Enable optional Groq feedback

If Windows already has a GROQ_API_KEY environment variable, start the app from a session that can see it. A real key entered in .env takes precedence.

1. Open **.env** in this folder in a text editor. If it is missing, copy **.env.example** to **.env**.
2. Replace `paste_your_key_here` with your Groq API key after `GROQ_API_KEY=`.
3. Reload the page. The header will show **Groq feedback ready** once a key is configured. Submit a review request to confirm the key and model work.

The default model is `openai/gpt-oss-20b`. To change it, use a [Groq model that supports strict structured outputs](https://console.groq.com/docs/structured-outputs#supported-models). The key stays on the local Python server. Only **Get Groq feedback** sends the current answer, assignment and rubric to Groq. Use synthetic examples and keep credentials or private work data out of answers. Reviews can count toward your Groq usage.

Groq feedback estimates how well your submission meets the rubric. You verify actual execution through your own logs, tests and reproduction steps. Completion uses your evidence and self-checked rubric. For independent reviews, do your first attempt without AI, then ask for feedback if useful.

## Course structure

- **Days 1–5 each week** introduce five short, project-connected lessons.
- **Day off 1** integrates the lessons into a working artifact.
- **Day off 2** is a retrieval and transfer assessment on a fresh fixture.
- **Every four weeks** a level checkpoint revisits the prior weeks. Weeks 13, 26, 39 and 52 add a project release or defense.
- The four projects are a local QA assistant, a QA knowledge platform, a human-approved operations workflow and a bounded tutor-workflow capstone.

Use Focus mode to hide the weekly sidebar and progress summaries while working. No account or calendar deadline is required.
