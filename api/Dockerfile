# -------- Stage 1: Build --------
FROM node:18 AS builder

WORKDIR /app

COPY package*.json ./
RUN npm install
USER root

COPY . .       

# -------- Stage 2: Production --------
FROM node:18-alpine

WORKDIR /app

COPY --from=builder /app .

EXPOSE 3000
USER root

CMD ["node", "server.js"]  
