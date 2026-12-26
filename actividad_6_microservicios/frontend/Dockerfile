# ---------- Etapa 1: compilar Angular ----------
FROM node:24-alpine AS compilar
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# ---------- Etapa 2: servir los archivos estáticos con nginx ----------
FROM nginx:alpine
COPY --from=compilar /app/dist/frontend/browser /usr/share/nginx/html
