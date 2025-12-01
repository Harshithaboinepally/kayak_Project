# 🐳 DOCKER & AWS DEPLOYMENT GUIDE

**Date:** December 1, 2025  
**Application:** Kayak Travel Booking System  
**Deployment:** Docker → AWS (Free Tier)

---

## 📋 Table of Contents

1. [Current Docker Setup](#current-docker-setup)
2. [Docker Optimization](#docker-optimization)
3. [AWS Free Tier Deployment](#aws-free-tier-deployment)
4. [Kubernetes Setup (Optional)](#kubernetes-setup)
5. [CI/CD Pipeline](#cicd-pipeline)

---

## 🐳 Current Docker Setup

### Existing Services

Your `docker-compose.yml` already includes:

```yaml
services:
  mysql:
    image: mysql:8.0
    container_name: kayak-mysql
    ports:
      - "3306:3306"
    environment:
      MYSQL_ROOT_PASSWORD: root_pass_2024
      MYSQL_DATABASE: kayak_db
      MYSQL_USER: kayak_user
      MYSQL_PASSWORD: kayak_pass_2024

  redis:
    image: redis:7-alpine
    container_name: kayak-redis
    ports:
      - "6379:6379"

  zookeeper:
    image: confluentinc/cp-zookeeper:latest
    container_name: kayak-zookeeper
    ports:
      - "2181:2181"
    environment:
      ZOOKEEPER_CLIENT_PORT: 2181

  kafka:
    image: confluentinc/cp-kafka:latest
    container_name: kayak-kafka
    ports:
      - "9092:9092"
    depends_on:
      - zookeeper
    environment:
      KAFKA_BROKER_ID: 1
      KAFKA_ZOOKEEPER_CONNECT: zookeeper:2181
      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://localhost:9092
      KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: 1

  backend:
    build: ./backend
    container_name: kayak-backend
    ports:
      - "5001:5001"
    depends_on:
      - mysql
      - redis
      - kafka
    environment:
      NODE_ENV: production
      PORT: 5001
      DB_HOST: mysql
      DB_USER: kayak_user
      DB_PASSWORD: kayak_pass_2024
      DB_NAME: kayak_db
      REDIS_HOST: redis
      REDIS_PORT: 6379
      KAFKA_BROKER: kafka:9092

  admin-frontend:
    build: ./frontend
    container_name: kayak-admin-frontend
    ports:
      - "3000:80"
    depends_on:
      - backend

  traveler-frontend:
    build: ./traveler-frontend
    container_name: kayak-traveler-frontend
    ports:
      - "3001:80"
    depends_on:
      - backend
```

---

## 🔧 Docker Optimization

### 1. Create Production Dockerfiles

#### Backend Dockerfile
Create `/Users/spartan/jottx-kayak/backend/Dockerfile`:

```dockerfile
# Multi-stage build for smaller image
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy source code
COPY . .

# Production stage
FROM node:18-alpine

WORKDIR /app

# Copy from builder
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app .

# Expose port
EXPOSE 5001

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s \
  CMD node -e "require('http').get('http://localhost:5001/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start application
CMD ["node", "src/server.js"]
```

#### Frontend Dockerfile (Admin)
Create `/Users/spartan/jottx-kayak/frontend/Dockerfile`:

```dockerfile
# Build stage
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Build for production
RUN npm run build

# Production stage with nginx
FROM nginx:alpine

# Copy built files
COPY --from=builder /app/build /usr/share/nginx/html

# Copy nginx config
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port
EXPOSE 80

# Health check
HEALTHCHECK --interval=30s --timeout=3s \
  CMD wget --quiet --tries=1 --spider http://localhost/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
```

#### Traveler Frontend Dockerfile
Create `/Users/spartan/jottx-kayak/traveler-frontend/Dockerfile`:

```dockerfile
# Same as admin frontend
FROM node:18-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:alpine

COPY --from=builder /app/build /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s \
  CMD wget --quiet --tries=1 --spider http://localhost/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
```

### 2. Nginx Configuration

Create `/Users/spartan/jottx-kayak/frontend/nginx.conf`:

```nginx
server {
    listen 80;
    server_name localhost;
    root /usr/share/nginx/html;
    index index.html;

    # Gzip compression
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;

    # Cache static assets
    location /static/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # SPA routing
    location / {
        try_files $uri $uri/ /index.html;
    }

    # API proxy (if needed)
    location /api/ {
        proxy_pass http://backend:5001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### 3. Docker Compose for Production

Create `/Users/spartan/jottx-kayak/docker-compose.prod.yml`:

```yaml
version: '3.8'

services:
  mysql:
    image: mysql:8.0
    container_name: kayak-mysql
    restart: always
    volumes:
      - mysql_data:/var/lib/mysql
    environment:
      MYSQL_ROOT_PASSWORD: ${MYSQL_ROOT_PASSWORD}
      MYSQL_DATABASE: kayak_db
      MYSQL_USER: kayak_user
      MYSQL_PASSWORD: ${MYSQL_PASSWORD}
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    container_name: kayak-redis
    restart: always
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 3s
      retries: 5

  zookeeper:
    image: confluentinc/cp-zookeeper:latest
    container_name: kayak-zookeeper
    restart: always
    environment:
      ZOOKEEPER_CLIENT_PORT: 2181
      ZOOKEEPER_TICK_TIME: 2000
    healthcheck:
      test: ["CMD", "nc", "-z", "localhost", "2181"]
      interval: 10s
      timeout: 3s
      retries: 5

  kafka:
    image: confluentinc/cp-kafka:latest
    container_name: kayak-kafka
    restart: always
    depends_on:
      zookeeper:
        condition: service_healthy
    environment:
      KAFKA_BROKER_ID: 1
      KAFKA_ZOOKEEPER_CONNECT: zookeeper:2181
      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://kafka:9092
      KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: 1
    healthcheck:
      test: ["CMD", "kafka-broker-api-versions", "--bootstrap-server=localhost:9092"]
      interval: 10s
      timeout: 10s
      retries: 5

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: kayak-backend
    restart: always
    depends_on:
      mysql:
        condition: service_healthy
      redis:
        condition: service_healthy
      kafka:
        condition: service_healthy
    environment:
      NODE_ENV: production
      PORT: 5001
      DB_HOST: mysql
      DB_USER: kayak_user
      DB_PASSWORD: ${MYSQL_PASSWORD}
      DB_NAME: kayak_db
      REDIS_HOST: redis
      REDIS_PORT: 6379
      KAFKA_BROKER: kafka:9092
    healthcheck:
      test: ["CMD", "wget", "--quiet", "--tries=1", "--spider", "http://localhost:5001/health"]
      interval: 30s
      timeout: 10s
      retries: 3

  admin-frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    container_name: kayak-admin-frontend
    restart: always
    depends_on:
      backend:
        condition: service_healthy
    ports:
      - "3000:80"

  traveler-frontend:
    build:
      context: ./traveler-frontend
      dockerfile: Dockerfile
    container_name: kayak-traveler-frontend
    restart: always
    depends_on:
      backend:
        condition: service_healthy
    ports:
      - "3001:80"

  nginx:
    image: nginx:alpine
    container_name: kayak-nginx
    restart: always
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf:ro
      - ./nginx/ssl:/etc/nginx/ssl:ro
    depends_on:
      - admin-frontend
      - traveler-frontend
      - backend

volumes:
  mysql_data:
  redis_data:

networks:
  default:
    name: kayak-network
```

---

## ☁️ AWS Free Tier Deployment

### Option 1: AWS EC2 (Recommended for Free Tier)

#### Step 1: Launch EC2 Instance

```bash
# Instance Type: t2.micro (Free Tier)
# AMI: Amazon Linux 2023
# Storage: 30GB (Free Tier limit)
# Security Group: Allow ports 22, 80, 443, 3000, 3001, 5001
```

#### Step 2: Connect and Setup

```bash
# SSH into instance
ssh -i your-key.pem ec2-user@your-ec2-ip

# Update system
sudo yum update -y

# Install Docker
sudo yum install docker -y
sudo systemctl start docker
sudo systemctl enable docker
sudo usermod -aG docker ec2-user

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Verify
docker --version
docker-compose --version
```

#### Step 3: Deploy Application

```bash
# Clone repository
git clone https://github.com/your-repo/jottx-kayak.git
cd jottx-kayak

# Create .env file
cat > .env << EOF
MYSQL_ROOT_PASSWORD=your_secure_password
MYSQL_PASSWORD=your_secure_password
NODE_ENV=production
EOF

# Build and start
docker-compose -f docker-compose.prod.yml up -d --build

# Check status
docker-compose -f docker-compose.prod.yml ps

# View logs
docker-compose -f docker-compose.prod.yml logs -f
```

#### Step 4: Setup Domain (Optional)

```bash
# Install Certbot for SSL
sudo yum install certbot python3-certbot-nginx -y

# Get SSL certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

### Option 2: AWS Lightsail (Simpler, Still Free Tier)

```bash
# 1. Create Lightsail instance
#    - Choose OS: Amazon Linux 2023
#    - Plan: $3.50/month (512MB RAM) - First month free
#    - Enable ports: 22, 80, 443, 3000, 3001, 5001

# 2. Connect via SSH and follow EC2 steps above
```

### Option 3: AWS ECS Fargate (Container-native)

#### Create ECS Cluster

```bash
# Install AWS CLI
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install

# Configure AWS CLI
aws configure

# Create ECS cluster
aws ecs create-cluster --cluster-name kayak-cluster --region us-east-1
```

#### Push Images to ECR

```bash
# Create ECR repositories
aws ecr create-repository --repository-name kayak-backend
aws ecr create-repository --repository-name kayak-admin-frontend
aws ecr create-repository --repository-name kayak-traveler-frontend

# Login to ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com

# Build and push
docker build -t kayak-backend ./backend
docker tag kayak-backend:latest YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/kayak-backend:latest
docker push YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/kayak-backend:latest

# Repeat for frontends
```

---

## ☸️ Kubernetes Setup (Optional)

### Local Kubernetes (Minikube)

```bash
# Install Minikube
curl -LO https://storage.googleapis.com/minikube/releases/latest/minikube-linux-amd64
sudo install minikube-linux-amd64 /usr/local/bin/minikube

# Start cluster
minikube start --driver=docker

# Deploy application
kubectl apply -f k8s/
```

### Kubernetes Manifests

Create `/Users/spartan/jottx-kayak/k8s/deployment.yaml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: kayak-backend
spec:
  replicas: 2
  selector:
    matchLabels:
      app: kayak-backend
  template:
    metadata:
      labels:
        app: kayak-backend
    spec:
      containers:
      - name: backend
        image: kayak-backend:latest
        ports:
        - containerPort: 5001
        env:
        - name: DB_HOST
          value: "mysql-service"
        - name: REDIS_HOST
          value: "redis-service"
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
---
apiVersion: v1
kind: Service
metadata:
  name: kayak-backend-service
spec:
  selector:
    app: kayak-backend
  ports:
  - port: 5001
    targetPort: 5001
  type: LoadBalancer
```

---

## 🚀 CI/CD Pipeline

### GitHub Actions

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to AWS

on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v2
    
    - name: Configure AWS credentials
      uses: aws-actions/configure-aws-credentials@v1
      with:
        aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
        aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
        aws-region: us-east-1
    
    - name: Login to Amazon ECR
      id: login-ecr
      uses: aws-actions/amazon-ecr-login@v1
    
    - name: Build and push images
      env:
        ECR_REGISTRY: ${{ steps.login-ecr.outputs.registry }}
      run: |
        docker build -t $ECR_REGISTRY/kayak-backend:latest ./backend
        docker push $ECR_REGISTRY/kayak-backend:latest
    
    - name: Deploy to EC2
      uses: appleboy/ssh-action@master
      with:
        host: ${{ secrets.EC2_HOST }}
        username: ec2-user
        key: ${{ secrets.EC2_SSH_KEY }}
        script: |
          cd /home/ec2-user/jottx-kayak
          git pull
          docker-compose -f docker-compose.prod.yml up -d --build
```

---

## 💰 AWS Free Tier Limits

```
✅ EC2: 750 hours/month of t2.micro
✅ RDS: 750 hours/month of db.t2.micro (20GB storage)
✅ S3: 5GB storage, 20,000 GET requests
✅ CloudFront: 50GB data transfer out
✅ Route 53: Hosted zone ($0.50/month)
✅ ELB: 750 hours/month
✅ ECS: Free (pay for EC2/Fargate)
```

---

## 📊 Cost Estimation (Beyond Free Tier)

```
EC2 t2.micro: $8.50/month
RDS db.t2.micro: $15/month
S3: ~$1/month
Total: ~$25/month
```

---

## ✅ Deployment Checklist

- [ ] Create Dockerfiles for all services
- [ ] Test locally with `docker-compose up`
- [ ] Create AWS account
- [ ] Launch EC2 instance (t2.micro)
- [ ] Configure security groups
- [ ] Install Docker on EC2
- [ ] Clone repository to EC2
- [ ] Create .env file with secrets
- [ ] Run `docker-compose up -d`
- [ ] Configure domain (optional)
- [ ] Setup SSL with Certbot
- [ ] Configure monitoring
- [ ] Setup backups for MySQL

---

**🎉 READY FOR DEPLOYMENT! 🎉**
