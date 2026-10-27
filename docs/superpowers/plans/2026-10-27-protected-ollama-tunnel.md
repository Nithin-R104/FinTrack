# Protected Ollama Tunnel Implementation Plan

> **For agentic workers:** Execute the approved small configuration change inline and verify it with the test-driven-development and verification-before-completion skills.

**Goal:** Connect the existing Render backend to laptop-hosted Phi-4-mini through an authenticated ngrok tunnel.

**Architecture:** Keep Vercel pointing to Render. Ngrok forwards authenticated requests to local Ollama on port 11434. The backend optionally sends `Authorization: Bearer <OLLAMA_API_KEY>` on its status, advisor, and score-insight requests.

**Tech Stack:** Existing Node.js/Express backend, Node's built-in test runner, Ollama, ngrok, Render.

**Spec:** The user approved the protected connection, the small backend header change, and Render configuration in this chat on 2026-10-27.

## Global Constraints

- Work on the user's existing `Aditya3` branch.
- Keep credentials outside Git and out of tool output.
- Preserve local Ollama usage when `OLLAMA_API_KEY` is unset.
- Preserve existing model, prompts, timeout, response, and fallback behavior.
- Change only the Ollama connection header and its directly relevant tests/configuration.

## Review Focus

- All three Ollama requests must authenticate, including `/api/tags`.
- Local callers without a configured API key must continue to work.
- Render's deployed branch must contain the header change before enabling tunnel authentication there.
- Unauthenticated public tunnel requests must receive HTTP 401.
- Credentials must remain outside committed files and deployment logs.

## Task 1: Authenticate and connect Ollama

**Files:** Modify `backend/services/aiService.js`; create `backend/tests/aiService.test.js`. Runtime credentials and ngrok policy live in the task's external `ngrok-runtime` directory.

- [x] Add an HTTP integration test that requires a bearer token for status, advisor chat, and score insights; also cover operation without an API key.
- [x] Run `node --test backend/tests/aiService.test.js`; observe authenticated cases fail before the change.
- [x] Add optional `OLLAMA_API_KEY` headers to the three existing requests.
- [x] Run the integration tests and `node --check backend/services/aiService.js`.
- [x] Run the existing backend test command and report any environment-related failure accurately.
- [x] Verify the live ngrok endpoint rejects unauthenticated requests and serves the installed model with authentication.
- [x] Review and publish only the approved connection change to the branch used by Render.
- [x] Configure Render's `OLLAMA_BASE_URL`, `OLLAMA_API_KEY`, and `OLLAMA_MODEL`; verify deployed AI status.
- [x] Offer deployed advisor verification; the user explicitly chose to test from their own website session.

## Progress

- Ngrok agent authenticated using the user's existing token.
- Local Ollama responds and lists `phi4-mini:latest`.
- A separate random tunnel token and authenticated policy were created outside the repository.
- Render sign-in requested while local setup proceeds.
- Focused independent code review found no actionable issues and independently confirmed 7/7 tests pass.
- `npm test` passed against the existing database; no database changes were required.
- Synthetic inference through the protected tunnel returned `NGROK_PHI_OK` in 34 seconds.
- Only the two-file backend connection change was pushed to Render's existing `ajitesh2` branch as commit `06e61b4`.
- Render deployment `dep-dbg3i28473hc73fbi9hg` is live on that commit.
- The deployed `/api/ai/status` endpoint reports `available: true`, `modelLoaded: true`, model `phi4-mini:latest`.
- Automatic approval review rejected using repository test-account credentials for an advisor check without explicit account/data authorization; the user was offered a choice of self-testing or authorizing that account.
- The user chose to test from the website themselves; no repository test account was accessed.
- A local `start-phi-tunnel.cmd` restart launcher was saved alongside the external tunnel policy. The temporary Render environment import file was removed after use.
