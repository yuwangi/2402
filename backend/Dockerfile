FROM node:20-slim

WORKDIR /app

# Install openssl and netcat for prisma/waiting
RUN apt-get update && apt-get install -y openssl netcat-openbsd && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm config set registry https://registry.npmmirror.com
RUN npm ci

COPY . .

# Generate Prisma client
RUN npx prisma generate

RUN chmod +x start.sh

EXPOSE 8402

CMD ["./start.sh"]
