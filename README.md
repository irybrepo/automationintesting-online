# automationintesting-online

Production test automation framework for "Automation In Testing Online" built with Playwright and TypeScript. Covers E2E flows with REST API contracts through full SDLC workflows.

Tested URL: https://automationintesting.online/

<img width="860" alt="Website automationintesting-online" src="https://github.com/user-attachments/assets/f03b5c1d-ce6b-41f2-ab6c-9130e8de62ca" />

Framework follows four isolated layers separating page interactions, API clients, fixtures, test specs.
Coverage map below tracks current implementation status across core layers and product modules.

Status: Core modules in development, [tasks >](https://github.com/irybrepo/automationintesting-online/issues) are in DoR

<img width="860" alt="Test Coverage Map - In Development" src="https://github.com/user-attachments/assets/ae820d19-85ae-4394-8c78-6736786b46cd" />

## Local Setup

1. Install dependencies with `npm ci` alongside Google Chrome channel via `npx playwright install chrome` (local non-CI runs use installed Chrome channel since Playwright drops prebuilt Chromium binaries on older Intel macOS).
2. Copy `.env.example` into `.env` with valid credentials.
3. Run smoke check via `npm test` or inspect suite via `npx playwright test --list`.
