FROM node:24-slim
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund
# 整个目录一起复制，新文件不用登记（以前逐个列，少列一个线上一启动就崩，几个分支同时加还会撞）。测试不进镜像，见 .dockerignore。
COPY . ./
USER node
CMD ["node", "poller.mjs"]
