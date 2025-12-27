
# -------- Stage 1: Build --------
FROM node:18 AS builder

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

# -------- Stage 2: Production --------
FROM node:18-alpine

WORKDIR /app

COPY --from=builder /app .

CMD ["node", "api/server.js"]
