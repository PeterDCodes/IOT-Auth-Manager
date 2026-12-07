.PHONY: server example docker-server keys test test-service test-example

server:
	npm start

example:
	cd examples && npm run service.js

docker:
	docker compose up -d --build

keys:
	cd src/keys && ./makeKeys.sh

test: test-service test-example

test-service:
	node --test test/serviceTest.js

test-example:
	node --test test/exampleTest.js
