FROM node:24-alpine

WORKDIR /app

COPY package.json server.js db.js index.html styles.css data.js blueprints.js app.js admin.html admin.css admin.js logo.svg ./
COPY assets ./assets

RUN mkdir -p /app/db /app/uploads

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

CMD ["node", "server.js"]
