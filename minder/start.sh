#!/bin/bash
# Minder startup script for Linux/macOS

set -e

echo "=========================================="
echo "   Minder Startup"
echo "=========================================="

cd "$(dirname "$0")"

# Create virtual environment if it doesn't exist
if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
fi

source venv/bin/activate

# Install/update dependencies
echo "Installing dependencies..."
pip install -q -r requirements.txt

# Compile SCSS if sass is available
if command -v pysassc &> /dev/null; then
    echo "Compiling SCSS..."
    pysassc static/scss/main.scss static/css/main.css --style compressed
elif python -c "import sass" 2>/dev/null; then
    echo "Compiling SCSS with Python sass..."
    python -c "import sass; open('static/css/main.css','w').write(sass.compile(filename='static/scss/main.scss', output_style='compressed'))"
else
    echo "WARNING: sass compiler not found. Using pre-compiled CSS if available."
fi

# Database migrations
if [ ! -f "db.sqlite3" ]; then
    echo "Running initial migrations..."
    python manage.py makemigrations
fi

echo "Running migrations..."
python manage.py migrate

# Collect static files
echo "Collecting static files..."
python manage.py collectstatic --noinput 2>/dev/null || true

# Check if .env exists
if [ ! -f ".env" ]; then
    echo "WARNING: .env file not found. Copying from .env.example..."
    cp .env.example .env
    echo "Please edit .env file with your production settings!"
fi

echo ""
echo "=========================================="
echo "   Starting Minder Server"
echo "=========================================="

# Use Gunicorn in production, Django dev server for local
if command -v gunicorn &> /dev/null && [ "$DEBUG" != "True" ]; then
    echo "Starting with Gunicorn (production)..."
    gunicorn minder.wsgi:application --config gunicorn.conf.py
else
    echo "Starting Django development server..."
    echo "For production, install Gunicorn: pip install gunicorn"
    python manage.py runserver ${HOST:-0.0.0.0}:${PORT:-8000}
fi
