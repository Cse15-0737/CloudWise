"# CloudWise

A Service-Model and Cost Advisor. The workload configuration page collects
user-entered inputs and displays a review summary. Dashboard values are examples;
recommendations, cost estimates, simulations, and scenario storage are not
implemented.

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
- `src/app/globals.css` contains the color variables, dashboard layout, tables,
  and responsive styles.
- Route folders under `src/app/` contain Workload Configuration,
  Recommendations, Cost Analysis, Elasticity Simulator, Saved Scenarios, and
  How We Decide.
