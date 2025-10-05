FROM python:3.11-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE 1
ENV PYTHONUNBUFFERED 1

COPY requirements.txt /app/
RUN pip install --no-cache-dir -r requirements.txt

# install minimal TeX Live packages required for pylatex -> PDF generation
RUN apt-get update \
	 && apt-get install -y --no-install-recommends \
		 wget ca-certificates dirmngr gnupg2 locales \ 
		texlive-latex-recommended texlive-latex-extra texlive-fonts-recommended texlive-xetex fonts-lmodern lmodern texlive-fonts-extra \ 
	&& rm -rf /var/lib/apt/lists/*

COPY . /app/
RUN python manage.py collectstatic --noinput || true

CMD ["gunicorn", "project.wsgi:application", "--bind", "0.0.0.0:8888", "--timeout", "120"]
