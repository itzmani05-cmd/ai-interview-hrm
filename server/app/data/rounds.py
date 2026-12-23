"""The selection rounds every shortlisted candidate takes, in order.

A candidate must pass a round to reach the next. Each job can switch rounds
off and override the rules below from the HRM's Recruitment page (stored in `job_roles.rounds`).
"""

ROUND_ORDER = ("english", "aptitude", "computer", "typing")

ROUND_LABELS = {"english": "Basic English", "aptitude": "Aptitude", "computer": "Computer Knowledge", "typing": "Typewriting"}

# Question banks are shared by all jobs and stored under these names.
MCQ_BANKS = {"english": "__english__", "aptitude": "__aptitude__", "computer": "__computer__"}

DEFAULT_ROUNDS = {
    "english": {"questions": 20, "duration_minutes": 20, "pass_marks": 12},
    "aptitude": {"questions": 20, "duration_minutes": 25, "pass_marks": 12},
    "computer": {"questions": 20, "duration_minutes": 15, "pass_marks": 12},
    "typing": {"duration_minutes": 5, "min_wpm": 30, "min_accuracy": 90},
}

TYPING_PASSAGES = {
    "TYPING-1": (
        "Good office work depends on accuracy as much as speed. A clerk who types quickly but makes many "
        "mistakes creates more work for everyone, because each error has to be found and corrected later. "
        "Before sending any document, read it once from the beginning to the end. Check the names, dates and "
        "numbers with special care, since a single wrong digit can change the meaning of a record. Keep your "
        "files in order and give them clear names so that a colleague can find them when you are away. When "
        "you are not sure about an instruction, ask a question instead of guessing. It takes only a minute to "
        "confirm a detail, but it may take hours to repair the damage caused by a wrong assumption. Protect "
        "the information you handle every day. Lock your screen when you leave your desk, never share your "
        "password, and do not send private records to people who have no reason to see them. These habits are "
        "simple, yet they build trust over time. A team that trusts its records can plan its work, answer "
        "customers without delay and meet its targets with far less stress. Practise a steady rhythm while you "
        "type, keep your eyes on the text, and let your speed grow naturally as your confidence improves."
    ),
    "TYPING-2": (
        "Every morning the support team begins by reviewing the requests that arrived overnight. Each request "
        "is logged with the time it was received, the name of the customer and a short note about the problem. "
        "Urgent cases are handled first, while routine questions are assigned to whoever is free. A polite and "
        "clear reply often matters more than a fast one. Start by thanking the person for writing, explain what "
        "you understood from their message and then describe the next step. Avoid long sentences and unusual "
        "words that may confuse the reader. If the answer will take time, say so honestly and give a date by "
        "which you expect to have more news. At the end of the day, update the status of every open item. This "
        "allows the evening shift to continue the work without asking the same questions again. Good notes are "
        "a gift to the next person, and sometimes that person is you. Small routines like these keep a busy "
        "office calm. They reduce mistakes, save time and show customers that their concerns are taken "
        "seriously. Over several weeks you will notice that careful habits make difficult days easier to manage."
    ),
}
