export default function Home() {
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="page-kicker">CloudWise / Sample workspace</p>
          <h1>Cloud Infrastructure Overview</h1>
          <p className="page-description">
            Review workload context, compare cloud service models, and prepare
            infrastructure decisions in one structured workspace.
          </p>
        </div>
      </div>

      <p className="demo-notice">
        The overview values are demonstrations. Rule-based model guidance is
        available after a workload review. Workload-based cost estimates use
        the fictional rate card; scaling results are not calculated.
      </p>

      <section className="metrics-grid" aria-label="Sample overview values">
        <article className="metric-block">
          <span className="metric-label">Selected workload</span>
          <strong className="metric-value">Web application</strong>
          <span className="metric-note">Sample workload</span>
        </article>
        <article className="metric-block">
          <span className="metric-label">Recommended service model</span>
          <strong className="metric-value">PaaS</strong>
          <span className="metric-note">Demonstration value</span>
        </article>
        <article className="metric-block">
          <span className="metric-label">Recommended deployment model</span>
          <strong className="metric-value">Public cloud</strong>
          <span className="metric-note">Demonstration value</span>
        </article>
        <article className="metric-block">
          <span className="metric-label">Estimated monthly cost</span>
          <strong className="metric-value">—</strong>
          <span className="metric-note">Review workload to calculate</span>
        </article>
      </section>

      <div className="dashboard-grid">
        <section className="panel panel-half" aria-labelledby="workload-title">
          <div className="panel-header">
            <h2 id="workload-title">Workload summary</h2>
            <span className="panel-index">01 / Sample</span>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <tbody>
                <tr>
                  <td>Workload type</td>
                  <td>Web application</td>
                </tr>
                <tr>
                  <td>Traffic pattern</td>
                  <td>Variable · sample</td>
                </tr>
                <tr>
                  <td>Data sensitivity</td>
                  <td>Standard · sample</td>
                </tr>
                <tr>
                  <td>Availability target</td>
                  <td>Not configured</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section
          className="panel panel-half"
          aria-labelledby="models-title"
        >
          <div className="panel-header">
            <h2 id="models-title">Service and deployment models</h2>
            <span className="panel-index">02 / Sample</span>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Model</th>
                  <th scope="col">Example selection</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Service</td>
                  <td>Platform as a Service (PaaS)</td>
                </tr>
                <tr>
                  <td>Deployment</td>
                  <td>Public cloud</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="table-note">
            Overview selections are examples. Review your workload for
            rule-based model recommendations.
          </p>
        </section>

        <section className="panel panel-wide" aria-labelledby="cost-title">
          <div className="panel-header">
            <h2 id="cost-title">Cloud cost comparison preview</h2>
            <span className="panel-index">03 / Sample preview</span>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Service model</th>
                  <th scope="col">Monthly estimate</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>IaaS</td>
                  <td>—</td>
                  <td>Not calculated</td>
                </tr>
                <tr>
                  <td>PaaS</td>
                  <td>—</td>
                  <td>Not calculated</td>
                </tr>
                <tr>
                  <td>SaaS</td>
                  <td>—</td>
                  <td>Not calculated</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="table-note">
            This dashboard preview is sample content. Review a workload to see
            calculations in Cost Analysis.
          </p>
        </section>

        <section className="panel panel-narrow" aria-labelledby="scaling-title">
          <div className="panel-header">
            <h2 id="scaling-title">24-hour scaling preview</h2>
            <span className="panel-index">04 / Inactive</span>
          </div>
          <div className="timeline-body">
            <p className="timeline-caption">
              Capacity timeline · no simulation has been run.
            </p>
            <div className="timeline-empty">
              Scaling output will appear here when the simulator is implemented.
            </div>
            <div className="timeline-axis" aria-label="24-hour timeline">
              <span>00:00</span>
              <span>06:00</span>
              <span>12:00</span>
              <span>18:00</span>
              <span>24:00</span>
            </div>
          </div>
        </section>

        <section className="panel panel-full" aria-labelledby="scenarios-title">
          <div className="panel-header">
            <h2 id="scenarios-title">Recent scenarios</h2>
            <span className="panel-meta">Saved scenarios are not connected</span>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Scenario</th>
                  <th scope="col">Workload</th>
                  <th scope="col">Updated</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td colSpan="4">No saved scenarios available.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
