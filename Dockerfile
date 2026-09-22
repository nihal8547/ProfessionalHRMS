FROM node:18

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm install --production

# Prisma requires schema.prisma to generate client
COPY src/prisma ./src/prisma
RUN npx prisma generate

# Copy built files
COPY dist ./dist

EXPOSE 3005

ENV NODE_ENV=production
ENV PORT=3005

CMD ["npm", "start"]
