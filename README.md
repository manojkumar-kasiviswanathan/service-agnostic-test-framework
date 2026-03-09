# Service Agnostic Test Framework

This folder contains the new SAF package split as standalone directories:

- `service-agnostic-test-framework-core`
- `service-agnostic-test-framework-ui`
- `service-agnostic-test-framework-api`
- `consumer-ui-example`
- `consumer-api-example`
- `consumer-both-example`

The framework packages are structured to be publishable npm packages. The consumer examples install them through `package.json` using local `file:` references for now.
