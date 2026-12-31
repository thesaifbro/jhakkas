FROM node:22-alpine

WORKDIR /app

COPY backend/package.json backend/package-lock.json ./backend/
RUN cd backend && npm ci --omit=dev

COPY backend/ ./backend/
COPY src/lib/email-templates/ ./src/lib/email-templates/

WORKDIR /app/backend
ENV NODE_ENV=production
EXPOSE 8080

CMD ["npm", "start"]
