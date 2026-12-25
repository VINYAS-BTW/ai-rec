# Customer test app for AiREC webhooks

A small Next.js app that plays the part of one of AiREC's customers. It registers with AiREC, asks for recommendations with its API key, and receives the webhooks AiREC sends back. It shares no code with the rest of the repository; it only talks to the webhooks service over HTTP.

## Run it

Needs Node 20 or later, and a running AiREC with at least one trained project.

```bash
cd webhook-demo
npm install
npm run dev
```

Open http://localhost:4000. If the webhooks service is not on `http://localhost:3001`, copy `.env.example` to `.env.local` and change the address there.

## Test a webhook

1. **Connect.** Register the app (tick **AiREC runs in Docker** if you started it with `docker compose`), or paste the API key of an app you already registered.
2. **Ask for recommendations.** Use a project ID from Recommender Studio (the # number) and an item from that project. Collaborative models need a user ID instead.
3. **Watch the webhook arrive** as a parcel. Click it to see the payload, and whether it matches the API response.
4. **Send feedback** on a result: click, view, skip or rate.

"Fail" and "Too slow" make this app answer AiREC with an error, or after its 10 second limit, so you can see how AiREC copes. Training a model in AiREC also sends a "Model ready" webhook to every registered app.

## When no webhook arrives

- AiREC must be able to reach the webhook address you registered. From Docker that is `http://host.docker.internal:4000/api/webhook`, which the **AiREC runs in Docker** box fills in. Docker on Linux needs `extra_hosts: ["host.docker.internal:host-gateway"]` on the webhooks service.
- An existing API key only gets webhooks here if its app was registered with this app's address.

## Good to know

This is a tool for your own machine. The API key is kept in the browser's local storage, received webhooks are kept in memory until the app restarts, and nothing asks for a login. Each registration adds an app to AiREC's database.
