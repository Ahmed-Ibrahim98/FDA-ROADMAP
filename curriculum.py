"""Load the authored curriculum and assemble its labs and assessments."""

from pathlib import Path

from intro_lessons import FIRST_WEEK
from study_environments import ENVIRONMENTS

ROOT = Path(__file__).resolve().parent
LEVELS = [
    ("Engineering foundations", "Write, test and serve your first booking tool."),
    ("AI-powered QA", "Generate and evaluate structured test cases."),
    ("QA assistant delivery", "Store results and ship a reproducible assistant."),
    ("Knowledge foundations", "Version requirements and retrieve their sources."),
    ("Grounded integrations", "Connect tools and preserve traceability."),
    ("Reliable QA automation", "Add jobs, contract tests and staging."),
    ("Production workflows", "Operate a QA platform and start an approvals workflow."),
    ("Tools and state", "Build bounded integrations and recoverable workflows."),
    ("Production reliability", "Evaluate, monitor and isolate production behaviors."),
    ("Customer delivery", "Deliver an operations service and begin discovery."),
    ("Capstone implementation", "Ship a working tutor workflow and protect its data."),
    ("Capstone pilot", "Recover from failures and measure outcomes with a pilot."),
    ("FDE readiness", "Defend the capstone and demonstrate independent engineering."),
]
SEMESTERS = [
    ("Foundations", "AI-powered QA assistant", "AI-enabled QA"),
    ("Applied engineering", "QA knowledge platform", "SDET foundations"),
    ("Production AI", "Operations approval system", "Applied AI integration"),
    ("Forward deployed engineering", "Tutor workflow pilot", "FDE readiness"),
]
TRACKS = [
    "Software engineering",
    "Applied AI & solution design",
    "Quality & evaluation",
    "Systems & integration",
    "Delivery & operations",
]
WEEK_LABELS = ["Workday 1", "Workday 2", "Workday 3", "Workday 4", "Workday 5", "Day off 1", "Day off 2"]
MILESTONES = {
    13: ("QA assistant release", "Show a fresh setup, story-to-case generation and an independent defect diagnosis."),
    26: ("QA platform release", "Demonstrate ingestion, traceable retrieval, project isolation and recovery."),
    39: ("Operations system release", "Demonstrate bounded tools, approval, recovery and per-case evaluation."),
    52: ("Capstone defense", "Demonstrate a complete customer workflow, pilot outcomes and independent problem solving."),
}


def load_curriculum():
    resources = {}
    for line in ROOT.joinpath("resources.txt").read_text(encoding="utf-8").splitlines():
        key, label, url = line.split("|")
        resources[key] = [{"label": label, "url": url, "kind": "Reference"}]
    study_links = {}
    for line in ROOT.joinpath("study-links.txt").read_text(encoding="utf-8").splitlines():
        key, kind, label, url, direction = line.split("|")
        link = {"label": label, "url": url, "kind": kind, "direction": direction}
        if key in ENVIRONMENTS:
            link["platform"] = key
        study_links.setdefault(key, []).append(link)
    if not (resources.keys() | ENVIRONMENTS.keys()) <= study_links.keys():
        raise ValueError("Each resource topic requires curated study directions.")
    blocks = []
    for file_name in ("weeks-a.txt", "weeks-b.txt"):
        blocks.extend(ROOT.joinpath(file_name).read_text(encoding="utf-8").strip().split("\n\n"))
    if len(blocks) != 52:
        raise ValueError("The course requires exactly 52 weeks.")

    guides = []
    for file_name in ("guides-a.txt", "guides-b.txt"):
        guides.extend(ROOT.joinpath(file_name).read_text(encoding="utf-8").strip().split("\n\n"))
    if len(guides) != len(blocks) or any(len(week.splitlines()) != 5 for week in guides):
        raise ValueError("Each workday requires a lesson explanation and example.")

    encouragements = []
    for file_name in ("encouragement-a.txt", "encouragement-b.txt"):
        lines = ROOT.joinpath(file_name).read_text(encoding="utf-8").strip().splitlines()
        encouragements.extend(line.split("|") for line in lines)
    messages = [message for week in encouragements for message in week]
    if (len(encouragements) != len(blocks) or any(len(week) != 7 for week in encouragements)
            or not all(messages) or len(set(messages)) != len(messages)):
        raise ValueError("Every study day requires a distinct encouragement message.")

    days = []
    weeks = []
    for number, block in enumerate(blocks, 1):
        header, *entries = block.splitlines()
        title, brief, target = header.split("|")
        if len(entries) != 5:
            raise ValueError(f"Week {number} requires five short sessions.")
        level = (number - 1) // 4 + 1
        semester = (number - 1) // 13 + 1
        weeks.append({"number": number, "title": title, "level": level, "semester": semester})
        week_days = []
        for position, entry in enumerate(entries):
            topic, key, task, evidence = entry.split(";")
            concept, example = guides[number - 1].splitlines()[position].split("|")
            guide = {"concept": concept, "example": example}
            if key == "http":
                guide["terminalCode"] = "{{curl}} -i http://127.0.0.1:8000/"
            if key == "venv":
                guide["terminalCode"] = (
                    "{{python}} -m venv .venv\n{{venv_python}} -m pip install -r requirements.txt\n"
                    "{{venv_python}} -m pytest -q"
                )
            week_days.append({
                "kind": "lesson", "track": TRACKS[position], "title": topic, "goal": task,
                "resources": study_links[key],
                "guide": guide,
                "steps": [
                    ["Learn", "Work through the concept and example. Use one focused resource to fill in any gaps.", 15],
                    ["Practice", task, 30],
                    ["Prove", evidence, 15],
                ],
                "criteria": [evidence, "Explain why your result meets the task and name one assumption or edge case."],
                "answerHint": "Paste the smallest useful code or example, observed output, and your explanation.",
            })
        if number == 1:
            first = week_days[0]
            first["resources"] = [*study_links["python"], *(link for key in ENVIRONMENTS for link in study_links[key])]
            first["steps"] = [
                ["Set up", "Open {{shell}} and run {{python}} --version. Make a practice folder separate from this website.", 10],
                ["Learn", "Read the numbers and text sections of the Python tutorial. Try assigning a number and a string to variables.", 15],
                ["Practice", "Write quote.py. Use a 60-minute booking and an hourly rate of 200 cents. Run {{python}} quote.py from your practice folder.", 20],
                ["Prove", "Capture the 200-cent result, change the duration to 90 minutes, predict the new result, then run it again.", 15],
            ]
            first["criteria"][1] = "Explain how duration affects the calculation and show your prediction and output for 90 minutes."
        week_days.append({
            "kind": "lab", "track": "Integration lab", "title": "Build lab · " + title, "goal": brief,
            "resources": [week_days[index]["resources"][0] for index in (0, 2, 3)],
            "guide": {
                "concept": "A build lab connects this week's separate exercises through one working entry point. Make the smallest end-to-end version work before adding refinements.",
                "example": "Your build target is: " + target,
                "notes": ["Keep a failing fixture alongside the successful one so you can diagnose what changed after each integration step."],
            },
            "steps": [
                ["Plan", "Sketch the workflow, choose fixture inputs, and write expected results before coding.", 40],
                ["Build", brief + " Integrate the week's exercises into one working artifact.", 125],
                ["Verify", target + " Exercise the happy path and a case that should fail.", 95],
                ["Document", "Save reproduction commands or a walkthrough and one limitation. Take breaks between blocks.", 100],
            ],
            "criteria": [target, "Provide the execution steps and actual results for one successful and one failing case.", "Record one limitation and what you would test next."],
            "answerHint": "Paste a compact run log or demonstration transcript with the important code or configuration.",
        })
        milestone = MILESTONES.get(number)
        is_level = number % 4 == 0
        review = "Run the current week's acceptance target on a new fixture with AI assistance paused."
        criteria = [target, "Show the new fixture, your prediction, the actual result and your independent reasoning."]
        if is_level:
            first_week = number - 3
            review += f" Re-run the acceptance checks from weeks {first_week}–{number - 1}."
            criteria.append("Provide a four-week evidence list with one result per weekly target and explain the weakest result.")
        if milestone:
            review += " " + milestone[1]
            criteria.append(milestone[1])
        check_title = milestone[0] if milestone else ("Level " + str(level) + " checkpoint" if is_level else "Weekly review · " + title)
        week_days.append({
            "kind": "checkpoint" if is_level or milestone else "review",
            "track": "Independent assessment", "title": check_title, "goal": review,
            "resources": [week_days[2]["resources"][0], week_days[4]["resources"][0]],
            "guide": {
                "concept": "An independent review checks whether you can use the week's skills on a new input. Write your prediction before running anything, then explain what the result tells you.",
                "example": "Use this week's target to choose a new fixture: " + target,
                "notes": ["Keep the first attempt independent. Use the links below or request Groq feedback after recording your own result."],
            },
            "steps": [
                ["Recall", "Without notes or AI, write the core ideas and predict how the new fixture will behave.", 40],
                ["Assess", review, 125],
                ["Repair", "Compare your observed result against the rubric. Revisit weak areas and rerun the failing checks.", 110],
                ["Record", "Capture the fixture, output and reasoning. Review the references or request Groq feedback after your first attempt.", 85],
            ],
            "criteria": criteria,
            "answerHint": "Show independent work, predictions and actual results, then write what you had to revisit.",
        })
        for position, day in enumerate(week_days):
            if number == 1:
                day["guide"].update(FIRST_WEEK[position])
            day.update({
                "id": len(days) + 1, "week": number, "level": level,
                "semester": semester, "slot": WEEK_LABELS[position],
                "minutes": 60 if position < 5 else 360,
                "units": 100 if position == 6 else 50 if position == 5 else 20,
                "acceptanceTarget": target,
                "encouragement": encouragements[number - 1][position],
            })
            days.append(day)
    return {
        "days": days, "weeks": weeks,
        "environments": ENVIRONMENTS,
        "levels": [{"number": i, "title": name, "description": desc}
                   for i, (name, desc) in enumerate(LEVELS, 1)],
        "semesters": [{"number": i, "title": name, "project": project, "milestone": badge}
                      for i, (name, project, badge) in enumerate(SEMESTERS, 1)],
        "library": sorted(
            {item["url"]: item for entries in study_links.values() for item in entries}.values(),
            key=lambda item: item["label"].lower(),
        ),
    }


COURSE = load_curriculum()
