FROM node:22-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app

COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/server/package.json apps/server/
COPY apps/server/prisma apps/server/prisma
COPY apps/bot/package.json apps/bot/
COPY apps/web/package.json apps/web/
RUN npm ci

COPY . .
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000
ENV DATABASE_URL=file:/app/data/tree.db
RUN mkdir -p /app/data
EXPOSE 3000
CMD ["sh", "-c", "cd apps/server && npx prisma migrate deploy && cd ../bot && npx tsx src/prod.ts"]
