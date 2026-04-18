SOCKET_TOKEN := $(shell uuidgen)

.PHONY: install dev deploy deploy-stop

install:
	cd backend && npm install
	cd frontend && npm install

dev:
	cd backend && npm run dev &
	cd frontend && npm run dev &
	wait

deploy:
	@echo "Starting deployment with socket auth token: $(SOCKET_TOKEN)"
	cd backend && SOCKET_AUTH_TOKEN=$(SOCKET_TOKEN) npm run dev &
	cd frontend && VITE_SOCKET_TOKEN=$(SOCKET_TOKEN) npm run dev &
	wait

deploy-stop:
	kill $$(lsof -t -i:3003 -i:5173) 2>/dev/null || true
