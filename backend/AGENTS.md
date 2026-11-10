# Funeral Collection Management System — Agent Guide

## Project layout

This workspace has two separate Git repositories; keep their current locations unchanged unless the user approves a structural change:

- Backend: `C:\Users\wayoemichael\OneDrive\Desktop\funeral_collection_system`
- Frontend: `C:\Users\wayoemichael\OneDrive\Desktop\funeral-collection-frontend`

The backend is Java 21 with Spring Boot 3.5.4. Its code is under `src/main/java/com/example/funeral_collection_system/`, organized into `controller/`, `dto/`, `exception/`, `model/`, `repository/`, `security/`, and `service/`. Configuration is in `src/main/resources/application.properties`; test configuration is in `src/test/resources/application.properties`.

The frontend is React 19.2.8 with Vite 8.2.2, React Router 7.18.3, and Bootstrap 5.3.8. Its source is under `src/`; pages are in `src/assets/pages/`, the shared API helper is `src/assets/services/api.js`, and shared components are in `src/components/`.

The backend maps entities to `member`, `funeral`, `contribution`, `fund_collection`, `user`, `announcement`, and `payout`. `User` has a JPA relationship to `Member`; `Payout` has a JPA relationship to `Funeral`. `Contribution.memberId` and `FundCollection.funeralId` are scalar fields in the entities, not JPA relationships. The actual MySQL schema and constraints have not been verified; inspect safely and obtain approval before schema work.

## Development commands

Run commands from the relevant project folder.

Backend (Windows Maven wrapper):

- `.\mvnw.cmd test`
- `.\mvnw.cmd -DskipTests package`
- `.\mvnw.cmd spring-boot:run`

Frontend (npm scripts defined in `package.json`):

- `npm run dev`
- `npm run build`
- `npm run lint`
- `npm run preview`

The backend test configuration uses H2 and `spring.jpa.hibernate.ddl-auto=create-drop`. The main backend configuration uses `spring.jpa.hibernate.ddl-auto=update`, which can update the MySQL schema when the application starts. Do not start the backend against the important database or run database-related checks against it without explicit approval and a verified backup. Prefer isolated tests with synthetic data; verify the active test configuration before running them.

## Coding and API conventions

- Preserve existing functionality and make focused changes; do not rebuild working components without a clear reason.
- Keep backend responsibilities in the existing controller, service, repository, model, and DTO areas.
- Keep frontend API calls in `src/assets/services/api.js` and follow the existing React, React Router, and Bootstrap structure unless a deliberate architecture change is approved.
- Verify request fields, response bodies, HTTP status, and content type across the frontend helper, controller, service, and model before changing an API contract. Handle JSON, plain-text, and empty responses accurately; do not hide API errors.
- Validate input at the server boundary. Check member existence and relationship ownership for financial records rather than trusting client-provided IDs.
- Explain important changes in beginner-friendly language, including what changed, why, and the actual checks performed.

## Security and data preservation

- Never print, expose, or commit database credentials, JWT secrets, tokens, password values or hashes, or other secrets. Keep local configuration and `.env` files private and ignored by Git. Use safe examples without real secret values when documentation needs configuration samples.
- Authentication uses Spring Security, JWT, and BCrypt. Roles defined in source are `ADMIN`, `TREASURER`, `SECRETARY`, and `MEMBER`; verify actual endpoint rules and ownership checks before changing permissions. A role check alone does not establish that a member owns a contribution.
- Do not assume source mappings fully describe the live MySQL schema or its foreign keys. Do not connect to or change the database unless the user has approved the relevant operation.
- Never drop, truncate, reset, recreate, overwrite, bulk-update, or migrate the database or its tables without the user's explicit approval. Never disable foreign-key constraints to force a deletion.
- Do not test deletion or modification features against important real records. Use mocks or an isolated database with synthetic data. Confirm the test datasource and schema behavior before running tests.
- Ask the user before changing the database schema, financial calculations, or major UI architecture. Confirm relevant backups exist and are verified before proposing risky data operations; do not assume a backup is valid.

## Git and verification workflow

- Check `git status` in each affected repository before work. Never reset, discard, or overwrite existing work.
- After focused changes, inspect the diff and staged file list. Confirm ignored configuration, credentials, generated output (`target`, `node_modules`, `dist`), and database dumps are not staged.
- Run relevant build checks and tests only in a safe, isolated configuration. Report the actual commands and results; never claim a check passed if it was not run.
- Review `git status` and the final diff before committing. Do not commit without the user's authorization.
