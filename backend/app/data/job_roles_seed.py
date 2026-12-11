"""Predefined job role configuration.

These roles are fixed by BIGWIGS TECHNOLOGIES. There is no admin UI to create or
edit roles — this file (seeded into the `job_roles` collection) is the single
source of truth for screening criteria and assessment topics.
"""

JOB_ROLES = [
    {
        "role_id": "data-entry-agent",
        "role_name": "Data Entry Agent",
        "description": (
            "Responsible for entering, processing, verifying and maintaining "
            "accurate digital records."
        ),
        "required_keywords": [
            "Data Entry",
            "Typing Skills",
            "MS Excel",
            "MS Word",
            "Data Processing",
            "Data Management",
            "Documentation",
            "Data Validation",
            "Accuracy",
            "Attention to Detail",
            "Basic Computer Knowledge",
            "Spreadsheet Management",
        ],
        "required_skills": [
            "Data Entry",
            "MS Excel",
            "MS Word",
            "Typing Skills",
            "Data Validation",
            "Attention to Detail",
        ],
        "qualification_requirements": (
            "Minimum higher-secondary education (12th pass) or equivalent; "
            "any graduate/diploma is an added advantage. No specific degree is mandatory."
        ),
        "assessment_topics": [
            "Typing accuracy",
            "Data entry accuracy",
            "MS Excel",
            "MS Word",
            "Basic computer knowledge",
            "Data validation",
            "Attention to detail",
            "Data processing",
        ],
        "screening_threshold": 60,
        "active": True,
    },
    {
        "role_id": "annotation-operator",
        "role_name": "Annotation Operator",
        "description": (
            "Responsible for image annotation, data labeling, object identification "
            "and classification for AI and machine learning datasets."
        ),
        "required_keywords": [
            "Image Annotation",
            "Data Annotation",
            "Data Labeling",
            "Image Classification",
            "Object Detection",
            "Bounding Boxes",
            "Image Processing",
            "Dataset Preparation",
            "Object Identification",
            "Classification",
            "Attention to Detail",
            "Annotation Accuracy",
        ],
        "required_skills": [
            "Image Annotation",
            "Data Labeling",
            "Object Detection",
            "Bounding Boxes",
            "Image Classification",
            "Attention to Detail",
        ],
        "qualification_requirements": (
            "Minimum higher-secondary education (12th pass) or equivalent; "
            "any graduate/diploma is an added advantage. No specific degree is mandatory."
        ),
        "assessment_topics": [
            "Image annotation",
            "Object identification",
            "Image classification",
            "Data labeling",
            "Bounding box identification",
            "Annotation accuracy",
            "Attention to detail",
            "Dataset understanding",
        ],
        "screening_threshold": 60,
        "active": True,
    },
]
