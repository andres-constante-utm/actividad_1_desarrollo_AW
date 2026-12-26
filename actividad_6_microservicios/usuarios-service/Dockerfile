# ---------- Etapa 1: compilar el TypeScript ----------
FROM node:24-alpine AS compilar
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# ---------- Etapa 2: imagen final, solo con lo necesario para ejecutar ----------
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=compilar /app/dist ./dist
# Script SQL que crea el esquema y la tabla al arrancar
COPY db ./db
CMD ["node", "dist/main"]
