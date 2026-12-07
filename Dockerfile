# Multi-stage build for the Vite React admin frontend
FROM node:22-alpine AS builder

WORKDIR /app

# Install dependencies first (better layer caching)
COPY package*.json ./
RUN npm install && npm cache clean --force

# Vite bakes env vars at build time, so VITE_BASE_URL must be present now.
ARG VITE_BASE_URL
ENV VITE_BASE_URL=$VITE_BASE_URL

# Build the app
COPY . .
RUN npm run build

# Production stage - nginx serving the static build
FROM nginx:alpine AS production

# Custom nginx config (listens on 3000, SPA routing)
COPY nginx.conf /etc/nginx/nginx.conf

# Built assets from the builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nextjs -u 1001 && \
    mkdir -p /var/cache/nginx /var/run/nginx /var/log/nginx && \
    chown -R nextjs:nodejs /var/cache/nginx /var/run/nginx /var/log/nginx /usr/share/nginx/html && \
    chmod -R 755 /var/cache/nginx /var/run/nginx /var/log/nginx /usr/share/nginx/html

USER nextjs

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q --spider http://localhost:3000/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
