FROM node:22-bookworm-slim
WORKDIR /app
COPY package.json server.cjs ./
USER node
ENV DB_PATH=/data/trial.sqlite PORT=3000
EXPOSE 3000
CMD ["node", "server.cjs"]
