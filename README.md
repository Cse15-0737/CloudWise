"# CloudWise

## Project overview

CloudWise is an educational cloud service-model and cost advisor. It helps
students compare infrastructure choices using workload inputs, explainable
recommendation rules, and a consistent sample rate card.

**Problem statement:** choosing a cloud service and deployment model involves
trade-offs between workload needs, control, data location, elasticity, and cost.
CloudWise demonstrates those trade-offs in one small application without
claiming to provide production architecture advice or real provider quotes.

## Features

- Configure and review users, 24-hour traffic, storage, transfer, and
  infrastructure constraints.
- Get explainable service-model and deployment-model recommendations.
- Compare on-demand IaaS, reserved IaaS, PaaS, SaaS, and on-premise estimates.
- Simulate 24-hour PaaS scaling and compare fixed and scaled capacity.
- Save workload and result snapshots in Neon PostgreSQL; compare saved
  scenarios.
- Request a stateless estimate from `POST /api/estimate`.
- Compare on-premise investment break-even and mixed reserved/on-demand IaaS.
- Download a PDF report for a saved scenario.
- Check database connectivity with `GET /health`.

The On-Premise Break-Even and Hybrid Infrastructure pages reuse the reviewed
workload and the existing ABES Cloud cost engine. Break-even keeps hardware
purchase cost separate from monthly operating cost and includes shared storage
and transfer charges on both sides. Its cumulative projection assumes one
initial purchase and no hardware replacement during the selected horizon. The
hybrid planner splits the selected IaaS tier's monthly instance-hours and
applies the reserved discount only to the reserved share.

PDF reports use the saved scenario's original workload, recommendation, cost,
and elasticity snapshots. Their hybrid comparison is an illustrative 50%
reserved / 50% on-demand split, not a saved user selection. PDF generation is
local in the browser and does not include database credentials.

## Technology stack

- JavaScript application with Next.js App Router and React.
- Plain CSS; no Tailwind.
- Neon PostgreSQL through `@neondatabase/serverless`.
- jsPDF for browser-side PDF downloads.
- Node.js runtime for database-backed route handlers; `neon.ts` configures Neon
  services.

## Application architecture

1. Browser pages collect workload data and keep the reviewed input in the
   current browser session.
2. Shared JavaScript modules validate inputs and calculate recommendations,
   costs, and elasticity from the central ABES rate card.
3. `/api/estimate` runs those calculations without reading or writing Neon.
   `/api/scenarios` uses the server-only scenario database utility for
   persistence; `/health` runs a database connectivity check.
4. Neon stores saved scenario inputs and result snapshots as JSONB. The
   scenario comparison reads those snapshots, while the PDF is generated in
   the browser from a saved scenario.

## Fictional ABES Cloud pricing assumptions

All amounts below are fictional INR estimates maintained in
`src/app/lib/costRates.js`; they are not quotes from a real provider.

| Resource | Sample price and capacity |
| --- | --- |
| IaaS Small / Medium / Large | ₹4 / ₹8 / ₹16 per instance-hour; 100 / 200 / 400 requests per second |
| Reserved IaaS | 40% discount applied to reserved compute hours |
| PaaS | ₹6 per instance-hour; 150 requests per second per instance |
| SaaS | ₹150 per user per month |
| On-premise server | ₹240,000 purchase cost; 36-month amortisation; ₹3,000 monthly upkeep per server; 400 requests per second per server |
| Storage | ₹2 per GB per month |
| Outgoing data transfer | ₹5 per GB |
| Calculation month | 720 billed hours and 30 days; target utilisation is 70% |

The calculation engine uses the target utilisation when estimating required
capacity. The rates, utilization, billing month, and simulations are simplified
educational assumptions.

## Getting started

1. Install the Neon CLI with `npm i -g neon@latest` and authenticate with
   `neon login`.
2. Select or create your own Neon organization, project, and branch with
   `neon init`, then run `neon deploy` to apply the service configuration in
   `neon.ts`. Do not reuse another environment's production connection details.
3. If the `scenarios` table has not been created on your branch, apply
   `database/schema.sql` using the Neon SQL Editor or another trusted SQL
   client.
4. Install dependencies from the lock file and start the development server:

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Environment variables

The application requires `DATABASE_URL`, the pooled PostgreSQL connection
string for the selected Neon branch. `neon deploy` can write this value to
`.env.local`. If setting it manually, create `.env.local` in the project root
and replace the placeholders with values from your own Neon project:

```dotenv
DATABASE_URL=<pooled Neon connection string>
DATABASE_URL_UNPOOLED=<direct Neon connection string; optional for the app>
```

The app's database utility uses `DATABASE_URL`; `DATABASE_URL_UNPOOLED` is
available for administrative or migration tooling and is not required by the
application. Do not commit `.env.local` or paste real connection strings into
source code. The `.env.local` file and other environment files are ignored by
Git. The blank `.env.example` template is safe to track; never put real
connection strings in it.

Run `npm test` for the focused estimate, scenario-comparison, break-even,
hybrid, and PDF tests. `npm run lint` checks the source, and `npm run build`
creates the production build.

## REST estimate API

`POST /api/estimate` is a public, stateless JSON endpoint. It runs the existing
CloudWise recommendation, cost, and elasticity calculations in the Next.js
server. It does not read or write Neon. Estimates use the fictional ABES Cloud
rate card and are not real provider quotes.

Send `Content-Type: application/json` and a JSON object with a `workload`
property. Numeric fields accept numbers or numeric strings, matching the
workload form. `osControl` and `campusData` must be actual JSON booleans.
`softwareType` and `deploymentScope` are also required because the current
recommendation rules use them. `trafficTemplate` is optional.

```http
### Estimate a workload
POST http://localhost:3000/api/estimate
Content-Type: application/json

{
  "workload": {
    "expectedUsers": 250,
    "hourlyTraffic": [10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10],
    "storageGb": 25,
    "monthlyTransferGb": 60,
    "osControl": false,
    "campusData": false,
    "softwareType": "custom-application",
    "deploymentScope": "general-public",
    "trafficTemplate": "custom"
  }
}
```

In VS Code, save the request in a `.http` file and use the REST Client
extension's **Send Request** action, or send the same method, URL, header, and
body with another REST client.

A successful request returns HTTP 200. The response includes selected
recommendations and their reasons, all five cost options with compute, storage,
transfer, and total monthly costs, an elasticity summary, and the assumptions
used. This compact example omits the per-option formula and capacity labels and
some rate-card detail included in the full response:

```json
{
  "success": true,
  "recommendations": {
    "service": {
      "model": "PaaS",
      "reason": "A custom application was selected and OS-level control is not required, so a managed application platform is the closest match.",
      "description": "Platform as a Service lets a team develop and run a custom application while the provider manages infrastructure and runtime."
    },
    "deployment": {
      "model": "Public",
      "reason": "The workload is for general public access and has no campus-only data restriction, so Public is selected.",
      "description": "Infrastructure is hosted on public cloud resources and is suitable for general-purpose workloads.",
      "warning": ""
    }
  },
  "costs": {
    "options": [
      {
        "id": "on-demand-iaas",
        "name": "On-demand IaaS",
        "computeCost": 2880,
        "computeCostLabel": "Compute cost",
        "storageCost": 50,
        "transferCost": 300,
        "totalMonthlyCost": 3230
      },
      {
        "id": "reserved-iaas",
        "name": "Reserved IaaS",
        "computeCost": 1728,
        "computeCostLabel": "Reserved compute cost",
        "storageCost": 50,
        "transferCost": 300,
        "totalMonthlyCost": 2078
      },
      {
        "id": "paas",
        "name": "PaaS",
        "computeCost": 4320,
        "computeCostLabel": "Compute cost",
        "storageCost": 50,
        "transferCost": 300,
        "totalMonthlyCost": 4670
      },
      {
        "id": "saas",
        "name": "SaaS",
        "computeCost": 37500,
        "computeCostLabel": "Subscription cost",
        "storageCost": 50,
        "transferCost": 300,
        "totalMonthlyCost": 37850
      },
      {
        "id": "on-premise",
        "name": "On-premise",
        "computeCost": 9666.666666666668,
        "computeCostLabel": "Server cost",
        "storageCost": 50,
        "transferCost": 300,
        "totalMonthlyCost": 10016.666666666668
      }
    ]
  },
  "elasticity": {
    "peakTraffic": 10,
    "peakRequiredInstances": 1,
    "breachHours": 0,
    "wastePercentage": 0,
    "fixedMonthlyCost": 4320,
    "scaledMonthlyCost": 4320,
    "monthlySavings": 0,
    "monthlySavingsPercentage": 0
  },
  "assumptions": {
    "rateCard": "Fictional ABES Cloud",
    "currency": "INR",
    "monthDays": 30,
    "monthlyBillingHours": 720,
    "targetUtilisation": 0.7,
    "storageRatePerGbPerMonth": 2,
    "dataTransferOutRatePerGb": 5,
    "reservedIaasDiscount": 0.4,
    "elasticitySimulationHours": 24
  }
}
```

Invalid requests return HTTP 400 with a readable field-specific `errors` list.
Examples include an empty body, malformed JSON, a non-positive whole-number
`expectedUsers`, a traffic array other than 24 values, negative resource or
traffic values, and non-boolean `osControl` / `campusData`. To keep estimates
safe, the endpoint caps users at 10 million, traffic at 1 million requests per
second per hour, and storage and monthly transfer at 10 million GB each.
Unexpected calculation failures return HTTP 500 without exposing internal
details.

## Production health endpoint

`GET /health` executes `SELECT 1` through the server-side Neon client. Its JSON
includes the database status, roll number, problem, and deployed commit SHA
(`VERCEL_GIT_COMMIT_SHA` or `GITHUB_SHA`; `null` when neither is set):

| HTTP status | JSON body | Meaning |
| --- | --- | --- |
| 200 | `{"status":"healthy","roll-no":"2500320100312","problem":"Problem No. 2 - CloudWise","commit":"<sha>"}` | The database query succeeded |
| 503 | `{"status":"unhealthy","roll-no":"2500320100312","problem":"Problem No. 2 - CloudWise","commit":"<sha>"}` | The database is unavailable or not configured |

The endpoint does not return database error messages, credentials, or stack
traces. Replace `<sha>` with `null` if neither commit environment variable is
set.

Test it locally with:

```powershell
curl.exe -i http://localhost:3000/health
```

## Neon database

The `scenarios` table, defined in `database/schema.sql`, stores a scenario
identifier and name, JSONB workload/recommendation/cost/simulation snapshots,
and creation/update timestamps. The server-side
`src/app/lib/scenarioDatabase.js` utility uses parameterized Neon queries and
requires `DATABASE_URL`. No user identity or row ownership is currently
implemented.

Scenario persistence routes are `GET` and `POST /api/scenarios`, plus `GET`
and `DELETE /api/scenarios/[id]`. These routes require the database and
currently have no authentication or per-user access control.

## Deployment

No hosting platform is configured by this repository. For a Node.js host that
supports Next.js App Router:

1. Create or select a Neon project and branch, then apply `database/schema.sql`.
2. Set `DATABASE_URL` in the host's server-side environment settings. Keep the
   value out of Git and browser/client-side environment variables.
3. Install from the lock file, run `npm run build`, and start with `npm start`.
4. Request `/health` after deployment and confirm HTTP 200 before using
   database-backed features.

Configure the deployment environment separately from local `.env.local`.
Do not run `neon deploy` against a production project unless you intend to
apply that project's Neon service configuration.

## Limitations and security notes

- ABES Cloud rates and calculation assumptions are fictional and simplified.
- The elasticity simulator repeats a 24-hour pattern for a 30-day estimate;
  actual traffic, provider billing, commitments, taxes, and outages may differ.
- Recommendations are explainable educational rules, not a substitute for a
  security, compliance, or production architecture review.
- **Saved-scenario API routes do not authenticate callers or enforce scenario
  ownership.** Anyone who can reach the deployed routes can list, create,
  retrieve, and delete scenario records. Add authentication and authorization
  before exposing a deployment containing real or sensitive scenario data to
  untrusted users.
- `GET /health` is intentionally public and reveals only a generic status.

## Project structure

```text
CloudWise/
├─ database/
│  └─ schema.sql
├─ src/
│  └─ app/
│     ├─ api/
│     │  ├─ estimate/route.js
│     │  └─ scenarios/
│     │     ├─ route.js
│     │     └─ [id]/route.js
│     ├─ break-even-analysis/page.js
│     ├─ components/
│     ├─ cost-analysis/page.js
│     ├─ elasticity-simulator/page.js
│     ├─ health/route.js
│     ├─ hooks/
│     ├─ hybrid-infrastructure/page.js
│     ├─ how-we-decide/page.js
│     ├─ lib/
│     ├─ recommendations/page.js
│     ├─ saved-scenarios/page.js
│     ├─ scenario/[id]/page.js
│     ├─ scenario-comparison/page.js
│     ├─ workload-configuration/page.js
│     ├─ globals.css
│     ├─ layout.js
│     ├─ not-found.js
│     └─ page.js
├─ tests/
├─ .gitignore
├─ .env.example
├─ AGENTS.md
├─ eslint.config.mjs
├─ jsconfig.json
├─ neon.ts
├─ next.config.mjs
├─ package.json
├─ package-lock.json
└─ README.md
```

- `src/app/` is the Next.js App Router. A folder with `page.js` creates a page
  route; a `route.js` file creates an API endpoint.
- `src/app/components/` holds reusable forms, tables, and feature views.
- `src/app/hooks/` holds the browser hook that loads and validates the reviewed
  workload.
- `src/app/lib/` holds recommendation rules, pricing data, calculations,
  database access, validation, and PDF report generation.
- `src/app/api/` contains the estimate and saved-scenario HTTP handlers;
  `src/app/health/` contains the database health endpoint.
- `database/` contains the SQL table definition. `tests/` contains focused
  tests for calculations, API input validation, comparisons, and bonus features.
- Root configuration files define dependencies, scripts, linting, JavaScript
  aliases, Next.js settings, and Neon project policy. `.env.example` is a
  blank template; local `.env.local` is ignored and should contain your own
  Neon connection string.

The project keeps the component and calculation folders flat because each
contains a manageable number of clearly named files. This avoids extra
subfolders and barrel files that would add navigation without improving clarity.
