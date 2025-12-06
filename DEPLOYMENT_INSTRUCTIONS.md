# 🚀 DEPLOYMENT INSTRUCTIONS

Complete guide to deploy your Kayak application to GitHub and AWS EC2.

---

## 📋 Prerequisites

### For GitHub Deployment
- GitHub account
- Git installed
- GitHub authentication configured

### For AWS EC2 Deployment
- AWS account (Free Tier eligible)
- AWS CLI installed
- AWS credentials configured

---

## 🔐 Step 1: GitHub Authentication

You need to authenticate with GitHub first. Choose one option:

### Option A: GitHub CLI (Recommended)

```bash
# Install GitHub CLI
brew install gh  # macOS
# or download from: https://cli.github.com/

# Authenticate
gh auth login
```

### Option B: SSH Key

```bash
# Generate SSH key
ssh-keygen -t ed25519 -C "your.email@example.com"

# Add to SSH agent
eval "$(ssh-agent -s)"
ssh-add ~/.ssh/id_ed25519

# Copy public key
cat ~/.ssh/id_ed25519.pub
# Add this key to GitHub: Settings → SSH and GPG keys → New SSH key

# Update remote URL
git remote set-url origin git@github.com:Manjot0005/jottx.git
git remote set-url team git@github.com:aj1575/Kayak_prototype.git
```

### Option C: Personal Access Token

```bash
# Create token at: https://github.com/settings/tokens
# Select scopes: repo, workflow

# Update remote URL with token
git remote set-url origin https://YOUR_TOKEN@github.com/Manjot0005/jottx.git
git remote set-url team https://YOUR_TOKEN@github.com/aj1575/Kayak_prototype.git
```

---

## 📤 Step 2: Push to GitHub

### Automatic (Using Script)

```bash
cd /Users/spartan/jottx-kayak
./deploy-to-github.sh
```

### Manual

```bash
# Push to personal repository
git push origin main

# Push to team repository
git push team main
```

**Your code will be pushed to:**
- Personal: https://github.com/Manjot0005/jottx
- Team: https://github.com/aj1575/Kayak_prototype

---

## ☁️ Step 3: Deploy to AWS EC2

### 3.1 Install AWS CLI

**macOS:**
```bash
brew install awscli
```

**Linux:**
```bash
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install
```

**Windows:**
Download from: https://aws.amazon.com/cli/

### 3.2 Configure AWS Credentials

```bash
aws configure
```

You'll need:
- **AWS Access Key ID**: Get from AWS Console → IAM → Users → Security credentials
- **AWS Secret Access Key**: From same location
- **Default region**: `us-east-1` (or your preferred region)
- **Default output format**: `json`

### 3.3 Run Deployment Script

```bash
cd /Users/spartan/jottx-kayak
./deploy-to-ec2.sh
```

This script will:
1. ✅ Create SSH key pair (`kayak-key.pem`)
2. ✅ Create security group with required ports
3. ✅ Launch t2.micro EC2 instance (Free Tier)
4. ✅ Install Docker and Docker Compose
5. ✅ Clone your repository
6. ✅ Start all services
7. ✅ Provide access URLs

**Estimated time:** 10-15 minutes

---

## 🌐 Step 4: Access Your Application

After deployment completes, you'll see:

```
🎉 Deployment Complete!

🌐 Your application is now live:
  Admin Dashboard: http://YOUR_IP:3000
  Traveler Portal: http://YOUR_IP:3001
  Backend API: http://YOUR_IP:5001
```

### Test Your Deployment

1. **Admin Dashboard**: http://YOUR_IP:3000
   - Login: admin@kayak.com / Admin@123
   - Check dashboard, listings, analytics

2. **Traveler Portal**: http://YOUR_IP:3001
   - Register new user or login
   - Search flights/hotels/cars
   - Make a booking

3. **Backend API**: http://YOUR_IP:5001/api/health
   - Should return: `{"status":"healthy"}`

---

## 🔧 Management Commands

### SSH into EC2 Instance

```bash
ssh -i kayak-key.pem ec2-user@YOUR_IP
```

### View Application Logs

```bash
ssh -i kayak-key.pem ec2-user@YOUR_IP
cd kayak
docker-compose logs -f
```

### Restart Services

```bash
ssh -i kayak-key.pem ec2-user@YOUR_IP
cd kayak
docker-compose restart
```

### Stop Services

```bash
ssh -i kayak-key.pem ec2-user@YOUR_IP
cd kayak
docker-compose down
```

### Update Application

```bash
ssh -i kayak-key.pem ec2-user@YOUR_IP
cd kayak
git pull origin main
docker-compose up -d --build
```

---

## 💰 AWS Free Tier Limits

Your deployment uses:
- ✅ **EC2 t2.micro**: 750 hours/month (Free for 12 months)
- ✅ **EBS Storage**: 30 GB (Free for 12 months)
- ✅ **Data Transfer**: 15 GB/month outbound (Free for 12 months)

**Monitor usage:** https://console.aws.amazon.com/billing/

---

## 🛠️ Troubleshooting

### Issue: GitHub Push Failed (403 Error)

**Solution:** Authenticate with GitHub (see Step 1)

### Issue: AWS CLI Not Found

**Solution:** Install AWS CLI (see Step 3.1)

### Issue: AWS Credentials Not Configured

**Solution:** Run `aws configure` (see Step 3.2)

### Issue: EC2 Instance Not Accessible

**Check:**
1. Security group allows ports 22, 80, 3000, 3001, 5001
2. Instance is running: `aws ec2 describe-instances --instance-ids YOUR_INSTANCE_ID`
3. SSH key permissions: `chmod 400 kayak-key.pem`

### Issue: Docker Services Not Starting

**Solution:**
```bash
ssh -i kayak-key.pem ec2-user@YOUR_IP
cd kayak
docker-compose logs
# Fix any errors shown
docker-compose up -d --build
```

### Issue: Out of Memory on EC2

**Solution:** t2.micro has limited RAM. Consider:
1. Reduce number of services
2. Upgrade to t2.small (not free tier)
3. Add swap space:
```bash
sudo dd if=/dev/zero of=/swapfile bs=1M count=2048
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
```

---

## 📊 Monitoring

### Check Service Status

```bash
ssh -i kayak-key.pem ec2-user@YOUR_IP
cd kayak
docker-compose ps
```

### Check Resource Usage

```bash
ssh -i kayak-key.pem ec2-user@YOUR_IP
top  # CPU and memory
df -h  # Disk space
docker stats  # Container stats
```

### Check Logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend
docker-compose logs -f mysql
```

---

## 🔒 Security Best Practices

### 1. Change Default Passwords

```bash
# Update .env file on EC2
ssh -i kayak-key.pem ec2-user@YOUR_IP
cd kayak
nano .env
# Change MYSQL_ROOT_PASSWORD and MYSQL_PASSWORD
docker-compose up -d --build
```

### 2. Restrict SSH Access

```bash
# Update security group to allow SSH only from your IP
aws ec2 authorize-security-group-ingress \
  --group-name kayak-sg \
  --protocol tcp \
  --port 22 \
  --cidr YOUR_IP/32
```

### 3. Setup SSL/HTTPS

```bash
ssh -i kayak-key.pem ec2-user@YOUR_IP
sudo yum install certbot python3-certbot-nginx -y
# Follow certbot instructions
```

---

## 📈 Scaling (Future)

When you outgrow Free Tier:

### Option 1: Upgrade Instance
```bash
# Stop instance
aws ec2 stop-instances --instance-ids YOUR_INSTANCE_ID

# Change instance type
aws ec2 modify-instance-attribute \
  --instance-id YOUR_INSTANCE_ID \
  --instance-type t2.small

# Start instance
aws ec2 start-instances --instance-ids YOUR_INSTANCE_ID
```

### Option 2: Load Balancer + Auto Scaling
- Use Application Load Balancer
- Create Auto Scaling Group
- Multiple EC2 instances

### Option 3: Kubernetes (EKS)
- Deploy to Amazon EKS
- Use provided k8s manifests
- Auto-scaling and high availability

---

## 🎯 Quick Reference

### Important Files
- `deploy-to-github.sh` - GitHub deployment script
- `deploy-to-ec2.sh` - AWS EC2 deployment script
- `kayak-key.pem` - SSH private key (keep secure!)
- `docker-compose.yml` - Service configuration
- `.env` - Environment variables

### Important URLs
- **GitHub Personal**: https://github.com/Manjot0005/jottx
- **GitHub Team**: https://github.com/aj1575/Kayak_prototype
- **AWS Console**: https://console.aws.amazon.com/
- **AWS Billing**: https://console.aws.amazon.com/billing/

### Important Commands
```bash
# Deploy to GitHub
./deploy-to-github.sh

# Deploy to EC2
./deploy-to-ec2.sh

# SSH to EC2
ssh -i kayak-key.pem ec2-user@YOUR_IP

# View logs
docker-compose logs -f

# Restart services
docker-compose restart

# Update code
git pull && docker-compose up -d --build
```

---

## ✅ Deployment Checklist

- [ ] GitHub authentication configured
- [ ] Code pushed to personal repository
- [ ] Code pushed to team repository
- [ ] AWS CLI installed
- [ ] AWS credentials configured
- [ ] EC2 instance launched
- [ ] Services running on EC2
- [ ] Admin dashboard accessible
- [ ] Traveler portal accessible
- [ ] Backend API responding
- [ ] Test booking completed
- [ ] Monitoring setup
- [ ] Backups configured

---

## 🆘 Support

If you encounter issues:

1. Check logs: `docker-compose logs -f`
2. Verify services: `docker-compose ps`
3. Check AWS console: https://console.aws.amazon.com/ec2/
4. Review security groups and network settings
5. Check AWS Free Tier usage

---

**🎉 You're ready to deploy! Follow the steps above and your application will be live on AWS! 🎉**
