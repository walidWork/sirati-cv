# WeasyPrint PDF export service.
#
# WeasyPrint (Pango + HarfBuzz + fontTools) shapes Arabic correctly and writes
# logical-order text with clean ToUnicode maps. Fonts used by the CV templates
# are embedded in the standalone HTML by the Next app, so the container does
# not depend on host fonts; DejaVu is installed only as a last-resort fallback.
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8080

RUN apt-get update \
  && apt-get install -y --no-install-recommends \
    libpango-1.0-0 \
    libpangoft2-1.0-0 \
    libharfbuzz-subset0 \
    libharfbuzz0b \
    libfontconfig1 \
    fonts-dejavu-core \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY server.py ./

EXPOSE 8080

CMD ["python", "server.py"]
