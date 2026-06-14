# syntax=docker/dockerfile:1
#
# Backend image — FastAPI served by Uvicorn.
# Uses psycopg2-binary so NO system build dependencies (gcc, libpq-dev) are
# required, which keeps the image slim and the build fast.

FROM python:3.11-slim

# Python runtime behaviour:
#   - PYTHONDONTWRITEBYTECODE: don't write .pyc files (smaller, cleaner layers)
#   - PYTHONUNBUFFERED:        stream stdout/stderr straight to the terminal/logs
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

# Install dependencies first so this layer is cached unless requirements change.
COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip \
    && pip install --no-cache-dir -r requirements.txt

# Copy the application source.
COPY . .

# Create an unprivileged user and run as it (never run containers as root).
RUN useradd --create-home --uid 1000 appuser \
    && chown -R appuser:appuser /app
USER appuser

EXPOSE 8000

# Start the API. Host 0.0.0.0 so it is reachable from outside the container.
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
