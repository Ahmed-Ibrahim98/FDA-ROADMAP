"""Detailed onboarding for the first week of the course."""

FIRST_WEEK = [
    {
        "setupCode": "{{setup_code}}",
        "setupNote": "{{setup_note}}",
        "exampleCode": 'activity = "Piano lesson"\nminutes = 30\nhourly_cents = 240\ntotal_cents = minutes * hourly_cents // 60\nprint(f"{activity}: {total_cents} cents")',
        "expected": "Piano lesson: 120 cents",
        "notes": [
            "The names activity, minutes and hourly_cents refer to values. Quotes mark a string. Whole numbers without quotes are integers.",
            "Python evaluates minutes * hourly_cents first. Dividing by 60 converts hours to minutes. The // operator gives a whole-number result. Use exact whole-cent examples today. A real billing tool needs an explicit rule for rounding fractional cents.",
            "The f prefix lets Python replace the braces with values and print combines the pieces in one terminal line.",
        ],
        "practice": [
            "Save a new quote.py that uses a synthetic customer, 60 minutes and a rate of 200 cents per hour. Use the worked example as a pattern.",
            "Run {{python}} quote.py in {{shell}}. Save the command and what the program actually prints.",
            "Before running it again, write your prediction for 90 minutes. Change only the minutes value, save the file, rerun it and compare the output with your prediction.",
        ],
        "hint": "If the command can't find quote.py, run {{list_files}} to check the folder and filename. If the braces appear literally, check the f before the opening quote.",
        "evidence": "Include the command and output for each run, your prediction for the second run, and why changing the duration changes the price.",
    },
    {
        "exampleLanguage": "Prompt example",
        "exampleCode": 'Rule: Cancellation is free at least 24 hours before pickup.\nTask: Give exactly three boundary test cases.\nFormat: Case | Time before pickup | Expected outcome | Reason\nIf the rule leaves a fee unspecified, flag it instead of naming an amount.',
        "notes": [
            "The task is what you want done. The rule is the evidence. The format tells the model how to return something you can inspect.",
            "A boundary is where correct behavior changes. With “at least 24 hours,” exactly 24 hours counts as free.",
        ],
        "practice": [
            "Open any chat assistant you already use. No API setup is needed.",
            "Use a different synthetic rule, such as “Bookings up to and including 90 minutes use the standard rate.” Ask for exactly three cases around the threshold.",
            "Check every row against the rule by hand. If the response includes an unsupported assumption, point to it and write the clarification you would ask.",
        ],
        "hint": "Look for words like at least, more than, up to and including. They control what happens at the exact boundary.",
        "evidence": "Paste the synthetic prompt and three output rows. Explain which row best tested the boundary and whether the assistant introduced any unsupported detail.",
    },
    {
        "exampleCode": 'assert 15 * 240 // 60 == 60\nassert 30 * 240 // 60 == 120\nprint("Both checks passed.")',
        "expected": "Both checks passed.",
        "notes": [
            "A single equals sign assigns a value. Double equals compares two values.",
            "A successful assertion is silent. Change only the first expected value to 61 and its AssertionError prevents the remaining lines from running.",
        ],
        "practice": [
            "Write the expected outcome for 0, 1, 60 and 61 minutes at 180 cents per hour in four rows. Mark zero as an error under the project rule.",
            "In checks.py, write two assertions using different positive cases from your table, then run {{python}} checks.py.",
            "Change one expected value to make an assertion fail. Capture the terminal failure, fix the expected value and rerun. The automated zero-minutes error check comes after tomorrow's validation lesson.",
        ],
        "hint": "Use Python's built-in assert today. You can install pytest in week 2. Do the arithmetic by hand before writing each expected value.",
        "evidence": "Paste the four expected outcomes and show the failing AssertionError followed by the passing run. Say which mismatch caused the failure.",
    },
    {
        "exampleCode": 'def parking_cents(hours, rate_cents):\n    if hours <= 0:\n        raise ValueError("Hours must be positive.")\n    return hours * rate_cents\n\nprint(parking_cents(2, 150))',
        "expected": "300",
        "notes": [
            "The def line names the function and its parameters. The indented lines belong to it.",
            "The early raise stops an invalid call. Otherwise return hands the calculated number back to the caller.",
        ],
        "practice": [
            "In quote.py, create quote_cents(minutes, hourly_cents). Give it a positive-duration guard and return the quote as an integer for today's exact whole-cent cases.",
            "Call the function with 60 and 90 minutes at 200 cents per hour. Print each return value separately.",
            "Try zero minutes last, or in a separate run, and record the exact error you see.",
        ],
        "hint": "Check that return lines up with if and that the raise is indented one level farther. A print inside the function has no return value to test.",
        "evidence": "Paste the function, the two positive results and the zero-duration error message.",
    },
    {
        "exampleCode": 'import json\n\ntext = \'{"room":"A1","seats":4}\'\nrecord = json.loads(text)\nprint(record["room"], type(record["seats"]).__name__)',
        "expected": "A1 int",
        "notes": [
            "The outer single quotes form a Python string. Inside that string, JSON uses double quotes around keys and text.",
            "json.loads takes JSON text and returns Python data. In this example, brackets select a value by its key.",
        ],
        "practice": [
            "Write a synthetic JSON string with booking_id, minutes and hourly_cents. Use 90 minutes and 200 cents for this run.",
            "Parse the string and print each field's Python type. Pass the parsed minutes and hourly_cents to the quote_cents function you already wrote.",
            "Run the script and capture the fixture and results. Try making a copy where minutes is quoted and observe how its type changes.",
        ],
        "hint": "Keep the type experiment separate from the valid booking. Without validation, the text version may fail later or produce confusing results.",
        "evidence": "Paste the fixture, field types and actual quote output. Explain why the text version of minutes is a different input.",
    },
    {
        "notes": [
            "Start with the scripts you already wrote this week. This lab is the first time you connect JSON input, one pricing rule and the printed quote.",
            "Use only whole-cent examples for now. Make the function reject zero duration before doing arithmetic.",
        ],
        "practice": [
            "In the planning block, choose filenames and write a valid JSON fixture and a zero-minute fixture. Work out the intended outcomes before running either.",
            "In the build block, parse JSON, call quote_cents and print the result. Keep pricing reusable and terminal output at the entry point.",
            "In the verification block, run both fixtures. Then change to another exact rate-duration pair and check that the formula still works.",
            "In the documentation block, record the commands, outputs and one limitation, such as fractional-cent rounding. Pause between blocks.",
        ],
        "hint": "If the integrated script fails, test one operation at a time. First print the parsed dict, then call the function directly, then reconnect them.",
    },
    {
        "notes": [
            "This review checks whether you can transfer the week's ideas to an input you did not rehearse. Predict first, work independently, then compare.",
            "Pick a valid duration and hourly rate that give a whole-cent result, plus a second case that should fail the duration rule.",
        ],
        "practice": [
            "Without AI or notes, write what a variable, an assertion and a JSON fixture do in your own words.",
            "Prepare two fresh fixtures. Write your expected quote or expected failure before the run.",
            "Run the script and explain any difference between the prediction and actual output. Fix one issue if you find one, then rerun both cases.",
            "Capture the new fixtures, terminal output and your reasoning. Open the resources or request Groq feedback after the independent attempt.",
        ],
        "hint": "If you forget a syntax detail, mark it for review. Explain the computation and validation behavior you meant to implement before checking the reference.",
    },
]
