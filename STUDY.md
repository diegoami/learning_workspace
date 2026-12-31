# Reading desk

Use Node.js 24 or later. Run `npm ci`, then `npm start` and open http://127.0.0.1:8791/study/ in your browser. Use `npm test` to run the backend tests. The older Python desk and its SQLite history remain separate.

1. In Sources choose **Try an example**, paste German or English Kindle text including location headers, or enter notes separated by blank lines. You can also load the existing question JSON. It uses the original extracts and references to generate fresh drafts. Previous prompts and ratings are not imported.
2. Check the preview and submit up to 80 highlights per batch. Source title, position and passage text identify duplicates. Submitting persists the sources, including skipped drafts. Only submit material you want in this database.
3. Queue shows each item and lets you restore skips or retry failed model requests. Inbox lets you choose an interpretation, edit it and accept individually or in bulk. Changing interpretation replaces draft fields. Edits are temporary until acceptance. Suggestions may be wrong. Check examples and version details against the source before accepting.
4. In Practice recall the recipe or concept from the question. Reveal the worked answer, explanation, memory hook and exercise. Each grade previews the FSRS interval. Progress lists upcoming review dates. Practice uses one schedule with 90% retention, a daily limit of 20 new cards (UTC) and no short steps. An active connection to your server is required for ratings.

## Data and generation

The local server binds to loopback, uses .local/desk.sqlite and bypasses login locally. Keep it on loopback. Keep backups private. The public template uses a fictional example. Configure subject-specific examples and regex rules with curated alternatives and optional HTTPS reading links in study.json. Never put personal notes or credentials in that file. Unmatched text starts as an incomplete draft offline.

To enable model suggestions, set LLM_PROVIDER to openai and LLM_API_KEY in the server environment. Optionally set LLM_MODEL. Alternative pairs are openrouter with OPENROUTER_API_KEY and opencode-go with OPENCODE_GO_API_KEY and optional OPENCODE_GO_MODEL. Restart the server. No .env file is automatically loaded. A provider checkbox appears in the preview. Only opt in if permitted to send the displayed material to that provider. Each new highlight uses a separate request including title, position, note and text. Retry resends it. Provider charges can apply. The model cannot set links. The first queued item starts immediately and the local task picks up one item per tick. The hosted task processes up to six sequentially per minute, stopping on failure or after the 45-second start window.

## Private hosted instance

Create a dedicated Cloudflare Worker and D1 database for each owner. Do not share the vocabulary database or OAuth app. Configure a new GitHub OAuth app with the final Worker URL as homepage and /callback on that origin as callback.

- Copy wrangler.example.jsonc to ignored wrangler.jsonc, choose a unique Worker name and set the numeric GitHub owner ID as a string plus OAuth client ID.
- Run `npx wrangler d1 create reading-desk` and put its database ID and name in the DB binding. Apply `npx wrangler d1 execute reading-desk --remote --file=backend/schema.sql`.
- Run `npx wrangler secret put GITHUB_CLIENT_SECRET`. If enabling a model, set LLM_PROVIDER in vars and use wrangler secret put for its key.
- Run `npm run deploy` and open /study/ on each device. Only the configured GitHub account can access study data. The hosted queue uses a Worker cron every minute. Local and hosted databases are independent.

Based on diegoami/language_learning at 4a15352. Reuses its provider and FSRS modules and adapts its OAuth gate, Worker and local SQLite adapter. The queue runs inside the service instead of GitHub Actions. This version does not sync offline events or implement vocabulary-specific practice modes.
