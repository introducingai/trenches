FROM node:24.22.3-bookworm-slim@sha256:873f586f3794f52281bd039bf02c048a0be08fde619338f9941bad1eb6b34530
WORKDIR /opt/strataproof
COPY --chown=node:node engine/ ./engine/
COPY --chown=node:node seed/ ./seed/
COPY --chown=node:node relay/ ./relay/
COPY --chown=node:node deploy/runtime.mjs deploy/projection.mjs deploy/watch.sh ./deploy/
RUN command -v flock && node deploy/runtime.mjs && node --check engine/runner.mjs
USER node
CMD ["sh","deploy/watch.sh"]
