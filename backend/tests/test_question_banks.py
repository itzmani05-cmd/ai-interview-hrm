from app.data.job_roles_seed import JOB_ROLES
from app.data.question_bank_seed import ANNOTATION_OPERATOR_QUESTIONS, DATA_ENTRY_AGENT_QUESTIONS
from app.config import get_settings

settings = get_settings()


def _assert_bank_valid(questions):
    assert len(questions) >= settings.assessment_total_questions
    for topic, difficulty, question_text, options, correct_answer in questions:
        assert len(options) == 4
        assert len(set(options)) == 4
        assert correct_answer in options
        assert difficulty in ("easy", "medium", "hard")
        assert question_text.strip()
        assert topic.strip()


def test_data_entry_question_bank_is_valid():
    _assert_bank_valid(DATA_ENTRY_AGENT_QUESTIONS)


def test_annotation_operator_question_bank_is_valid():
    _assert_bank_valid(ANNOTATION_OPERATOR_QUESTIONS)


def test_job_roles_cover_both_question_banks():
    role_names = {r["role_name"] for r in JOB_ROLES}
    assert "Data Entry Agent" in role_names
    assert "Annotation Operator" in role_names
    for role in JOB_ROLES:
        assert role["assessment_topics"]
        assert role["required_skills"]
        assert 0 <= role["screening_threshold"] <= 100
