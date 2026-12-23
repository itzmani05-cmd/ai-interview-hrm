from app.data.rounds import TYPING_PASSAGES
from app.services.job_rules import merge_rules
from app.services.progress import compute_progress
from app.services.scoring_service import _final_status, score_typing

PASSAGE = TYPING_PASSAGES["TYPING-1"]


def _results(*pairs):
    return [{"round": name, "final_status": status} for name, status in pairs]


def test_disqualified_and_incomplete_override_the_score():
    assert _final_status({"attempt_status": "DISQUALIFIED"}, True) == "DISQUALIFIED"
    assert _final_status({"attempt_status": "INCOMPLETE"}, True) == "INCOMPLETE"
    assert _final_status({"attempt_status": "COMPLETED"}, False) == "FAILED"


def test_rounds_are_taken_in_order():
    assert compute_progress([])["next_round"] == "english"
    assert compute_progress(_results(("english", "PASSED")))["next_round"] == "aptitude"


def test_failing_a_round_stops_the_process():
    progress = compute_progress(_results(("english", "PASSED"), ("aptitude", "FAILED")))
    assert progress["overall_status"] == "FAILED" and progress["next_round"] is None


def test_passing_every_round_passes():
    done = _results(("english", "PASSED"), ("aptitude", "PASSED"), ("computer", "PASSED"), ("typing", "PASSED"))
    assert compute_progress(done)["overall_status"] == "PASSED"


def test_old_single_test_result_stays_final():
    assert compute_progress(_results((None, "PASSED")))["next_round"] is None


def test_typing_speed_and_accuracy():
    half = PASSAGE[:500]
    score = score_typing(PASSAGE, half, 200, 300)
    assert score == {"words_per_minute": 20.0, "accuracy": 100.0}


def test_stopping_early_does_not_inflate_speed():
    assert score_typing(PASSAGE, PASSAGE[:100], 10, 300)["words_per_minute"] == 4.0


def test_finishing_the_passage_is_timed_to_submission():
    assert score_typing(PASSAGE, PASSAGE, 120, 300)["words_per_minute"] == round(len(PASSAGE) / 5 / 2, 1)


def test_one_skipped_character_is_one_error():
    typed = PASSAGE[:200] + PASSAGE[201:600]
    assert score_typing(PASSAGE, typed, 300, 300)["accuracy"] == 100.0
    assert score_typing(PASSAGE, "", 300, 300) == {"words_per_minute": 0.0, "accuracy": 0.0}


def test_stored_rules_override_defaults():
    rules = merge_rules({"english": {"questions": 10, "pass_marks": 15}})
    assert rules["english"]["pass_marks"] == 10
    assert rules["typing"]["min_wpm"] == 30
