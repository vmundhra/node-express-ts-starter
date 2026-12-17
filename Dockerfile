FROM node:24-alpine AS base

WORKDIR /usr/src/node-app

RUN npm install --global pnpm@12.26.0 \
    && apk add --no-cache git \
    && chown node:node /usr/src/node-app

COPY --chown=node:node package.json pnpm-lock.yaml pnpm-workspace.yaml .lefthook.yml ./

USER node

RUN git init --initial-branch=main \
    && pnpm install --frozen-lockfile

COPY --chown=node:node . .

FROM base AS development

CMD ["pnpm", "dev"]

FROM development AS build

RUN pnpm build \
    && pnpm prune --prod

FROM node:24-alpine AS production

WORKDIR /usr/src/node-app

COPY --from=build --chown=node:node /usr/src/node-app/package.json ./
COPY --from=build --chown=node:node /usr/src/node-app/node_modules ./node_modules
COPY --from=build --chown=node:node /usr/src/node-app/dist ./dist
COPY --from=build --chown=node:node /usr/src/node-app/ecosystem.config.json ./

ENV NODE_ENV=production

USER node

EXPOSE 3000

CMD ["npm", "start"]
