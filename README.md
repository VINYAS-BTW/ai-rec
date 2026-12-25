# AiREC

AiREC is a multi-service recommendation platform. Upload CSV data, train a recommendation model, and serve it to your own applications through an API.

## Services

| Service | Port | Responsibility |
|---|---:|---|
| Frontend (`frontend/s`) | 5173 | Dashboard (Next.js, three.js) |
| Auth (`backend/auth`) | 8080 | Sign-up, login, Google sign-in, JWT |
| ML backend (`backend/back2`) | 8000 | Projects, training, recommendations, domain agents, experiments |
| Webhooks (`backend/webhooks_services`) | 3001 | App registration, API keys, public recommend API, feedback events |
| Webhooks consumer | n/a | Stores Kafka events, updates summaries, triggers retraining |
| PostgreSQL | 5432 | Main database (one schema per service) |
| Kafka | 9092 | Event stream |
| Redis | 6379 | Cache for the recommend API |

Kafka and Redis are optional in development: without them there is no event history or cache, but recommendations still work.

## Run everything with Docker

```bash
docker compose up --build
```

Open `http://localhost:5173`. For Google sign-in, set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in a `.env` file next to `docker-compose.yml`.

## Run the services by hand

Needs Node 20 or later, Python 3.11 and a PostgreSQL database. Each service creates its own schema and tables when it starts.

1. Copy `.env.example` to `.env` in `backend/auth`, `backend/back2` and `backend/webhooks_services`, and fill in the values. `JWT_SECRET` must match between auth and back2; `BACK2_INTERNAL_KEY` must match between back2 and webhooks.
2. Start each service in its own terminal:

```bash
# Auth
cd backend/auth && npm install && npm start

# ML backend
cd backend/back2
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn saas_api:app --port 8000

# Webhooks
cd backend/webhooks_services && npm install && npm start

# Frontend
cd frontend/s && npm install && npm run dev
```

Optional workers, from `backend/webhooks_services`:

- `npm run start:realtime-processor`: the Kafka consumer (see `KAFKA_SETUP.md`)
- `npm run start:warehouse-rollup`: hourly and daily analytics tables; runs once, so schedule it

To check a service's database settings, run `node ../../scripts/test-db-connection.mjs` from its folder.

## Use the recommend API

Register an application on the Webhooks page to get an API key, then:

```bash
curl -X POST http://localhost:3001/api/recommend \
  -H "x-api-key: YOUR_API_KEY" -H "Content-Type: application/json" \
  -d '{"project_id": 12, "item_title": "The Matrix"}'
```

| Model type | Trained from | Send |
|---|---|---|
| Parameter-driven | One file with a target column | `item_title`, `filters`, or both |
| Content | Items file | `item_title` |
| Collaborative | Ratings file | `user_id` |
| Hybrid | Items and ratings files | `item_title`, `filters`, or both |

`filters` is an object of column names and wanted values, such as `{"mode": "air", "cost_per_kg": 5}`. `n` sets the number of results (1 to 50, 10 if left out).

With the same key, `GET /api/models` lists every trained model, and `GET /api/models/{id}` gives the items, users and filters a request to that model can use (up to 200 values each).

To go through all of this as a customer would, including the webhook, run the app in `webhook-demo/` (see its README).

## Main endpoints

**Auth:** `POST /auth/signup`, `POST /auth/login`, `GET /auth/google`

**ML backend** (full list at `http://localhost:8000/docs`): `POST /create-project/`, `GET /projects/`, `GET /project/{id}/status`, `GET /project/{id}/recommendations`, `POST /project/{id}/retrain`

**Webhooks:** `POST /api/apps/register`, `GET /api/apps`, `GET /api/apps/usage`, `GET /api/models`, `GET /api/models/{id}`, `POST /api/recommend`, `POST /api/events/{click|rating|skip|dwell}`, `GET /api/webhooks/metrics`

## Repository layout

```text
backend/
  auth/                 Express service
  back2/                FastAPI service
    saas_api.py           routes and training pipeline
    dynamic_recommender.py  MLflow wrapper that loads and serves every model type
    ParameterDriven.py, Content.py, Collaborative.py   the models
    superagent.py         chat message parsing
    experiment_service.py A/B experiments
  webhooks_services/    Express service, plus workers/ for the consumer and rollups
  agent_datasets/       sample logistics and supply chain CSVs
frontend/s/src/
  app/                  one folder per page (app/app/ is the signed-in part)
  scenes/               the 3D scenes
  components/, hooks/, context/
  api.js                every request to the three services
webhook-demo/           separate app that plays a customer: registers, asks for recommendations, receives webhooks
k8s/                    Kubernetes manifests
scripts/deploy/         deploy.sh, rollback.sh
scripts/dr/             backup.sh, restore.sh
```

## Deploy

CI publishes images to GHCR for each push to `main`, tagged with the commit SHA. On the server:

```bash
IMAGE_PREFIX=ghcr.io/<owner>/ scripts/deploy/deploy.sh <commit-sha>
IMAGE_PREFIX=ghcr.io/<owner>/ scripts/deploy/rollback.sh
```

`deploy.sh` goes back to the previous version if a service is not healthy. Set `JWT_SECRET`, `BACK2_INTERNAL_KEY` and `CORS_ORIGINS` in a `.env` file next to `docker-compose.yml`; the defaults are for development only. The service URLs in the frontend are fixed when its image is built, so set the `NEXT_PUBLIC_*` values in the build environment.

## More

- `ARCHITECTURE.md`: how the parts work together
- `KAFKA_SETUP.md`: running Kafka locally
- `PENDING_WORK.md`: status and roadmap
