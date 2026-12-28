SHELL := /bin/bash
STUDIO_HOST ?= 127.0.0.1
STUDIO_PORT ?= 8791
VITE_PORT ?= 5173
NODE_OPTIONS ?= --max-http-header-size=524288

.PHONY: dev build art cls elo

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

art: node_modules/.bin/vite
	npm run art -- $(ART)

cls: node_modules/.bin/vite
	npm run cls

ELO_BATCHES ?= 6
ELO_GAMES ?= 10
ELO_JOBS ?= 24
ELO_DIR ?= tournament/results/elo-season

elo:
	@set -euo pipefail; \
	for n in $$(seq 1 $(ELO_BATCHES)); do \
		dir=$(ELO_DIR)/batch-$$(printf %02d $$n); \
		[ -f $$dir/results.json ] || python3 -m tournament --games $(ELO_GAMES) --seed $$((n * 10000)) --jobs $(ELO_JOBS) --quiet --out $$dir >/dev/null; \
	done; \
	python3 -m tournament.elo $(ELO_DIR)/batch-* --out $(ELO_DIR)
