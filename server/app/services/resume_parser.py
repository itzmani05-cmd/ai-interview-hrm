"""Extracts raw text from candidate resumes (PDF, DOC, DOCX).

Extraction failures are surfaced to the caller as a ResumeExtractionError
rather than silently producing empty text, so the screening engine can flag
the application as PROCESSING_FAILED instead of auto-rejecting the candidate.
"""

import io
import logging

import docx
import fitz  # PyMuPDF

logger = logging.getLogger(__name__)


class ResumeExtractionError(Exception):
    pass


def extract_text_from_pdf(content: bytes) -> str:
    try:
        doc = fitz.open(stream=content, filetype="pdf")
        text = "\n".join(page.get_text() for page in doc)
        doc.close()
        return text.strip()
    except Exception as exc:  # noqa: BLE001
        raise ResumeExtractionError(f"Failed to parse PDF resume: {exc}") from exc


def extract_text_from_docx(content: bytes) -> str:
    try:
        document = docx.Document(io.BytesIO(content))
        paragraphs = [p.text for p in document.paragraphs]
        for table in document.tables:
            for row in table.rows:
                for cell in row.cells:
                    paragraphs.append(cell.text)
        return "\n".join(paragraphs).strip()
    except Exception as exc:  # noqa: BLE001
        raise ResumeExtractionError(f"Failed to parse DOCX resume: {exc}") from exc


def extract_resume_text(filename: str, content: bytes) -> str:
    lower = filename.lower()
    if lower.endswith(".pdf"):
        text = extract_text_from_pdf(content)
    elif lower.endswith(".docx"):
        text = extract_text_from_docx(content)
    elif lower.endswith(".doc"):
        # Legacy .doc (binary OLE format) has no lightweight pure-python parser
        # as reliable as PyMuPDF/python-docx. We attempt a best-effort decode
        # and flag for processing failure if it does not yield usable text.
        try:
            text = content.decode("latin-1", errors="ignore")
            text = "".join(ch if ch.isprintable() or ch in "\n\t" else " " for ch in text)
        except Exception as exc:  # noqa: BLE001
            raise ResumeExtractionError(f"Failed to parse DOC resume: {exc}") from exc
    else:
        raise ResumeExtractionError(f"Unsupported resume file type: {filename}")

    if not text or len(text.strip()) < 30:
        raise ResumeExtractionError(
            "Extracted resume text was empty or too short to screen reliably."
        )
    return text
