export default function SectionPlaceholder({ title, description }) {
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="page-kicker">CloudWise / Workspace</p>
          <h1>{title}</h1>
          <p className="page-description">{description}</p>
        </div>
      </div>

      <section className="placeholder-panel" aria-labelledby="section-status">
        <div className="placeholder-panel-header">
          <h2 id="section-status">Section status</h2>
          <span className="placeholder-label">Visual placeholder</span>
        </div>
        <div className="placeholder-panel-body">
          <div className="section-status">
            <span className="section-status-label">Implementation</span>
            <span className="section-status-value">Not available yet</span>
          </div>
          <p className="placeholder-copy">
            This page establishes the navigation and layout only. No inputs,
            calculations, saved data, or simulated results are active here.
          </p>
        </div>
      </section>
    </>
  );
}
