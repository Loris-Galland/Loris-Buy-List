FROM node:20-alpine

WORKDIR /app

# Install dependencies before copying source for better layer caching
COPY package*.json ./
RUN npm ci

COPY . .

# Metro bundler (web mode)
EXPOSE 8081

# File watching: polling is required inside Docker on most hosts
ENV WATCHPACK_POLLING=true
ENV CHOKIDAR_USEPOLLING=true

CMD ["npx", "expo", "start", "--web", "--port", "8081", "--host", "0.0.0.0"]
