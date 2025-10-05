#!/usr/bin/env bash
# Quick smoke checks: Django system check and tests
set -e
cd backend
python manage.py check
pytest -q

echo "Smoke tests passed"
