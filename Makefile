SOCKET_TOKEN := $(shell uuidgen)

# --- Port configuration (read from .env, with defaults) ---
PORT_BACKEND  := $(shell grep -E '^PORT_BACKEND=' .env 2>/dev/null | cut -d'=' -f2)
PORT_FRONTEND := $(shell grep -E '^PORT_FRONTEND=' .env 2>/dev/null | cut -d'=' -f2)
PORT_BACKEND  := $(or $(PORT_BACKEND),3003)
PORT_FRONTEND := $(or $(PORT_FRONTEND),5173)

.PHONY: help install dev deploy stop

help:
	@echo "Markdown Viewer - available targets:"
	@echo ""
	@echo "  make install  Install all dependencies and build CLI tool"
	@echo "  make dev      Start backend and frontend in background (no socket auth)"
	@echo "  make deploy   Start backend and frontend in background (with socket auth)"
	@echo "  make stop     Stop running backend and frontend processes"
	@echo ""
	@echo "  Ports: backend=$(PORT_BACKEND), frontend=$(PORT_FRONTEND)"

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
	@echo "  Backend:    installed (port $(PORT_BACKEND))"
	@echo "  Frontend:   installed (port $(PORT_FRONTEND))"
	@echo "  CLI tool:   built to cli/dist/"
	@echo "  Agent skill: .opencode/skills/markdown-viewer-post-management/ (ready)"
	@echo ""
	@echo "  Quick start:  make dev"
	@echo "  CLI usage:    cd cli && node dist/index.js --token <token> post --help"

define check_ports
	@if [ -n "$(shell lsof -t -i:$(PORT_BACKEND) -i:$(PORT_FRONTEND) 2>/dev/null)" ]; then \
		echo "Warning: processes running on port $(PORT_BACKEND) and/or $(PORT_FRONTEND)."; \
		read -p "Kill them and restart? [y/N] " answer; \
		if [ "$$answer" = "y" ] || [ "$$answer" = "Y" ]; then \
			$(MAKE) stop; \
		else \
			echo "Aborted."; exit 1; \
		fi; \
	fi
endef

dev:
	$(check_ports)
	@mkdir -p logs
	@echo "Starting dev mode (no socket auth)"
	@cd backend && npm run dev &
	@cd frontend && npm run dev > ../logs/frontend.log 2>&1 &
	@echo "Backend (port $(PORT_BACKEND)) and frontend (port $(PORT_FRONTEND)) started."
	@echo "Logs: logs/backend.log, logs/frontend.log"
	@echo "Use 'make stop' to shut down."

deploy:
	$(check_ports)
	@mkdir -p logs
	@echo "Starting deployment with socket auth token: $(SOCKET_TOKEN)"
	@cd backend && SOCKET_AUTH_TOKEN=$(SOCKET_TOKEN) npm run dev &
	@cd frontend && VITE_SOCKET_TOKEN=$(SOCKET_TOKEN) npm run dev > ../logs/frontend.log 2>&1 &
	@echo "Backend (port $(PORT_BACKEND)) and frontend (port $(PORT_FRONTEND)) started."
	@echo "Logs: logs/backend.log, logs/frontend.log"
	@echo "Use 'make stop' to shut down."

stop:
	@pids="$$(lsof -t -i:$(PORT_BACKEND) -i:$(PORT_FRONTEND) 2>/dev/null)"; \
	if [ -n "$$pids" ]; then \
		echo "Stopping processes on ports $(PORT_BACKEND), $(PORT_FRONTEND)..."; \
		kill $$pids; echo "Stopped."; \
	else \
		echo "No processes found on ports $(PORT_BACKEND), $(PORT_FRONTEND)."; \
	fi
