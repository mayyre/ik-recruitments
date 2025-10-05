#!/usr/bin/env bash
# Quick smoke checks: Django system check and tests
set -e
cd $(dirname "$0")/.. || exit 1
python manage.py check
pytest -q

echo "Smoke tests passed"
