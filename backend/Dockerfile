FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app.py .
RUN mkdir -p /data

ENV DATASCOPE_ENV=production
ENV DATASCOPE_DB=/data/datascope.db
ENV PORT=8000

EXPOSE 8000
VOLUME ["/data"]

CMD ["sh", "-c", "gunicorn --bind 0.0.0.0:${PORT:-8000} --workers 2 --threads 4 app:app"]
