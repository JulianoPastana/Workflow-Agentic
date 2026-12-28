FROM node:26-alpine AS build
WORKDIR /workspace
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY scripts/ ./scripts/
COPY packages/core/src/ ./packages/core/src/
COPY apps/studio/public/ ./apps/studio/public/
COPY entrypoint.sh ./entrypoint.sh

FROM node:26-alpine AS runtime
RUN addgroup -S app && adduser -S -G app app
WORKDIR /app
COPY --from=build --chown=app:app /workspace/scripts/ ./scripts/
COPY --from=build --chown=app:app /workspace/packages/core/src/ ./packages/core/src/
COPY --from=build --chown=app:app /workspace/apps/studio/public/ ./apps/studio/public/
COPY --from=build --chown=app:app /workspace/entrypoint.sh ./entrypoint.sh
USER app
ENV PORT=4310
EXPOSE 4310
CMD ["node", "scripts/serve.mjs"]
