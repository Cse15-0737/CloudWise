"# CloudWise

A Service-Model and Cost Advisor. The workload configuration page collects
user-entered inputs and displays a review summary. Recommendations use
explainable rules, and the Cost Analysis page calculates simulated monthly
estimates from the fictional ABES Cloud rate card. The Elasticity Simulator
replays the reviewed 24-hour traffic pattern and compares fixed and scaled
PaaS capacity. Reviewed inputs remain in the current browser session. Saved
scenarios are independent snapshots stored in Neon PostgreSQL.

The On-Premise Break-Even and Hybrid Infrastructure pages reuse the reviewed
workload and the existing ABES Cloud cost engine. Break-even keeps hardware
purchase cost separate from monthly operating cost and includes shared storage
and transfer charges on both sides. The hybrid planner splits the selected
IaaS tier's monthly instance-hours and applies the reserved discount only to
the reserved share. Both are estimates based on fictional prices.
The cumulative break-even projection assumes the initial hardware purchase is
made once and does not model hardware replacement during the selected horizon.

Open a saved scenario to download a PDF report. The report uses that saved
scenario's original workload, recommendation, cost, and elasticity snapshots.
Its break-even tables use the ABES hardware and upkeep assumptions; its hybrid
section is an explicitly illustrative 50% reserved / 50% on-demand split.
Report generation is local in the browser and does not include database or
environment credentials.

## Getting started

1. Install the Neon CLI with `npm i -g neon@latest` and authenticate with
   `neon login`.
2. For a fresh checkout, run
   `neon init -y --org-id org-aged-bread-37327108 --project-id curly-cell-35855740 --branch production --services postgres`,
   then `neon deploy`. Deploy applies `neon.ts` and pulls `DATABASE_URL`
   (pooled, for app queries) and `DATABASE_URL_UNPOOLED` into `.env.local`.
   Keep that file private; it is ignored by Git.
3. If the scenario table has not been created yet, run `database/schema.sql` on
   the production branch in the Neon SQL Editor.
4. Install dependencies and start the development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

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

## Project structure

- `src/app/page.js` contains the infrastructure overview dashboard.
- `src/app/layout.js` wraps each route in the shared application shell.
- `src/app/components/CloudWiseShell.js` contains the sidebar navigation and
  current-section header.
- `src/app/components/SectionPlaceholder.js` renders the not-yet-implemented
  section pages.
- `src/app/components/WorkloadConfigurationForm.js` manages the workload form,
  traffic templates, validation, and review summary.
- `src/app/components/RecommendationsView.js` reads the reviewed workload and
  presents the selected models, reasons, alternatives, and any conflict warning.
- `src/app/lib/recommendations.js` validates reviewed data and contains the
  service-model and deployment-model decision rules.
- `src/app/components/CostAnalysisView.js` reads the same reviewed workload and
  displays the five monthly cost estimates and calculation breakdowns.
- `src/app/lib/costCalculations.js` calculates instance counts and monthly
  totals separately from the page presentation.
- `src/app/lib/costRates.js` centralizes the fictional ABES Cloud rate card and
  system assumptions used by the calculation engine and simulator.
- `src/app/components/ElasticitySimulatorView.js` visualizes the hourly traffic,
  active capacity, scaling actions, breach hours, and monthly cost comparison.
- `src/app/lib/elasticitySimulation.js` simulates per-hour PaaS scaling, capacity
  breaches, fixed provisioning waste, and estimated monthly savings.
- `src/app/lib/scenarioDatabase.js` validates scenario input and performs
  server-side, parameterized Neon queries.
- `src/app/api/scenarios/` contains the save, list, retrieve, and delete route
  handlers.
- `src/app/components/SaveScenarioForm.js` saves the reviewed workload and its
  calculated results as a snapshot.
- `src/app/components/SavedScenariosView.js` lists saved records and supports
  confirmed deletion.
- `src/app/components/ScenarioComparisonView.js` compares two saved scenarios
  using the existing scenario API and stored calculation snapshots.
- `src/app/scenario-comparison/page.js` provides the Scenario Comparison route.
- `src/app/lib/scenarioComparison.js` calculates workload, cost, and elasticity
  differences while treating missing saved data as unavailable.
- `src/app/lib/estimateWorkload.js` validates REST estimate requests and maps
  boolean constraints to the existing recommendation input values.
- `src/app/api/estimate/route.js` calculates a stateless estimate without
  reading or writing Neon.
- `src/app/components/ScenarioDetailView.js` displays the saved inputs and
  original recommendation, cost, and simulation results, with a PDF report
  download action.
- `src/app/lib/breakEvenAnalysis.js` calculates initial on-premise investment,
  monthly operating savings, break-even period, and cumulative expenditure.
- `src/app/break-even-analysis/page.js` and
  `src/app/components/BreakEvenAnalysisView.js` provide the break-even page and
  its cumulative cost chart and table.
- `src/app/lib/hybridInfrastructure.js` validates allocations and compares
  mixed reserved/on-demand IaaS costs with the full alternatives.
- `src/app/hybrid-infrastructure/page.js` and
  `src/app/components/HybridInfrastructureView.js` provide the hybrid planner.
- `src/app/lib/scenarioPdfReport.js` creates printable PDF reports from saved
  scenario snapshots; `src/app/components/DownloadScenarioReportButton.js`
  triggers the browser download.
- `src/app/scenario/[id]/page.js` loads an individual scenario directly from
  Neon when its shareable URL is opened.
- `database/schema.sql` creates the PostgreSQL `scenarios` table and JSONB
  columns.
- `src/app/how-we-decide/page.js` documents rule priority and worked examples.
- `src/app/globals.css` contains the color variables, dashboard layout, tables,
  and responsive styles.
- Route folders under `src/app/` contain Workload Configuration,
  Recommendations, Cost Analysis, Elasticity Simulator, Saved Scenarios, and
  How We Decide.
