# Customer app for AiREC

A small Next.js and three.js app that plays the part of one of AiREC's customers. It registers with AiREC, picks a kind of recommendation, asks the engine for results with its API key, and receives the webhooks AiREC sends back. It shares no code with the rest of the repository; it only talks to the webhooks service over HTTP.

## Run it

Needs Node 20 or later, and a running AiREC with at least one trained project.

```bash
cd webhook-demo
npm install
npm run dev
```

Open http://localhost:4000. If the webhooks service is not on `http://localhost:3001`, copy `.env.example` to `.env.local` and change the address there.

## The steps

Everything in the 3D view can be clicked, and everything in it can also be done in the panel.

1. **Your app.** Name it, pick a shop colour and register it, or paste the API key of an app you already registered.
2. **Kind.** Choose what to recommend. Each kind needs a trained model in AiREC:

   | Kind | Model type | Trained from |
   |---|---|---|
   | More like this | Content | Items file |
   | Picks for a person | Collaborative | Ratings file |
   | Similar and well rated | Hybrid | Both files |
   | Match my needs | Parameter-driven | One file with a column to recommend |

3. **Ask.** Pick an item or a person on the turntable, or raise the pillars for the values you want.
4. **Results.** Open, view, skip or rate a product to send feedback. "Use this in your own code" shows the request that was made.
5. **Webhooks.** Every webhook arrives as a parcel. Click one to see its payload and whether it matches the API response. "Fail" and "Too slow" make this app answer AiREC with an error, or after its 10 second limit.

Training a model in AiREC also sends a "Model ready" webhook to every registered app. A new model then appears under **Kind** without a reload.

## When no webhook arrives

AiREC must be able to reach the webhook address you registered. Use another app, and change the **AiREC runs in Docker** box: it switches between `http://localhost:4000/api/webhook` and `http://host.docker.internal:4000/api/webhook`. Docker on Linux needs `extra_hosts: ["host.docker.internal:host-gateway"]` on the webhooks service.

## Good to know

This is a tool for your own machine. The API key is kept in the browser's local storage, received webhooks are kept in memory until the app restarts, and nothing asks for a login. Each registration adds an app to AiREC's database.
