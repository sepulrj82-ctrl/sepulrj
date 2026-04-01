#!/bin/bash

read -p "Enter branch to build (default: uat): " BRANCH
BRANCH=${BRANCH:-uat}

# Check if branch is 'main' and prevent building
if [ "$BRANCH" = "main" ]; then
    echo "Error: Building the main branch is not allowed with this script."
    echo "This script is designed for UAT deployments of non-main branches only."
    exit 1
fi

# Set build profile to UAT (fixed for this script)
PROFILE="uat"
echo "Using build profile: $PROFILE"
echo "Building branch: $BRANCH"

cd ~/projects/mywira-web

# Avoid merge issues by discarding local changes and force checkout
git reset --hard HEAD
git clean -fd
git checkout $BRANCH
git reset --hard origin/$BRANCH
git pull

echo "=== Latest Commit Information ==="
git log --oneline -1
echo "================================"

npm install --force
node generate-version.js prod && npm run build:$PROFILE
cp -v -r ~/projects/mywira-web/dist/demo2/browser/* /var/www/html/mwp-web/
