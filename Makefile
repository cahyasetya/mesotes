.PHONY: help install dev build preview typecheck clean
.DEFAULT_GOAL := help

help: ## Show available commands
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-10s\033[0m %s\n", $$1, $$2}'

install: ## Install dependencies
	bun install

dev: ## Start the dev server with hot reload
	bun ./index.html --console

build: clean ## Build the site into dist/
	bun build ./index.html --outdir dist --minify

preview: build ## Build, then serve dist/ locally
	bunx serve dist

typecheck: ## Check TypeScript types
	bunx tsc --noEmit

clean: ## Remove build output
	rm -rf dist
