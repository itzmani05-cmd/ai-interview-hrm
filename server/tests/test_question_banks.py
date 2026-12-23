from app.data.job_roles_seed import JOB_ROLES
from app.data.round_question_bank import APTITUDE_QUESTIONS, ENGLISH_QUESTIONS
from app.data.rounds import DEFAULT_ROUNDS


def _assert_bank_valid(questions, needed):
    assert len(questions) >= needed
    assert len({q[2] for q in questions}) >= needed
    for topic, difficulty, question_text, options, correct_answer in questions:
        assert len(options) == 4
        assert len(set(options)) == 4
        assert correct_answer in options
        assert difficulty in ("easy", "medium", "hard")
        assert question_text.strip()
        assert topic.strip()


def test_english_question_bank_is_valid():
    _assert_bank_valid(ENGLISH_QUESTIONS, DEFAULT_ROUNDS["english"]["questions"])


def test_aptitude_question_bank_is_valid():
    _assert_bank_valid(APTITUDE_QUESTIONS, DEFAULT_ROUNDS["aptitude"]["questions"])


def test_starter_job_roles():
    assert {r["role_name"] for r in JOB_ROLES} == {"Data Annotation", "Medical Billing"}
    for role in JOB_ROLES:
        assert role["required_skills"]
        assert 0 <= role["screening_threshold"] <= 100


def test_each_bank_has_200_distinct_questions():
    for questions in (ENGLISH_QUESTIONS, APTITUDE_QUESTIONS):
        assert len(questions) == 200
        assert len({(q[2], q[4]) for q in questions}) == 200
        for level in ("easy", "medium", "hard"):
            assert sum(q[1] == level for q in questions) >= 20


def test_switched_off_round_is_skipped():
    from app.services.job_rules import enabled_rounds, merge_rules
    from app.services.progress import compute_progress

    names = enabled_rounds(merge_rules({"aptitude": {"enabled": False}}))
    assert names == ["english", "computer", "typing"]
    after_english = compute_progress([{"round": "english", "final_status": "PASSED"}], names)
    assert after_english["next_round"] == "computer"
    both = [{"round": n, "final_status": "PASSED"} for n in names]
    assert compute_progress(both, names)["overall_status"] == "PASSED"


def test_computer_question_bank():
    from app.data.computer_question_bank import COMPUTER_QUESTIONS

    _assert_bank_valid(COMPUTER_QUESTIONS, DEFAULT_ROUNDS["computer"]["questions"])
    assert len(COMPUTER_QUESTIONS) == 100
    assert len({q[2] for q in COMPUTER_QUESTIONS}) == 100
    assert all(len(q[3]) == 4 for q in COMPUTER_QUESTIONS)
