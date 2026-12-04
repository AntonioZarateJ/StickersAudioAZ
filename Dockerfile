FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-venv ffmpeg ca-certificates && rm -rf /var/lib/apt/lists/*
COPY requirements-import.txt /tmp/requirements-import.txt
RUN python3 -m venv /opt/yt-dlp && /opt/yt-dlp/bin/pip install --no-cache-dir -r /tmp/requirements-import.txt
ENV NODE_ENV=production PYTHON_BIN=/opt/yt-dlp/bin/python FFMPEG_PATH=/usr/bin/ffmpeg PORT=10000
WORKDIR /app
COPY --chown=node:node package.json server.mjs importer.mjs ./
COPY --chown=node:node dist ./dist
USER node
EXPOSE 10000
CMD ["node", "server.mjs"]
