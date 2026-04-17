# Build workspace Next.js depuis la racine npm (Tailwind hoisted).
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY Front/package.json ./Front/
RUN npm ci
COPY Front ./Front
ENV NODE_ENV=production
ENV API_PROXY_TARGET=http://gateway:8888
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV API_PROXY_TARGET=http://gateway:8888
COPY --from=build /app/package.json /app/package-lock.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/Front ./Front
EXPOSE 3000
CMD ["npm", "run", "start", "-w", "Front"]
