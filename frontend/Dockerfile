FROM node:22-alpine AS build

WORKDIR /workspace
COPY package.json package-lock.json ./
RUN npm ci
COPY frontend/ ./frontend/
RUN npm run build

FROM nginx:alpine
COPY --from=build /workspace/frontend/dist/ /usr/share/nginx/html/
EXPOSE 80
