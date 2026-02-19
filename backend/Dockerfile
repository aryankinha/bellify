# ─────────────────────────────────────────────
# Stage 1: Install production dependencies
# ─────────────────────────────────────────────
FROM node:20-alpine AS deps

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev


# ─────────────────────────────────────────────
# Stage 2: Production image
# ─────────────────────────────────────────────
FROM node:20-alpine

RUN apk add --no-cache \
        ffmpeg \
        python3 \
        py3-pip \
        curl \
    && pip3 install --no-cache-dir --break-system-packages -U yt-dlp

RUN addgroup -S bellify && adduser -S bellify -G bellify

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src

RUN mkdir -p storage/audio \
    && chown -R bellify:bellify /app

USER bellify

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD wget -qO- http://localhost:3000/health || exit 1

CMD ["node", "src/server.js"]
