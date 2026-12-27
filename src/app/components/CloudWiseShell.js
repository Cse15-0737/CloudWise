"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const sections = [
  {
    href: "/",
    label: "Overview",
    title: "Overview",
    subtitle: "Workload and infrastructure planning workspace",
  },
  {
    href: "/workload-configuration",
    label: "Workload Configuration",
    title: "Workload Configuration",
    subtitle: "Define the characteristics used for later analysis",
  },
  {
    href: "/recommendations",
    label: "Recommendations",
    title: "Recommendations",
    subtitle: "Service and deployment model guidance",
  },
  {
    href: "/cost-analysis",
    label: "Cost Analysis",
    title: "Cost Analysis",
    subtitle: "Monthly cloud cost comparison workspace",
  },
  {
    href: "/break-even-analysis",
    label: "On-Premise Break-Even",
    title: "On-Premise Break-Even",
    subtitle: "Investment recovery estimate using ABES Cloud rates",
  },
  {
    href: "/hybrid-infrastructure",
    label: "Hybrid Infrastructure",
    title: "Hybrid Infrastructure",
    subtitle: "Reserved and on-demand IaaS cost planning",
  },
  {
    href: "/elasticity-simulator",
    label: "Elasticity Simulator",
    title: "Elasticity Simulator",
    subtitle: "24-hour scaling analysis workspace",
  },
  {
    href: "/saved-scenarios",
    label: "Saved Scenarios",
    title: "Saved Scenarios",
    subtitle: "Scenario review and persistence workspace",
  },
  {
    href: "/scenario-comparison",
    label: "Scenario Comparison",
    title: "Scenario Comparison",
    subtitle: "Compare saved workloads, recommendations, costs, and elasticity",
  },
  {
    href: "/how-we-decide",
    label: "How We Decide",
    title: "How We Decide",
    subtitle: "Decision criteria and methodology",
  },
];

export default function CloudWiseShell({ children }) {
  const pathname = usePathname();
  const currentSection =
    sections.find((section) => section.href === pathname) ||
    (pathname.startsWith("/scenario/")
      ? sections.find((section) => section.href === "/saved-scenarios")
      : sections[0]);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <p className="wordmark">CloudWise</p>
          <p className="brand-caption">Cloud advisory workspace</p>
        </div>

        <p className="nav-caption">Workspace</p>
        <nav className="sidebar-nav" aria-label="Main navigation">
          <ul className="nav-list">
            {sections.map((section) => (
              <li key={section.href}>
                <Link
                  className="nav-link"
                  href={section.href}
                  aria-current={
                    currentSection.href === section.href ? "page" : undefined
                  }
                >
                  {section.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="sidebar-footer">
          <span className="sidebar-footer-label">Prototype</span>
          Sample workspace · estimates use fictional rates
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div>
            <p className="topbar-title">{currentSection.title}</p>
            <p className="topbar-subtitle">{currentSection.subtitle}</p>
          </div>
          <span className="sample-flag">Sample workspace</span>
        </header>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
