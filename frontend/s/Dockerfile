FROM node:22-bookworm-slim AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

ARG NEXT_PUBLIC_AUTH_API_URL=http://localhost:8080
ARG NEXT_PUBLIC_ML_API_URL=http://localhost:8000
ARG NEXT_PUBLIC_WEBHOOK_API_URL=http://localhost:3001

ENV NEXT_PUBLIC_AUTH_API_URL=$NEXT_PUBLIC_AUTH_API_URL \
    NEXT_PUBLIC_ML_API_URL=$NEXT_PUBLIC_ML_API_URL \
    NEXT_PUBLIC_WEBHOOK_API_URL=$NEXT_PUBLIC_WEBHOOK_API_URL \
    NEXT_TELEMETRY_DISABLED=1

RUN npm run build

FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/out /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
