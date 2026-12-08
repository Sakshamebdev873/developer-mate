# Dev Mate: one image that serves the API and the built client on one port.
FROM node:22-alpine AS client
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
# bcrypt builds a native module.
RUN apk add --no-cache --virtual .build python3 make g++
COPY package*.json ./
RUN npm ci --omit=dev && apk del .build
COPY app.js server.js ./
COPY config ./config
COPY controllers ./controllers
COPY middleware ./middleware
COPY models ./models
COPY routes ./routes
COPY services ./services
COPY utils ./utils
COPY --from=client /app/client/dist ./client/dist
USER node
EXPOSE 5100
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://localhost:${PORT:-5100}/api/v1/health || exit 1
CMD ["node", "server.js"]
