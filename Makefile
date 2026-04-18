SOCKET_TOKEN := $(shell uuidgen)

.PHONY: help install dev deploy stop

help:
	@echo "Markdown Viewer - available targets:"
	@echo ""
	@echo "  make install  Install backend and frontend dependencies"
	@echo "  make dev      Start backend and frontend in background (no socket auth)"
	@echo "  make deploy   Start backend and frontend in background (with socket auth)"
	@echo "  make stop     Stop running backend and frontend processes"

install:
	cd backend && npm install
	cd frontend && npm install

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
