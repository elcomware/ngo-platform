FROM node:24.22.3-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends git postgresql-client ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /workspaces/ngo-platform
USER node
