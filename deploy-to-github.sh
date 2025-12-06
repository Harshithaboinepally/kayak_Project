#!/bin/bash

# Kayak Project - GitHub Deployment Script
# This script pushes your code to both personal and team repositories

set -e  # Exit on error

echo "🚀 Kayak Project - GitHub Deployment"
echo "======================================"
echo ""

# Check if git is configured
if ! git config user.name > /dev/null 2>&1; then
    echo "⚠️  Git user.name not configured"
    echo "Please run: git config --global user.name 'Your Name'"
    exit 1
fi

if ! git config user.email > /dev/null 2>&1; then
    echo "⚠️  Git user.email not configured"
    echo "Please run: git config --global user.email 'your.email@example.com'"
    exit 1
fi

echo "✅ Git configuration verified"
echo ""

# Show current remotes
echo "📡 Configured remotes:"
git remote -v
echo ""

# Push to personal repository (origin)
echo "📤 Pushing to personal repository (origin)..."
if git push origin main; then
    echo "✅ Successfully pushed to personal repository!"
else
    echo "❌ Failed to push to personal repository"
    echo "Please authenticate with GitHub:"
    echo "  Option 1: Use GitHub CLI: gh auth login"
    echo "  Option 2: Use SSH: git remote set-url origin git@github.com:Manjot0005/jottx.git"
    echo "  Option 3: Use Personal Access Token"
    exit 1
fi

echo ""

# Push to team repository
echo "📤 Pushing to team repository..."
if git push team main; then
    echo "✅ Successfully pushed to team repository!"
else
    echo "⚠️  Failed to push to team repository"
    echo "This might be because:"
    echo "  1. You don't have write access to the team repo"
    echo "  2. Authentication failed"
    echo "  3. Branch protection rules"
    echo ""
    echo "You can manually push later with: git push team main"
fi

echo ""
echo "🎉 Deployment complete!"
echo ""
echo "Your code is now on GitHub:"
echo "  Personal: https://github.com/Manjot0005/jottx"
echo "  Team: https://github.com/aj1575/Kayak_prototype"
echo ""
echo "Next steps:"
echo "  1. Verify the code on GitHub"
echo "  2. Run ./deploy-to-ec2.sh to deploy to AWS"
