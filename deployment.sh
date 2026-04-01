#!/bin/bash

BRANCH="main"

# Set build profile to LTAT (fixed for this script)
PROFILE="ltat"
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
