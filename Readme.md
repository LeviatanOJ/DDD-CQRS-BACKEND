# Prueba Técnica — DDD + CQRS + Kafka (Monorepo NestJS + Docker)

Este README explica **cómo correr todo el sistema** (infra + microservicios + API Gateway), qué variables necesitas y **cómo probarlo** con `curl` o Postman. Está pensado para **copiar/pegar** tal cual en `README.md`.

---

## Requisitos

- **Docker** y **Docker Compose** instalados.
- **Node.js 20** y **npm** (solo si vas a ejecutar localmente fuera de Docker).
- Puertos libres:
  - `9092` (Kafka interno en la red de Docker)
  - `9094` (Kafka externo opcional)
  - `8080` (Kafka UI)
  - `3000` (API Gateway)
  - `5433` (Postgres write – host)
  - `5434` (Postgres read – host)

---

## Estructura (resumen)

```
.
├─ apps/
│  ├─ user-command-service/
│  │  ├─ Dockerfile
│  │  └─ .env
│  ├─ user-query-service/
│  │  ├─ Dockerfile
│  │  └─ .env
│  └─ api-gateway/
│     ├─ Dockerfile
│     └─ .env
├─ docker-compose.yml
├─ package.json
└─ tsconfig*.json
```

---

## Variables de entorno

### `apps/api-gateway/.env`

```
PORT=3000
KAFKA_BROKER_URLS=kafka:9092
QUERY_REQUEST_TIMEOUT_MS=5000
REPLY_TOPIC=gateway.replies
REPLY_PARTITION=0
REQUEST_TIMEOUT_MS=8000
TOPIC_CMD_CREATE=user.command.create
TOPIC_CMD_UPDATE=user.command.update
TOPIC_CMD_DELETE=user.command.delete
TOPIC_QRY_GETBYID=user.query.getById
TOPIC_QRY_GETALL=user.query.getAll
```

> Los `.env` de `user-command-service` y `user-query-service` ya deben apuntar a `kafka:9092` y a sus Postgres (write/read) definidos en el `docker-compose.yml`.

---

## Instalación (si vas a compilar localmente)

En la **raíz del monorepo**:

```bash
npm ci
```

> No es obligatorio si vas a construir todo con Docker (los Dockerfiles ya hacen `npm ci` dentro del contenedor).

---

## Levantar **solo la infraestructura** (Kafka + UI + Postgres)

```bash
docker compose up -d kafka kafka-ui postgres_write postgres_read
```

Verifica:

- Kafka UI: http://localhost:8080 (cluster `local`)
- Postgres (write): host `localhost:5433`
- Postgres (read): host `localhost:5434`

---

## Construir y levantar **todos los servicios**

```bash
# Construir imágenes
docker compose build

# Levantar todo
docker compose up -d
```

Servicios relevantes:

- **api-gateway-service** → HTTP en `http://localhost:3000`
- **user-command-service** → Consumers de comandos, escribe en **write DB**, emite **eventos**
- **user-query-service** → Proyecciones + consultas sobre **read DB**
- **kafka-ui** → UI en `http://localhost:8080`

---

### Health

```bash
curl -s http://localhost:3000/health | jq
```

### Crear usuario (Command → 202 Accepted)

```bash
curl -s -X POST http://localhost:3000/users   -H "Content-Type: application/json"   -d '{"email":"alice@example.com","name":"Alice","password":"secret123"}' | jq
```

### Listar (Query → request–reply)

```bash
curl -s "http://localhost:3000/users?page=1&pageSize=10&includeDeleted=false" | jq
```

Copia un `id` real del resultado para las pruebas siguientes:

```bash
export USER_ID="4d4b79d9-3b56-43c4-a56f-62e04fd85b53"
```

### Obtener por ID (Query)

```bash
curl -s http://localhost:3000/users/$USER_ID | jq
```

### Actualizar (Command → 202 Accepted)

```bash
curl -s -X PATCH http://localhost:3000/users/$USER_ID   -H "Content-Type: application/json"   -d '{"name":"Alice Updated2","status":"ACTIVE"}' | jq
```

### Eliminar (Command → 202 Accepted)

```bash
curl -s -X DELETE http://localhost:3000/users/$USER_ID | jq
```

> Por defecto, `GET /users` **no** devuelve eliminados. Para incluirlos: `?includeDeleted=true`.

---

## Probar con Postman

1. Importa la colección `DDD-CQRS API Gateway.postman_collection.json` (si no la tienes, crea requests con las URLs anteriores).
2. Variables de la colección:
   - `base_url = http://localhost:3000`
   - `user_id = <UUID real>` (ponerlo en **Current Value**).
3. Requests:
   - **Health**: `GET {{base_url}}/health`
   - **Create**: `POST {{base_url}}/users` (body JSON con `email`, `name`, `password`)
   - **GetAll**: `GET {{base_url}}/users?page=1&pageSize=10&includeDeleted=false`
   - **GetById**: `GET {{base_url}}/users/{{user_id}}`
   - **Update**: `PATCH {{base_url}}/users/{{user_id}}` (body JSON con campos a editar)
   - **Delete**: `DELETE {{base_url}}/users/{{user_id}}`

---

## Cómo funciona (en 2 líneas)

- **Gateway** traduce HTTP ↔ Kafka (request–reply para queries, fire-and-forget para commands), agrega `correlationId`, `replyTopic` y hace **timeout** controlado.
- **Command-service** actualiza **write DB** y publica **eventos**; **Query-service** materializa y responde desde **read DB**.

---

## Kafka UI (útil para debug)

- **Topics de comandos**:
  - `user.command.create`, `user.command.update`, `user.command.delete`
- **Topics de queries**:
  - `user.query.getById`, `user.query.getAll`
- **Topic de replies del gateway**:
  - `gateway.replies` (debe recibir `{ ok:true, data: ... }` o `{ ok:false, error:'not_found' }`)

---

## Parar y limpiar

```bash
docker compose down
# (Opcional) borrar volúmenes de Postgres
docker volume rm ddd-cqrs-infra_pgdata_write ddd-cqrs-infra_pgdata_read
```

---

## Notas finales

- Los Dockerfiles de cada micro **compilan** el código (`npx nest build`) y ejecutan `node dist/main.js`.
- La configuración de `kafka:9092` funciona dentro de la red de Docker; para clientes externos usa `localhost:9094` si habilitaste el listener externo.
- Si cambias la estructura de salida (`dist/...`), ajusta el `CMD` del contenedor correspondiente.
