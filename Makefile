.PHONY: server example docker-server keys test test-service test-example

server:
	cd service && npm start

example:
	cd middleware && npm run example

docker-server:
	cd service && docker compose up -d --build

keys:
	cd service/keys && ./makeKeys.sh

test: test-service test-example

test-service:
	node --test test/serviceTest.js

test-example:
	node --test test/exampleTest.js

seed:
	cd service && npm run seed

seed-records:
	cd service && npm run seed-records