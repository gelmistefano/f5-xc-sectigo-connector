FROM node:22.18.0-slim

# Set workdir
WORKDIR /usr/src/app

# Install dependencies
COPY package*.json ./
RUN npm install --production

# Build source
COPY . .
RUN npm run build

# Start app
CMD ["npm", "start"]