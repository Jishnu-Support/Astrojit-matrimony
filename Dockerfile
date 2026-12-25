# Stage 1: Build Frontend (Vite + React)
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend

COPY frontend/package*.json ./
RUN npm install

COPY frontend/ ./
RUN NODE_OPTIONS="--max-old-space-size=1024" npm run build

# Stage 2: Production Node.js Backend & Static Server
FROM node:20-alpine
WORKDIR /app

# Install backend production dependencies (lean, low-RAM, no audit/fund overhead)
COPY backend/package*.json ./backend/
RUN cd backend && npm ci --omit=dev --no-audit --no-fund --prefer-offline --maxsockets=3 && npm cache clean --force

# Copy backend code
COPY backend/ ./backend/

# Copy built frontend assets
COPY --from=frontend-builder /app/frontend/dist ./frontend/dist

WORKDIR /app/backend

ENV NODE_ENV=production
ENV PORT=5000
EXPOSE 5000

CMD ["node", "server.js"]
