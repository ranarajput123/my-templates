# Use an official Node.js image as a base
FROM node:22.18.0-alpine

# Set the working directory inside the container
WORKDIR /app

# Copy only necessary files for dependency installation
COPY package.json yarn.lock ./

# Install dependencies (including dev dependencies for build)
RUN yarn install --frozen-lockfile

# Copy the rest of the application code
COPY . .

ARG NODE_ENV=production
ENV NODE_ENV=$NODE_ENV

# Build the application
RUN yarn build
RUN echo $NODE_ENV


# Conditional CMD to run start:production if NODE_ENV is not development
CMD ["sh", "-c", "[ \"$NODE_ENV\" = \"development\" ] && yarn start:dev || node dist/index.js"]