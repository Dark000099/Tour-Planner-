FROM node:24-slim

WORKDIR /app
COPY . .
RUN npm install && npm run build

ENV HOST=0.0.0.0
ENV PORT=5000

EXPOSE 5000
CMD ["npm", "start"]
