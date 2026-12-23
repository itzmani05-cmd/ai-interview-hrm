"""Predefined job role configuration.

These roles are fixed by BIGWIGS TECHNOLOGIES. There is no admin UI to create or
edit roles — this file (seeded into the `job_roles` collection) is the single
source of truth for screening criteria and assessment topics.
"""

JOB_ROLES = [
    {
        "role_id": "data-annotation",
        "role_name": "Data Annotation",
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
    {
        "role_id": "medical-billing",
        "role_name": "Medical Billing",
        "description": (
            "Responsible for preparing and submitting healthcare insurance claims, "
            "posting payments, and following up on denied or unpaid claims."
        ),
        "required_keywords": [
            "Medical Billing",
            "Medical Coding",
            "Claims Processing",
            "Revenue Cycle Management",
            "ICD-10",
            "CPT",
            "HCPCS",
            "Denial Management",
            "AR Follow-up",
            "Payment Posting",
            "Insurance Verification",
            "HIPAA",
        ],
        "required_skills": [
            "Medical Billing",
            "Claims Processing",
            "Denial Management",
            "Insurance Verification",
            "Payment Posting",
            "Attention to Detail",
        ],
        "qualification_requirements": (
            "Minimum higher-secondary education (12th pass) or equivalent; "
            "a graduate degree, life-science background or medical billing "
            "certification is an added advantage."
        ),
        "assessment_topics": [
            "Revenue cycle",
            "Medical coding basics",
            "Claims submission",
            "Insurance and eligibility",
            "Payment posting",
            "Denial management",
            "Accounts receivable",
            "HIPAA and compliance",
        ],
        "screening_threshold": 60,
        "active": True,
    },
]
