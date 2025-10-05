from pylatex import Command, Document, Section
from pylatex.utils import NoEscape


def create_monthly_pdf(path, title, body):
    geometry_options = {"margin": "1in"}
    doc = Document(geometry_options=geometry_options)
    doc.preamble.append(Command("title", title))
    doc.preamble.append(Command("date", NoEscape(r"\today")))
    doc.append(NoEscape(r"\maketitle"))
    with doc.create(Section("Özet")):
        doc.append(body)
    # generate_pdf accepts filepath as a keyword; pass the full path as filepath to avoid positional conflicts
    doc.generate_pdf(filepath=str(path), clean_tex=False)
