FROM node:22.18.0-slim

RUN apt-get update && apt-get install -y \
    curl \
    openssl \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Set workdir
WORKDIR /usr/src/app

# Install dependencies
COPY package*.json ./
RUN npm install --production

# Build source
COPY . .
RUN npm run build

# Expose app port
EXPOSE 3000

# Start app
CMD ["npm", "start"]