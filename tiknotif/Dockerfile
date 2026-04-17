FROM node:20-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server.js emailService.js eureka-register.js ./
EXPOSE 8090
CMD ["node", "server.js"]
