@echo off
chcp 65001 >nul
echo ==========================================
echo   Minder Deployment Script
echo ==========================================
echo.

REM Configuration - Change these values
set SERVER_USER=root
set SERVER_IP=45.132.18.35
set SERVER_PATH=/var/www/minder
set REPO_URL=your-git-repo-url

echo [1/7] Checking prerequisites...
if not exist ".env" (
    echo ERROR: .env file not found!
    echo Please copy .env.example to .env and configure it.
    pause
    exit /b 1
)

echo [2/7] Compiling static assets...
if exist "static\scss\main.scss" (
    echo Compiling SCSS...
    where sass >nul 2>nul
    if %errorlevel% == 0 (
        sass static\scss\main.scss static\css\main.css --style compressed
    ) else (
        echo WARNING: sass not found. Make sure static/css/main.css is compiled.
    )
)

echo [3/7] Collecting static files...
python manage.py collectstatic --noinput

echo [4/7] Running database migrations...
python manage.py makemigrations
python manage.py migrate

echo [5/7] Creating superuser if needed...
echo You can create a superuser with: python manage.py createsuperuser

echo.
echo [6/7] Deployment options:
echo   1. Deploy via SSH (requires SSH key setup)
echo   2. Deploy via Docker
echo   3. Local deployment (for testing)
echo.
set /p DEPLOY_CHOICE="Choose deployment method (1-3): "

if "%DEPLOY_CHOICE%"=="1" (
    echo Deploying via SSH...
    echo.
    echo Commands to run on server:
    echo   cd %SERVER_PATH%
    echo   git pull
    echo   source venv/bin/activate
    echo   pip install -r requirements.txt
    echo   python manage.py migrate
    echo   python manage.py collectstatic --noinput
    echo   sudo systemctl restart minder
    echo.
    echo Or use this one-liner:
    echo   ssh %SERVER_USER%@%SERVER_IP% "cd %SERVER_PATH% ^&^& git pull ^&^& source venv/bin/activate ^&^& pip install -r requirements.txt ^&^& python manage.py migrate ^&^& python manage.py collectstatic --noinput ^&^& sudo systemctl restart minder"
    pause
)

if "%DEPLOY_CHOICE%"=="2" (
    echo Deploying via Docker...
    if exist "Dockerfile" (
        docker build -t minder .
        docker run -d -p 8000:8000 --env-file .env minder
    ) else (
        echo Dockerfile not found. Creating basic Dockerfile...
        echo FROM python:3.11-slim > Dockerfile
        echo WORKDIR /app >> Dockerfile
        echo COPY requirements.txt . >> Dockerfile
        echo RUN pip install -r requirements.txt >> Dockerfile
        echo COPY . . >> Dockerfile
        echo RUN python manage.py collectstatic --noinput >> Dockerfile
        echo CMD ["gunicorn", "minder.wsgi:application", "--bind", "0.0.0.0:8000"] >> Dockerfile
        echo.
        echo Dockerfile created. Run:
        echo   docker build -t minder .
        echo   docker run -d -p 8000:8000 --env-file .env minder
    )
    pause
)

if "%DEPLOY_CHOICE%"=="3" (
    echo Starting local server...
    echo.
    echo For production, use Gunicorn:
    echo   gunicorn minder.wsgi:application --bind 0.0.0.0:8000 --workers 4
    echo.
    set /p RUN_LOCAL="Start local development server? (y/n): "
    if "%RUN_LOCAL%"=="y" (
        python manage.py runserver
    )
)

echo.
echo ==========================================
echo   Deployment complete!
echo ==========================================
pause
