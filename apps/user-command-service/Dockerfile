# Usamos bookworm-slim (glibc); evita problemas de bcrypt en alpine/musl
FROM node:20-bookworm-slim

WORKDIR /workspace

# 1) Copiamos package.json + lock de la RAÍZ (monorepo)
COPY package*.json ./

# 2) Copiamos package.json del micro (para que el resolver conozca el subproyecto)
COPY apps/user-command-service/package*.json ./apps/user-command-service/

# 3) Instalamos TODAS las deps del monorepo (las tuyas están en la raíz)
RUN npm ci && npm i -D @nestjs/cli

# 4) Copiamos tsconfigs de la raíz (si los usas) y el código del micro
COPY tsconfig*.json ./
COPY apps/user-command-service ./apps/user-command-service

# 5) Compilamos el micro (usa el CLI local)
WORKDIR /workspace/apps/user-command-service
RUN npx nest build

# 6) Arranque del micro (Kafka consumer)
CMD ["node", "dist/main.js"]
