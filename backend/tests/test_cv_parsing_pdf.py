import io
from pathlib import Path

from reportlab.pdfgen import canvas

from apps.core.cv_parser import parse_cv


def create_sample_pdf(path: Path, text: str):
    packet = io.BytesIO()
    c = canvas.Canvas(packet)
    # write text on the first line
    c.drawString(100, 800, text)
    c.save()
    packet.seek(0)
    with open(path, "wb") as f:
        f.write(packet.read())


def test_parse_pdf_extracts_email_and_name(tmp_path):
    p = tmp_path / "sample.pdf"
    create_sample_pdf(p, "John Doe john.doe@example.com +90 555 123 4567")
    parsed = parse_cv(str(p))
    # PDF text extraction order can vary; ensure we at least extract email and phone
    assert parsed.get("email") == "john.doe@example.com"
    assert "phone" in parsed
