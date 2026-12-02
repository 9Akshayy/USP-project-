FROM node:22-alpine

WORKDIR /app

COPY package.json server.js ./
COPY web ./web

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=10000

EXPOSE 10000

CMD ["node", "server.js"]
