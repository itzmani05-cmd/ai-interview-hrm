"""Question banks for the Basic English and Aptitude rounds, shared by all jobs.

Each entry is (topic, difficulty, question, options, correct_answer).
"""

from app.data import aptitude_extra, english_extra

ENGLISH_QUESTIONS = [
    ("Grammar", "easy", "Choose the correct sentence.", ["She go to work daily.", "She goes to work daily.", "She going to work daily.", "She gone to work daily."], "She goes to work daily."),
    ("Grammar", "easy", "Fill in the blank: I have ___ apple in my bag.", ["a", "an", "the two", "some of"], "an"),
    ("Grammar", "easy", "Fill in the blank: They ___ playing in the park now.", ["is", "am", "are", "be"], "are"),
    ("Grammar", "easy", "What is the past tense of 'write'?", ["writed", "written", "wrote", "writing"], "wrote"),
    ("Vocabulary", "easy", "Which word means the opposite of 'increase'?", ["Expand", "Decrease", "Improve", "Extend"], "Decrease"),
    ("Vocabulary", "easy", "Which word is closest in meaning to 'begin'?", ["Start", "Finish", "Pause", "Delay"], "Start"),
    ("Spelling", "easy", "Choose the correct spelling.", ["Recieve", "Receive", "Receeve", "Receve"], "Receive"),
    ("Grammar", "easy", "Fill in the blank: The book is ___ the table.", ["on", "at", "into", "of"], "on"),
    ("Vocabulary", "easy", "What is the plural of 'child'?", ["childs", "childes", "children", "childrens"], "children"),
    ("Grammar", "easy", "Which word is a verb in: 'He quickly opened the door'?", ["He", "quickly", "opened", "door"], "opened"),
    ("Grammar", "medium", "Fill in the blank: She has worked here ___ 2020.", ["for", "since", "from", "during"], "since"),
    ("Grammar", "medium", "Fill in the blank: If it rains, we ___ indoors.", ["will stay", "stayed", "would stayed", "staying"], "will stay"),
    ("Grammar", "medium", "Choose the correct sentence.", ["Each of the files are ready.", "Each of the files is ready.", "Each of the file is ready.", "Each of files are ready."], "Each of the files is ready."),
    ("Spelling", "medium", "Choose the correct spelling.", ["Accomodate", "Acommodate", "Accommodate", "Acomodate"], "Accommodate"),
    ("Vocabulary", "medium", "What does 'postpone' mean?", ["Cancel forever", "Move to a later time", "Do immediately", "Repeat"], "Move to a later time"),
    ("Grammar", "medium", "Fill in the blank: He is good ___ mathematics.", ["in to", "at", "on", "of"], "at"),
    ("Grammar", "medium", "Change to passive voice: 'The manager approved the request.'", ["The request approved the manager.", "The request was approved by the manager.", "The request is approving by the manager.", "The manager was approved by the request."], "The request was approved by the manager."),
    ("Vocabulary", "medium", "Choose the best word: Please ___ the attached report.", ["review", "revenue", "reveal to", "revive"], "review"),
    ("Grammar", "medium", "Fill in the blank: Neither Ravi nor his friends ___ late.", ["was", "is", "were", "has"], "were"),
    ("Spelling", "medium", "Choose the correct spelling.", ["Definately", "Definitely", "Definetly", "Defanitely"], "Definitely"),
    ("Usage", "medium", "Which sentence is the most polite request?", ["Send me the file.", "You send the file now.", "Could you please send me the file?", "File. Send."], "Could you please send me the file?"),
    ("Grammar", "medium", "Fill in the blank: There isn't ___ milk left.", ["some", "any", "many", "a"], "any"),
    ("Grammar", "hard", "Fill in the blank: By the time we arrived, the meeting ___.", ["has started", "had started", "starts", "was start"], "had started"),
    ("Grammar", "hard", "Choose the correct sentence.", ["Its important to check it's details.", "It's important to check its details.", "Its important to check its details.", "It's important to check it's details."], "It's important to check its details."),
    ("Vocabulary", "hard", "Which word is closest in meaning to 'meticulous'?", ["Careless", "Very careful", "Very fast", "Friendly"], "Very careful"),
    ("Vocabulary", "hard", "What does the phrase 'call off' mean?", ["To cancel", "To shout", "To telephone", "To continue"], "To cancel"),
    ("Grammar", "hard", "Fill in the blank: I wish I ___ more time yesterday.", ["have", "had had", "will have", "am having"], "had had"),
    ("Usage", "hard", "Fill in the blank: The new policy will ___ all employees.", ["effect", "affect", "affection", "effective"], "affect"),
    ("Grammar", "hard", "Fill in the blank: She is one of those people who ___ always on time.", ["is", "are", "was", "has"], "are"),
    ("Vocabulary", "hard", "Which word means the opposite of 'scarce'?", ["Rare", "Plentiful", "Limited", "Small"], "Plentiful"),
]

APTITUDE_QUESTIONS = [
    ("Arithmetic", "easy", "What is 15% of 200?", ["15", "20", "30", "35"], "30"),
    ("Arithmetic", "easy", "What is 48 + 76?", ["114", "124", "134", "122"], "124"),
    ("Arithmetic", "easy", "What is 9 x 13?", ["107", "117", "127", "119"], "117"),
    ("Arithmetic", "easy", "What is 144 divided by 12?", ["11", "12", "13", "14"], "12"),
    ("Number series", "easy", "What comes next: 2, 4, 6, 8, ?", ["9", "10", "11", "12"], "10"),
    ("Number series", "easy", "What comes next: 3, 6, 12, 24, ?", ["30", "36", "48", "42"], "48"),
    ("Reasoning", "easy", "Which one is different from the others?", ["Apple", "Mango", "Carrot", "Banana"], "Carrot"),
    ("Arithmetic", "easy", "A pen costs Rs 12. What do 7 pens cost?", ["Rs 72", "Rs 84", "Rs 96", "Rs 19"], "Rs 84"),
    ("Time", "easy", "How many minutes are there in 2.5 hours?", ["120", "130", "150", "180"], "150"),
    ("Arithmetic", "easy", "What is half of three quarters (1/2 of 3/4)?", ["1/4", "3/8", "5/8", "2/3"], "3/8"),
    ("Averages", "medium", "What is the average of 10, 20, 30 and 40?", ["20", "25", "30", "35"], "25"),
    ("Percentages", "medium", "A shirt priced Rs 800 has a 25% discount. What is the sale price?", ["Rs 575", "Rs 600", "Rs 625", "Rs 775"], "Rs 600"),
    ("Speed", "medium", "A bus travels 180 km in 3 hours. What is its speed?", ["50 km/h", "60 km/h", "70 km/h", "90 km/h"], "60 km/h"),
    ("Ratios", "medium", "Divide 100 in the ratio 2:3. What is the larger part?", ["40", "50", "60", "66"], "60"),
    ("Number series", "medium", "What comes next: 1, 4, 9, 16, 25, ?", ["30", "35", "36", "49"], "36"),
    ("Profit and loss", "medium", "An item bought for Rs 500 is sold for Rs 600. What is the profit percentage?", ["10%", "15%", "20%", "25%"], "20%"),
    ("Work", "medium", "4 people finish a job in 6 days. How many days will 8 people take at the same rate?", ["12", "8", "4", "3"], "3"),
    ("Reasoning", "medium", "If today is Wednesday, what day will it be 10 days later?", ["Friday", "Saturday", "Sunday", "Monday"], "Saturday"),
    ("Reasoning", "medium", "All roses are flowers. Some flowers fade quickly. Which must be true?", ["All roses fade quickly", "All roses are flowers", "No rose fades quickly", "All flowers are roses"], "All roses are flowers"),
    ("Coding", "medium", "If CAT is written as DBU, how is DOG written?", ["EPH", "CNF", "EOH", "FQI"], "EPH"),
    ("Arithmetic", "medium", "If 5 notebooks cost Rs 150, what do 8 notebooks cost?", ["Rs 210", "Rs 240", "Rs 270", "Rs 300"], "Rs 240"),
    ("Number series", "medium", "What comes next: 100, 95, 85, 70, ?", ["55", "50", "60", "45"], "50"),
    ("Interest", "hard", "What is the simple interest on Rs 5000 at 8% per year for 3 years?", ["Rs 1000", "Rs 1200", "Rs 1300", "Rs 1500"], "Rs 1200"),
    ("Percentages", "hard", "A price rises 20% and then falls 20%. What is the net change?", ["No change", "4% decrease", "4% increase", "2% decrease"], "4% decrease"),
    ("Work", "hard", "A can do a job in 10 days and B in 15 days. How long together?", ["5 days", "6 days", "8 days", "12.5 days"], "6 days"),
    ("Averages", "hard", "The average of 5 numbers is 18. Four of them are 12, 15, 20 and 25. What is the fifth?", ["16", "18", "20", "22"], "18"),
    ("Speed", "hard", "A 100 m train moving at 72 km/h passes a pole in how many seconds?", ["4", "5", "6", "8"], "5"),
    ("Reasoning", "hard", "Pointing to a man, Meena says, 'He is the son of my mother's only son.' Who is he to Meena?", ["Brother", "Nephew", "Uncle", "Cousin"], "Nephew"),
    ("Number series", "hard", "What comes next: 2, 3, 5, 7, 11, 13, ?", ["15", "16", "17", "19"], "17"),
    ("Profit and loss", "hard", "Selling an item for Rs 450 gives a 10% loss. What was the cost price?", ["Rs 495", "Rs 500", "Rs 405", "Rs 550"], "Rs 500"),
]

# Grow each bank to 200 so candidates see different questions.
_BANK_SIZE = 200


def _extend(base: list, extra: list) -> None:
    seen = {(q[2], q[4]) for q in base}
    base.extend([q for q in extra if (q[2], q[4]) not in seen][: _BANK_SIZE - len(base)])


_extend(ENGLISH_QUESTIONS, english_extra.build())
_extend(APTITUDE_QUESTIONS, aptitude_extra.build(_BANK_SIZE))
