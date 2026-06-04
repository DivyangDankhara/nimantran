# Render worker image — the one component containerized early (docs/engineering/06), because it
# needs system libraries: Chromium (Indic shaping via HarfBuzz), Ghostscript (RGB→CMYK), and the
# Noto fonts. Build from the repo ROOT so the pnpm workspace is in context:
#   docker build -f apps/worker/Dockerfile -t nimantran-worker .
# Playwright's base image already bundles Chromium + Node + all browser deps, pinned to our
# playwright npm version.
FROM mcr.microsoft.com/playwright:v1.60.0-noble

# Ghostscript + Noto fonts (Latin, Devanagari, Gujarati via fonts-noto-core; CJK; emoji).
RUN apt-get update \
  && apt-get install -y --no-install-recommends \
      ghostscript \
      fonts-noto-core \
      fonts-noto-cjk \
      fonts-noto-color-emoji \
  && fc-cache -f \
  && rm -rf /var/lib/apt/lists/*

ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN corepack enable

WORKDIR /app

# Whole workspace (the worker imports @nimantran/db|manifest|contracts). The worker runs via tsx,
# so there is no build step — install and go.
COPY . .
RUN pnpm install --frozen-lockfile --filter @nimantran/worker...

ENV NODE_ENV=production
CMD ["pnpm", "--filter", "@nimantran/worker", "start"]
