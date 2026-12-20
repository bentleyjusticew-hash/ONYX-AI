# ONYX AI

ONYX AI is a full-stack personal AI chat app. It uses the OpenAI Responses API from a server-side Node.js backend, includes web search, and keeps a local conversation list in the browser.

## Features

- Dark, crimson-accented responsive chat interface
- OpenAI Responses API integration
- Web search tool available to the model
- Follow-up context using response IDs
- Local conversation history in browser storage
- API key stays on the server; it is never sent to frontend JavaScript
- Configurable model through `ONYX_MODEL`

## Requirements

- Node.js 20 or newer
- An OpenAI API key with access to the model configured in `ONYX_MODEL`

## Run locally

1. Clone this repository.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Copy `.env.example` to `.env`.
4. Put your API key in `.env`:

   ```env
   OPENAI_API_KEY=your_key_here
   ONYX_MODEL=gpt-6.3-astra
   PORT=3000
   ```

5. Start ONYX:

   ```bash
   npm start
   ```

6. Open http://localhost:3000.

If your API project does not have access to the default model, set `ONYX_MODEL` to a model available to your account. API usage may incur charges.

## Deploy

Deploy this as a Node.js web service on a host that supports persistent environment variables. Set `OPENAI_API_KEY` and optionally `ONYX_MODEL` in the host's secret/environment settings. Do not commit your real `.env` file or expose your API key in browser code.

GitHub Pages alone cannot run this backend. It can host static files, but the API requests need a separately hosted server.

## Current boundaries

The first version can chat and search the web. It does not have permission to control your computer, access private files, send messages, or change accounts. Those features need explicit integrations, authentication, and approval checks before they should be enabled.
