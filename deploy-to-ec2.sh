#!/bin/bash

# Kayak Project - AWS EC2 Deployment Script
# This script helps you deploy to AWS EC2 (Free Tier)

set -e

echo "🚀 Kayak Project - AWS EC2 Deployment"
echo "======================================"
echo ""

# Check if AWS CLI is installed
if ! command -v aws &> /dev/null; then
    echo "⚠️  AWS CLI not found. Installing..."
    echo "Please visit: https://aws.amazon.com/cli/"
    echo "Or run: brew install awscli (on macOS)"
    exit 1
fi

echo "✅ AWS CLI found"
echo ""

# Check AWS configuration
if ! aws sts get-caller-identity &> /dev/null; then
    echo "⚠️  AWS not configured. Please run:"
    echo "  aws configure"
    echo ""
    echo "You'll need:"
    echo "  - AWS Access Key ID"
    echo "  - AWS Secret Access Key"
    echo "  - Default region (e.g., us-east-1)"
    exit 1
fi

echo "✅ AWS credentials configured"
echo ""

# Variables
KEY_NAME="kayak-key"
SECURITY_GROUP="kayak-sg"
INSTANCE_TYPE="t2.micro"  # Free tier eligible
AMI_ID="ami-0c55b159cbfafe1f0"  # Amazon Linux 2 (update based on region)
REGION="us-east-1"

echo "📋 Deployment Configuration:"
echo "  Instance Type: $INSTANCE_TYPE (Free Tier)"
echo "  Region: $REGION"
echo "  Key Name: $KEY_NAME"
echo ""

# Create key pair if doesn't exist
if ! aws ec2 describe-key-pairs --key-names $KEY_NAME --region $REGION &> /dev/null; then
    echo "🔑 Creating SSH key pair..."
    aws ec2 create-key-pair \
        --key-name $KEY_NAME \
        --region $REGION \
        --query 'KeyMaterial' \
        --output text > ${KEY_NAME}.pem
    chmod 400 ${KEY_NAME}.pem
    echo "✅ Key pair created: ${KEY_NAME}.pem"
else
    echo "✅ Key pair already exists"
fi

echo ""

# Create security group if doesn't exist
if ! aws ec2 describe-security-groups --group-names $SECURITY_GROUP --region $REGION &> /dev/null; then
    echo "🔒 Creating security group..."
    SG_ID=$(aws ec2 create-security-group \
        --group-name $SECURITY_GROUP \
        --description "Kayak application security group" \
        --region $REGION \
        --query 'GroupId' \
        --output text)
    
    # Add rules
    aws ec2 authorize-security-group-ingress \
        --group-id $SG_ID \
        --protocol tcp \
        --port 22 \
        --cidr 0.0.0.0/0 \
        --region $REGION  # SSH
    
    aws ec2 authorize-security-group-ingress \
        --group-id $SG_ID \
        --protocol tcp \
        --port 80 \
        --cidr 0.0.0.0/0 \
        --region $REGION  # HTTP
    
    aws ec2 authorize-security-group-ingress \
        --group-id $SG_ID \
        --protocol tcp \
        --port 443 \
        --cidr 0.0.0.0/0 \
        --region $REGION  # HTTPS
    
    aws ec2 authorize-security-group-ingress \
        --group-id $SG_ID \
        --protocol tcp \
        --port 3000 \
        --cidr 0.0.0.0/0 \
        --region $REGION  # Admin Frontend
    
    aws ec2 authorize-security-group-ingress \
        --group-id $SG_ID \
        --protocol tcp \
        --port 3001 \
        --cidr 0.0.0.0/0 \
        --region $REGION  # Traveler Frontend
    
    aws ec2 authorize-security-group-ingress \
        --group-id $SG_ID \
        --protocol tcp \
        --port 5001 \
        --cidr 0.0.0.0/0 \
        --region $REGION  # Backend API
    
    echo "✅ Security group created: $SG_ID"
else
    SG_ID=$(aws ec2 describe-security-groups \
        --group-names $SECURITY_GROUP \
        --region $REGION \
        --query 'SecurityGroups[0].GroupId' \
        --output text)
    echo "✅ Security group already exists: $SG_ID"
fi

echo ""

# Launch EC2 instance
echo "🚀 Launching EC2 instance..."
INSTANCE_ID=$(aws ec2 run-instances \
    --image-id $AMI_ID \
    --instance-type $INSTANCE_TYPE \
    --key-name $KEY_NAME \
    --security-group-ids $SG_ID \
    --region $REGION \
    --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=Kayak-App}]' \
    --query 'Instances[0].InstanceId' \
    --output text)

echo "✅ Instance launched: $INSTANCE_ID"
echo "⏳ Waiting for instance to be running..."

aws ec2 wait instance-running --instance-ids $INSTANCE_ID --region $REGION

# Get public IP
PUBLIC_IP=$(aws ec2 describe-instances \
    --instance-ids $INSTANCE_ID \
    --region $REGION \
    --query 'Reservations[0].Instances[0].PublicIpAddress' \
    --output text)

echo "✅ Instance is running!"
echo ""
echo "📍 Instance Details:"
echo "  Instance ID: $INSTANCE_ID"
echo "  Public IP: $PUBLIC_IP"
echo "  SSH Key: ${KEY_NAME}.pem"
echo ""

# Create deployment script for EC2
cat > setup-ec2.sh << 'EOF'
#!/bin/bash
# EC2 Setup Script - Run this on the EC2 instance

set -e

echo "🔧 Setting up Kayak application on EC2..."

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

# Install Git
sudo yum install git -y

# Clone repository
cd /home/ec2-user
git clone https://github.com/Manjot0005/jottx.git kayak
cd kayak

# Create .env file
cat > .env << 'ENVEOF'
MYSQL_ROOT_PASSWORD=root_pass_2024
MYSQL_PASSWORD=kayak_pass_2024
NODE_ENV=production
ENVEOF

# Start services
docker-compose up -d --build

echo "✅ Kayak application deployed!"
echo ""
echo "🌐 Access your application:"
echo "  Admin: http://$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4):3000"
echo "  Traveler: http://$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4):3001"
echo "  Backend API: http://$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4):5001"
EOF

chmod +x setup-ec2.sh

echo "📤 Copying setup script to EC2..."
scp -i ${KEY_NAME}.pem -o StrictHostKeyChecking=no setup-ec2.sh ec2-user@${PUBLIC_IP}:~/

echo "🔌 Connecting to EC2 and running setup..."
ssh -i ${KEY_NAME}.pem -o StrictHostKeyChecking=no ec2-user@${PUBLIC_IP} 'bash ~/setup-ec2.sh'

echo ""
echo "🎉 Deployment Complete!"
echo ""
echo "🌐 Your application is now live:"
echo "  Admin Dashboard: http://${PUBLIC_IP}:3000"
echo "  Traveler Portal: http://${PUBLIC_IP}:3001"
echo "  Backend API: http://${PUBLIC_IP}:5001"
echo ""
echo "📝 To SSH into your instance:"
echo "  ssh -i ${KEY_NAME}.pem ec2-user@${PUBLIC_IP}"
echo ""
echo "📊 To view logs:"
echo "  ssh -i ${KEY_NAME}.pem ec2-user@${PUBLIC_IP}"
echo "  cd kayak"
echo "  docker-compose logs -f"
echo ""
echo "⚠️  Important: This is using AWS Free Tier"
echo "   Monitor your usage at: https://console.aws.amazon.com/billing/"
