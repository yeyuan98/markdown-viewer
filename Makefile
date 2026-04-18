SOCKET_TOKEN := $(shell uuidgen)

.PHONY: help install dev deploy stop

help:
	@echo "Markdown Viewer - available targets:"
	@echo ""
	@echo "  make install  Install all dependencies and build CLI tool"
	@echo "  make dev      Start backend and frontend in background (no socket auth)"
	@echo "  make deploy   Start backend and frontend in background (with socket auth)"
	@echo "  make stop     Stop running backend and frontend processes"

install:
	cd backend && npm install
	cd frontend && npm install
	cd cli && npm install && npm run build
	mkdir -p .opencode/skills/markdown-viewer-post-management/cli
	cp cli/skills/markdown-viewer-post-management/SKILL.md .opencode/skills/markdown-viewer-post-management/
	cp -r cli/dist .opencode/skills/markdown-viewer-post-management/cli/
	mkdir -p .opencode/skills/markdown-viewer-post-management/cli/node_modules
	cp -r cli/node_modules/commander .opencode/skills/markdown-viewer-post-management/cli/node_modules/
	cp cli/package.json .opencode/skills/markdown-viewer-post-management/cli/
	@echo ""
	@echo "=== Build Summary ==="
	@echo "  Backend:    installed (port 3003)"
	@echo "  Frontend:   installed (port 5173)"
	@echo "  CLI tool:   built to cli/dist/"
	@echo "  Agent skill: .opencode/skills/markdown-viewer-post-management/ (ready)"
	@echo ""
	@echo "  Quick start:  make dev"
	@echo "  CLI usage:    cd cli && node dist/index.js --token <token> post --help"

dev:
	@echo "Starting dev mode (no socket auth)"
	cd backend && npm run dev &
	cd frontend && npm run dev &
	@echo "Backend and frontend started. Use 'make stop' to kill them."

deploy:
	@echo "Starting deployment with socket auth token: $(SOCKET_TOKEN)"
	cd backend && SOCKET_AUTH_TOKEN=$(SOCKET_TOKEN) npm run dev &
	cd frontend && VITE_SOCKET_TOKEN=$(SOCKET_TOKEN) npm run dev &
	@echo "Backend and frontend started. Use 'make stop' to kill them."

stop:
	kill $$(lsof -t -i:3003 -i:5173) 2>/dev/null || true
	@echo "Stopped."
