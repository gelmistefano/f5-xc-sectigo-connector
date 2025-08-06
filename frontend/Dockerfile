FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

RUN npm run build
RUN npm install -g serve

ENV HOST=0.0.0.0
EXPOSE 3000

CMD ["serve", "-s", "build"]