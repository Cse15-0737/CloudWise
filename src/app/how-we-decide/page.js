import Link from "next/link";

const serviceRules = [
  {
    priority: "1",
    condition: "OS-level control is required",
    result: "IaaS",
    explanation:
      "IaaS provides control over virtual machines, operating systems, and infrastructure. This rule takes priority over the software-type selection.",
  },
  {
    priority: "2",
    condition: "OS control is not required; ready-made software is selected",
    result: "SaaS",
    explanation:
      "SaaS provides the complete software product as a service.",
  },
  {
    priority: "3",
    condition: "OS control is not required; a custom application is selected",
    result: "PaaS",
    explanation:
      "PaaS provides a managed infrastructure and runtime for developing and running a custom application.",
  },
];

const deploymentRules = [
  {
    priority: "1",
    condition: "Shared by multiple institutions",
    result: "Community",
    explanation:
      "The infrastructure is shared among institutions or organisations with common requirements.",
  },
  {
    priority: "2",
    condition:
      "Public-facing application with protected internal data (unless shared-institution rule matched first)",
    result: "Hybrid",
    explanation:
      "Public-facing services use public infrastructure while protected data is kept on private infrastructure.",
  },
  {
    priority: "3",
    condition:
      "Dedicated use by one organisation, or data must remain on campus",
    result: "Private",
    explanation:
      "Private infrastructure is dedicated to one organisation and is selected when campus-only data is required.",
  },
  {
    priority: "4",
    condition: "No previous rule applies",
    result: "Public",
    explanation:
      "Public cloud resources are used for general-purpose workloads without a campus-only restriction.",
  },
];

const examples = [
  {
    inputs: "OS control: Yes; software type: ready-made",
    service: "IaaS",
    deployment: "Based on deployment scope and campus data answer",
    note: "OS-level control has priority in the service-model rules.",
  },
  {
    inputs: "OS control: No; custom application",
    service: "PaaS",
    deployment: "Based on deployment scope and campus data answer",
    note: "A managed runtime fits the custom-application input.",
  },
  {
    inputs: "OS control: No; ready-made software",
    service: "SaaS",
    deployment: "Based on deployment scope and campus data answer",
    note: "The complete product is used as a service.",
  },
  {
    inputs: "Shared institutions; campus-only data: Yes",
    service: "Based on software type and OS control",
    deployment: "Community + warning",
    note: "Community has first priority; the campus restriction is called out for review.",
  },
  {
    inputs: "General public access; campus-only data: Yes",
    service: "Based on software type and OS control",
    deployment: "Private + warning",
    note: "The campus restriction selects Private; the public-access conflict is shown.",
  },
];

function RulesTable({ title, rows }) {
  return (
    <section className="decision-section" aria-labelledby={`${title}-heading`}>
      <div className="decision-section-heading">
        <p className="page-kicker">Decision rules</p>
        <h2 id={`${title}-heading`}>{title}</h2>
      </div>
      <div className="table-wrap">
        <table className="data-table decision-table">
          <thead>
            <tr>
              <th scope="col">Priority</th>
              <th scope="col">Condition</th>
              <th scope="col">Recommendation</th>
              <th scope="col">Reason</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.priority}>
                <td>{row.priority}</td>
                <td>{row.condition}</td>
                <td>{row.result}</td>
                <td>{row.explanation}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function HowWeDecidePage() {
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="page-kicker">CloudWise / Method</p>
          <h1>How We Decide</h1>
          <p className="page-description">
            Each recommendation follows a short, ordered set of rules. The
            engine does not use machine learning, pricing data, or performance
            scores.
          </p>
        </div>
      </div>

      <p className="recommendation-method-note">
        Rules run from highest to lowest priority. Once a condition matches,
        that model is selected. If deployment answers conflict, the higher
        priority rule still determines the model and CloudWise displays a warning.
      </p>

      <div className="decision-sections">
        <RulesTable title="Service-model rules" rows={serviceRules} />
        <RulesTable title="Deployment-model rules" rows={deploymentRules} />

        <section className="decision-section" aria-labelledby="examples-heading">
          <div className="decision-section-heading">
            <p className="page-kicker">Worked cases</p>
            <h2 id="examples-heading">Examples</h2>
          </div>
          <div className="table-wrap">
            <table className="data-table decision-table">
              <thead>
                <tr>
                  <th scope="col">Example inputs</th>
                  <th scope="col">Service result</th>
                  <th scope="col">Deployment result</th>
                  <th scope="col">Why</th>
                </tr>
              </thead>
              <tbody>
                {examples.map((example) => (
                  <tr key={example.inputs}>
                    <td>{example.inputs}</td>
                    <td>{example.service}</td>
                    <td>{example.deployment}</td>
                    <td>{example.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <p className="method-link-note">
          Enter or update inputs on{" "}
          <Link href="/workload-configuration">Workload Configuration</Link> to
          see a result based on your workload.
        </p>
      </div>
    </>
  );
}
