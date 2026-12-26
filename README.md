"# CloudWise

A Service-Model and Cost Advisor. The workload configuration page collects
user-entered inputs and displays a review summary. Recommendations use
explainable rules, and the Cost Analysis page calculates simulated monthly
estimates from the fictional ABES Cloud rate card. The Elasticity Simulator
replays the reviewed 24-hour traffic pattern and compares fixed and scaled
PaaS capacity. Reviewed inputs remain in the current browser session.
Dashboard values remain examples; scenario storage is not implemented.

## Getting started

Install dependencies and start the development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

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
- `src/app/how-we-decide/page.js` documents rule priority and worked examples.
- `src/app/globals.css` contains the color variables, dashboard layout, tables,
  and responsive styles.
- Route folders under `src/app/` contain Workload Configuration,
  Recommendations, Cost Analysis, Elasticity Simulator, Saved Scenarios, and
  How We Decide.
