#!/usr/bin/env bash

set -euo pipefail

# 可通过环境变量覆盖
PROJECT_NAME="${PROJECT_NAME:-chinese-idiom-ai}"
REPO_OWNER="${REPO_OWNER:-your-github-username}"
DEPLOY_ROOT="${DEPLOY_ROOT:-/opt/chinese-idiom}"
DEPLOY_PATH="${DEPLOY_PATH:-${DEPLOY_ROOT}/${PROJECT_NAME}}"
ENV_FILE="${ENV_FILE:-${DEPLOY_PATH}/.env.prod}"

if [[ -z "${GITHUB_TOKEN:-}" ]]; then
  echo "Error: GITHUB_TOKEN environment variable is not set"
  echo "Usage: GITHUB_TOKEN=your_token ./deploy.sh"
  exit 1
fi

if command -v docker-compose >/dev/null 2>&1; then
  DC="docker-compose"
else
  DC="docker compose"
fi

REPO_URL="https://oauth2:${GITHUB_TOKEN}@github.com/${REPO_OWNER}/${PROJECT_NAME}.git"

echo "[1/7] Prepare deploy directory"
mkdir -p "${DEPLOY_ROOT}"

if [[ ! -d "${DEPLOY_PATH}/.git" ]]; then
  git clone "${REPO_URL}" "${DEPLOY_PATH}"
fi

cd "${DEPLOY_PATH}"

echo "[2/7] Pull latest code"
git fetch origin
git checkout main
git pull --ff-only origin main

echo "[3/7] Check environment"
if [[ ! -f "${ENV_FILE}" ]]; then
  echo "Error: ${ENV_FILE} not found"
  echo "Tip: cp backend/.env.example ${ENV_FILE}"
  exit 1
fi

cp "${ENV_FILE}" .env

echo "[4/7] Create required directories"
mkdir -p nginx/ssl nginx/conf.d mongodb_data backend/static

echo "[5/7] Build and start containers"
${DC} down --remove-orphans
${DC} up -d --build

echo "[6/7] Run migration and collect static"
${DC} exec -T backend python manage.py migrate
${DC} exec -T backend python manage.py collectstatic --noinput

echo "[7/7] Verify services"
${DC} ps

echo "Deployment finished"
echo "If SSL and DNS are configured, open your domain to verify"