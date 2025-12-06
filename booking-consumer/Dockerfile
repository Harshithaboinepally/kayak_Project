FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install --production

# Copy application code
COPY . .

# Expose port (if needed for health checks)
EXPOSE 3002

# Start the consumer service
CMD ["npm", "start"]
