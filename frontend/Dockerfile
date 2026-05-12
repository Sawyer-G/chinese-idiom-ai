FROM node:18-alpine as build

WORKDIR /app

# 添加参数
ARG REACT_APP_API_URL
ARG REACT_APP_GOOGLE_CLIENT_ID
ARG REACT_APP_GOOGLE_OAUTH2_REDIRECT_URI
ARG REACT_APP_PADDLE_CLIENT_TOKEN
ARG REACT_APP_PADDLE_PRICE_MONTHLY
ARG REACT_APP_PADDLE_PRICE_YEARLY
ARG HOST_NAME

# 设置环境变量
ENV REACT_APP_API_URL=$REACT_APP_API_URL
ENV REACT_APP_GOOGLE_CLIENT_ID=$REACT_APP_GOOGLE_CLIENT_ID
ENV REACT_APP_GOOGLE_OAUTH2_REDIRECT_URI=$REACT_APP_GOOGLE_OAUTH2_REDIRECT_URI
ENV REACT_APP_PADDLE_CLIENT_TOKEN=$REACT_APP_PADDLE_CLIENT_TOKEN
ENV REACT_APP_PADDLE_PRICE_MONTHLY=$REACT_APP_PADDLE_PRICE_MONTHLY
ENV REACT_APP_PADDLE_PRICE_YEARLY=$REACT_APP_PADDLE_PRICE_YEARLY
ENV HOST_NAME=$HOST_NAME

# 复制package.json和package-lock.json
COPY package*.json ./

# 安装依赖
RUN npm install

# 复制源代码
COPY . .

# 构建应用
RUN npm run build
RUN echo "Build completed at $(date)" > /app/build/build.txt

# 生产环境镜像
FROM nginx:alpine

# 从构建阶段复制构建结果到nginx目录
COPY --from=build /app/build /usr/share/nginx/html

# 确保文件权限正确
RUN chown -R nginx:nginx /usr/share/nginx/html && \
    chmod -R 755 /usr/share/nginx/html

# 暴露端口
EXPOSE 80

# 启动nginx
CMD ["nginx", "-g", "daemon off;"] 