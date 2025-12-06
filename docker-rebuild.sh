#!/bin/bash

echo "🚀 Rebuilding Kayak Docker Containers..."
echo "=========================================="

# Stop and remove existing containers
echo "📦 Stopping existing containers..."
docker-compose down -v

# Remove old images
echo "🗑️  Removing old images..."
docker rmi kayak-backend kayak-admin-frontend kayak-traveler-frontend 2>/dev/null || true

# Build new images
echo "🔨 Building new images..."
docker-compose build --no-cache

# Start containers
echo "▶️  Starting containers..."
docker-compose up -d

# Wait for services to be healthy
echo "⏳ Waiting for services to be ready..."
sleep 10

# Check status
echo ""
echo "📊 Container Status:"
docker-compose ps

echo ""
echo "🔍 Checking service health..."
echo ""

# Check MySQL
echo -n "MySQL Database: "
docker-compose exec -T mysql mysqladmin ping -h localhost -u kayak_user -pkayak_pass_2024 2>/dev/null && echo "✅ Running" || echo "❌ Not Ready"

# Check Backend
echo -n "Backend API: "
curl -s http://localhost:5001/api/admin/auth/check > /dev/null 2>&1 && echo "✅ Running" || echo "⚠️  Starting..."

# Check Admin Frontend
echo -n "Admin Frontend: "
curl -s http://localhost:3000 > /dev/null 2>&1 && echo "✅ Running" || echo "⚠️  Starting..."

# Check Traveler Frontend
echo -n "Traveler Frontend: "
curl -s http://localhost:3001 > /dev/null 2>&1 && echo "✅ Running" || echo "⚠️  Starting..."

echo ""
echo "=========================================="
echo "✅ Docker rebuild complete!"
echo ""
echo "🌐 Access your applications:"
echo "   Admin Panel:    http://localhost:3000"
echo "   Traveler Site:  http://localhost:3001"
echo "   Backend API:    http://localhost:5001"
echo ""
echo "📝 Useful commands:"
echo "   View logs:      docker-compose logs -f"
echo "   Stop all:       docker-compose down"
echo "   Restart:        docker-compose restart"
echo ""
