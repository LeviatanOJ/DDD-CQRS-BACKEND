# Usamos bookworm-slim (bcrypt y libs nativas felices)
FROM node:20-bookworm-slim

WORKDIR /workspace

# 1) Copiamos package.json + lock de la RAÍZ (monorepo)
COPY package*.json ./

# 2) Copiamos package.json del micro para que npm conozca sus deps locales
COPY apps/user-query-service/package*.json ./apps/user-query-service/

# 3) Instalamos deps del monorepo + CLI de Nest
RUN npm ci && npm i -D @nestjs/cli

# 4) Copiamos tsconfigs de la raíz y el código del micro
COPY tsconfig*.json ./
COPY apps/user-query-service ./apps/user-query-service

# 5) Compilamos el micro
WORKDIR /workspace/apps/user-query-service
RUN npx nest build

# 6) Arranque del micro (Kafka consumers de proyección y queries)
CMD ["node", "dist/main.js"]
