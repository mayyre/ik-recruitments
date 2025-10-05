import re
from pathlib import Path
from typing import Dict

EMAIL_RE = re.compile(r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+")
PHONE_RE = re.compile(r"(\+?\d[\d\-\s]{6,}\d)")


def _extract_text_from_pdf(path: Path) -> str:
    """Try to extract text from a PDF using pdfminer.six if available.

    This does a lazy import so the package is optional; if not installed we
    fall back to a binary-read decode attempt.
    """
    try:
        # lazy import
        from pdfminer.high_level import extract_text

        text = extract_text(str(path)) or ""
        return text
    except Exception:
        return ""


def _extract_text_from_bytes(path: Path) -> str:
    try:
        b = path.read_bytes()
        try:
            return b.decode("utf-8")
        except Exception:
            try:
                return b.decode("latin-1")
            except Exception:
                return ""
    except Exception:
        return ""


def extract_text_from_file(path: Path) -> str:
    """Return the textual content of a file path, supporting PDFs and text files.

    The function first tries PDF extraction (if pdfminer is available), then
    falls back to reading the raw bytes and decoding.
    """
    p = Path(path)
    # attempt pdf extraction for files that look like PDFs
    if p.suffix.lower() in (".pdf",):
        txt = _extract_text_from_pdf(p)
        if txt:
            return txt

    # fallback to raw text decoding
    return _extract_text_from_bytes(p)


def parse_cv(path: str) -> Dict[str, str]:
    p = Path(path)
    text = extract_text_from_file(p)
    if not text:
        return {}

    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]

    parsed: Dict[str, str] = {}

    # email
    m = EMAIL_RE.search(text)
    if m:
        parsed["email"] = m.group(0)

    # phone
    m = PHONE_RE.search(text)
    if m:
        parsed["phone"] = m.group(0)

    # name: heuristic - first line with letters and spaces
    if lines:
        first = lines[0]
        if any(c.isalpha() for c in first) and len(first.split()) <= 4:
            parts = first.split()
            parsed["first_name"] = parts[0]
            if len(parts) > 1:
                parsed["last_name"] = " ".join(parts[1:])

    return parsed
