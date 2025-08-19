FROM python:3.12-slim

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential curl && \
    rm -rf /var/lib/apt/lists/*

# Install Poetry
ENV POETRY_VERSION=2.1.4
RUN pip install "poetry==$POETRY_VERSION"

# Disable venvs so Poetry installs into system Python
ENV POETRY_VIRTUALENVS_CREATE=false

# Copy only dependency files for caching
COPY pyproject.toml poetry.lock* ./

ARG APP_ENV=production
ENV APP_ENV=$APP_ENV

RUN if [ "$APP_ENV" = "development" ]; then \
        poetry install --no-root --with dev; \
    else \
        poetry install --no-root; \
    fi

COPY . .

EXPOSE 8080

# Run depending on NODE_ENV
CMD sh -c "if [ \"$APP_ENV\" = \"development\" ]; then make dev; else make serve; fi"
