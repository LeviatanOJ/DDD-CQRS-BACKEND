# Imagen base consistente con tus otros servicios (node 20 + Debian slim)
FROM node:20-bookworm-slim

WORKDIR /workspace

# 1) Copiamos package.json + lock de la RAÍZ (monorepo)
COPY package*.json ./

# 2) Copiamos package.json del micro para que npm conozca sus deps locales
COPY apps/api-gateway/package*.json ./apps/api-gateway/

# 3) Instalamos deps del monorepo + CLI de Nest
RUN npm ci && npm i -D @nestjs/cli

# 4) Copiamos tsconfigs de la raíz y el código del micro
COPY tsconfig*.json ./
COPY apps/api-gateway ./apps/api-gateway

# 5) Compilamos el micro
WORKDIR /workspace/apps/api-gateway
RUN npx nest build

# 6) Arranque del micro (solo HTTP; Kafka lo maneja el cliente interno)
ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "dist/main.js"]
