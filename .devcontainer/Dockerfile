# Much smaller than the usual images for codespaces, so it starts sooner
FROM node:24-slim

# A codespace does not start well without git
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates git \
  && rm -rf /var/lib/apt/lists/*
