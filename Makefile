SHELL := /bin/bash
STUDIO_HOST ?= 127.0.0.1
STUDIO_PORT ?= 8791
VITE_PORT ?= 5173
NODE_OPTIONS ?= --max-http-header-size=524288

.PHONY: dev build cls

node_modules/.bin/vite: package.json package-lock.json
	npm install

dev: node_modules/.bin/vite
	@set -euo pipefail; \
	NODE_OPTIONS="$(NODE_OPTIONS)" STUDIO_API="http://$(STUDIO_HOST):$(STUDIO_PORT)" ./node_modules/.bin/vite --port $(VITE_PORT) --strictPort & vite=$$!; \
	python3 -m studio --reload --host $(STUDIO_HOST) --port $(STUDIO_PORT) & server=$$!; \
	trap 'kill $$server $$vite 2>/dev/null || true' EXIT INT TERM; \
	wait -n $$server $$vite

build: node_modules/.bin/vite
	npm run build

cls: node_modules/.bin/vite
	npm run cls
