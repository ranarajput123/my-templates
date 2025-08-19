# Install
install:
	poetry install

# Lint and fix auto fixable
lint: 
	poetry run ruff check . --fix

# Format code
format:
	poetry run ruff format .

serve-local:
	FLASK_APP=my_app:init_app poetry run flask run --host=0.0.0.0 --port=8080 --reload

# Start server with gunicorn
serve:
	poetry run gunicorn -b 0.0.0.0:8080 "my_app.wsgi:application"

# Generate new migration file
db-generate:
	@read -p "Enter migration message: " msg; \
	poetry run alembic revision --autogenerate -m "$$msg"

# Apply Alembic migrations
db-apply:
	poetry run alembic upgrade head

db-rollback:
	poetry run alembic downgrade -1 # change -1 to number of revisions rollback

# Show migration history
db-history:
	poetry run alembic history  # use -r-5 for last 5 revisions or change as per requirements

# Show current revision/migration applied
db-current:
	poetry run alembic current

# Freeze requirements in requirement.txt without dev dependencies
freeze-reqs:
	poetry export -f requirements.txt --without-hashes --output requirements.txt

# Freeze requirements in requirement.txt with dev dependencies
freeze-reqs-dev:
	poetry export -f requirements.txt --with dev --without-hashes --output requirements.txt

typecheck:
	poetry run pyright

# Run tests
test:
	poetry run pytest

# Run lint + format + test + typecheck
check: lint format typecheck test
