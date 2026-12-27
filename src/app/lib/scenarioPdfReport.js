import { jsPDF } from "jspdf";
import { ABES_CLOUD_RATES } from "./costRates";
import { getBreakEvenAnalysis } from "./breakEvenAnalysis";
import { calculateHybridInfrastructure } from "./hybridInfrastructure";

const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const LEFT = 16;
const RIGHT = 16;
const CONTENT_WIDTH = PAGE_WIDTH - LEFT - RIGHT;
const BOTTOM = 281;
const TEXT_COLOR = [23, 23, 23];
const MUTED_COLOR = [92, 92, 92];
const YELLOW_COLOR = [214, 184, 73];
const LIGHT_COLOR = [248, 248, 245];

function cleanText(value) {
  if (value === null || value === undefined || value === "") {
    return "Unavailable";
  }

  return String(value)
    .normalize("NFKD")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim() || "Unavailable";
}

function numberText(value, suffix = "") {
  const number = Number(value);
  return Number.isFinite(number)
    ? `${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(number)}${suffix}`
    : "Unavailable";
}

function currencyText(value) {
  const number = Number(value);
  return Number.isFinite(number)
    ? `INR ${new Intl.NumberFormat("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(number)}`
    : "Unavailable";
}

function yesNo(value) {
  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  return cleanText(value);
}

function hybridDifferenceText(difference, alternativeName) {
  if (difference.equalCost) {
    return `Same monthly cost as ${alternativeName}`;
  }

  const amount = currencyText(Math.abs(difference.amount));
  return difference.hybridIsCheaper
    ? `Hybrid saves ${amount} vs ${alternativeName}`
    : `Hybrid costs ${amount} more than ${alternativeName}`;
}

export function createScenarioReportPdf(scenario, reportDate = new Date()) {
  const pdf = new jsPDF({ unit: "mm", format: "a4", compress: false });
  const scenarioName = cleanText(scenario?.name);
  let y = 18;

  function drawRunningHeader() {
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.setTextColor(...MUTED_COLOR);
    pdf.text(`CLOUDWISE SCENARIO REPORT  /  ${scenarioName}`, LEFT, 11);
    pdf.setDrawColor(...YELLOW_COLOR);
    pdf.setLineWidth(0.5);
    pdf.line(LEFT, 14, PAGE_WIDTH - RIGHT, 14);
    y = 21;
  }

  function startNewPage() {
    pdf.addPage();
    drawRunningHeader();
  }

  function ensureSpace(height) {
    if (y + height > BOTTOM) {
      startNewPage();
    }
  }

  function addParagraph(value, options = {}) {
    const text = cleanText(value);
    const fontSize = options.fontSize || 9;
    const lineHeight = options.lineHeight || 4.5;
    const indent = options.indent || 0;
    pdf.setFont("helvetica", options.bold ? "bold" : "normal");
    pdf.setFontSize(fontSize);
    pdf.setTextColor(...(options.color || TEXT_COLOR));
    const lines = pdf.splitTextToSize(text, CONTENT_WIDTH - indent);

    for (let index = 0; index < lines.length; index += 1) {
      ensureSpace(lineHeight);
      pdf.text(lines[index], LEFT + indent, y);
      y += lineHeight;
    }

    if (options.spaceAfter !== false) {
      y += options.gap === undefined ? 2 : options.gap;
    }
  }

  function addSection(title) {
    ensureSpace(14);
    y += 3;
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(11);
    pdf.setTextColor(...TEXT_COLOR);
    pdf.text(cleanText(title).toUpperCase(), LEFT, y);
    y += 2;
    pdf.setDrawColor(...YELLOW_COLOR);
    pdf.setLineWidth(0.7);
    pdf.line(LEFT, y, LEFT + CONTENT_WIDTH, y);
    y += 6;
  }

  function addTable(headers, rows, requestedWidths) {
    const totalRequested = requestedWidths.reduce(
      (total, width) => total + width,
      0,
    );
    const widths = requestedWidths.map(
      (width) => (width / totalRequested) * CONTENT_WIDTH,
    );
    const headerHeight = 8;
    const padding = 2;
    const lineHeight = 3.8;

    function drawHeader() {
      pdf.setFillColor(8, 8, 8);
      pdf.rect(LEFT, y, CONTENT_WIDTH, headerHeight, "F");
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(7.5);
      pdf.setTextColor(255, 255, 255);
      let x = LEFT;
      headers.forEach((header, index) => {
        const lines = pdf.splitTextToSize(
          cleanText(header),
          widths[index] - padding * 2,
        );
        pdf.text(lines, x + padding, y + 3.1);
        x += widths[index];
      });
      y += headerHeight;
    }

    ensureSpace(headerHeight + 8);
    drawHeader();

    rows.forEach((row, rowIndex) => {
      const cellLines = row.map((cell, index) =>
        pdf.splitTextToSize(
          cleanText(cell),
          widths[index] - padding * 2,
        ),
      );
      const rowHeight =
        Math.max(1, ...cellLines.map((lines) => lines.length)) * lineHeight +
        padding * 2;

      if (y + rowHeight > BOTTOM) {
        startNewPage();
        drawHeader();
      }

      let x = LEFT;
      if (rowIndex % 2 === 0) {
        pdf.setFillColor(...LIGHT_COLOR);
        pdf.rect(LEFT, y, CONTENT_WIDTH, rowHeight, "F");
      }
      pdf.setDrawColor(216, 216, 211);
      pdf.setLineWidth(0.2);
      pdf.line(LEFT, y + rowHeight, LEFT + CONTENT_WIDTH, y + rowHeight);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(7.5);
      pdf.setTextColor(...TEXT_COLOR);
      cellLines.forEach((lines, index) => {
        pdf.text(lines, x + padding, y + padding + 2.8);
        if (index > 0) {
          pdf.line(x, y, x, y + rowHeight);
        }
        x += widths[index];
      });
      y += rowHeight;
    });

    y += 3;
  }

  drawRunningHeader();

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(21);
  pdf.setTextColor(...TEXT_COLOR);
  pdf.text("CloudWise", LEFT, y + 6);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(12);
  pdf.text("Scenario Report", LEFT, y + 13);
  pdf.setFontSize(9);
  pdf.setTextColor(...MUTED_COLOR);
  pdf.text(`Report date: ${cleanText(reportDate.toLocaleDateString("en-IN"))}`, LEFT, y + 19);
  y += 27;

  addSection("Scenario");
  addTable(
    ["Field", "Saved value"],
    [
      ["Scenario name", scenario?.name],
      ["Saved scenario ID", scenario?.id],
      ["Expected users", numberText(scenario?.workloadData?.expectedUsers)],
      ["Peak hourly traffic", `${numberText(
        Array.isArray(scenario?.workloadData?.hourlyTraffic)
          ? Math.max(...scenario.workloadData.hourlyTraffic.map(Number))
          : NaN,
      )} req/s`],
      ["Storage requirement", `${numberText(scenario?.workloadData?.storageGb)} GB`],
      ["Monthly data transfer", `${numberText(scenario?.workloadData?.monthlyTransferGb)} GB`],
      ["OS-level control", yesNo(scenario?.workloadData?.osControl)],
      ["Campus-only data", yesNo(scenario?.workloadData?.campusData)],
    ],
    [35, 65],
  );

  const hourlyTraffic = Array.isArray(scenario?.workloadData?.hourlyTraffic)
    ? scenario.workloadData.hourlyTraffic
    : [];
  addParagraph(
    `Hourly requests per second (00:00-23:00): ${
      hourlyTraffic.length === 24
        ? hourlyTraffic.map((value) => numberText(value)).join(", ")
        : "Complete 24-hour traffic data is unavailable."
    }`,
    { fontSize: 8 },
  );

  addSection("Recommendations");
  const recommendations = scenario?.recommendationData || {};
  addTable(
    ["Recommendation", "Selected model", "Reason"],
    [
      [
        "Service model",
        recommendations.service?.model,
        recommendations.service?.reason,
      ],
      [
        "Deployment model",
        recommendations.deployment?.model,
        recommendations.deployment?.reason,
      ],
    ],
    [20, 25, 55],
  );

  addSection("Monthly cost options");
  const costOptions = Array.isArray(scenario?.costData?.options)
    ? scenario.costData.options
    : [];
  const expectedOptionIds = [
    ["on-demand-iaas", "On-demand IaaS"],
    ["reserved-iaas", "Reserved IaaS"],
    ["paas", "PaaS"],
    ["saas", "SaaS"],
    ["on-premise", "On-premise"],
  ];
  addTable(
    ["Option", "Compute / subscription", "Storage", "Transfer", "Monthly total"],
    expectedOptionIds.map(([id, name]) => {
      const option = costOptions.find((item) => item?.id === id);
      return [
        option?.name || name,
        currencyText(option?.baseCost),
        currencyText(option?.storageCost),
        currencyText(option?.transferCost),
        currencyText(option?.totalCost),
      ];
    }),
    [24, 21, 17, 17, 21],
  );
  costOptions.forEach((option) => {
    if (Array.isArray(option?.tierCosts) && option.tierCosts.length > 0) {
      addParagraph(
        `${cleanText(option.name)} IaaS tiers: ${option.tierCosts
          .map(
            (tier) =>
              `${cleanText(tier.name)}: ${numberText(tier.instances)} instance(s), ${currencyText(tier.monthlyComputeCost)}${tier.selected ? " (selected)" : ""}`,
          )
          .join("; ")}`,
        { fontSize: 8 },
      );
    }
  });

  addSection("24-hour elasticity simulation");
  const simulation = scenario?.simulationData || {};
  addTable(
    ["Measure", "Saved result"],
    [
      ["Peak traffic", `${numberText(simulation.peakTraffic)} req/s`],
      ["Peak required instances", numberText(simulation.peakRequiredInstances)],
      ["SLA breach hours", numberText(simulation.breachHours)],
      ["Over-provisioning", `${numberText(simulation.wastePercentage)}%`],
      ["Fixed monthly cost", currencyText(simulation.fixedMonthlyCost)],
      ["Scaled monthly cost", currencyText(simulation.scaledMonthlyCost)],
      ["Estimated monthly scaling savings", currencyText(simulation.monthlySavings)],
    ],
    [48, 52],
  );
  if (!Array.isArray(simulation.hourlyResults) || simulation.hourlyResults.length === 0) {
    addParagraph("Hourly elasticity detail is unavailable in this saved scenario.");
  }

  addSection("On-premise break-even");
  const cloudOptionIds = [
    "on-demand-iaas",
    "reserved-iaas",
    "paas",
    "saas",
  ];
  const breakEvenResults = cloudOptionIds.map((id) =>
    getBreakEvenAnalysis(scenario?.costData, id, 36),
  );
  const validBreakEven = breakEvenResults.find((result) => !result.errors?.length);
  addTable(
    ["Cloud option", "Monthly savings", "Break-even period", "Outcome"],
    cloudOptionIds.map((id, index) => {
      const result = breakEvenResults[index];
      const option = costOptions.find((item) => item?.id === id);
      if (result.errors?.length) {
        return [option?.name || id, "Unavailable", "Unavailable", "Missing data"];
      }
      return [
        option?.name || id,
        currencyText(result.monthlySavings),
        result.breakEvenPossible
          ? `${numberText(result.breakEvenMonths)} months`
          : "Not possible",
        result.breakEvenPossible
          ? "Cloud premium recovers investment"
          : "Savings are not positive",
      ];
    }),
    [25, 22, 23, 30],
  );
  if (validBreakEven) {
    addParagraph(
      `Shared assumption for this table: ${currencyText(validBreakEven.initialInvestment)} initial investment for ${validBreakEven.serverCount} server(s), with monthly on-premise operation of ${currencyText(validBreakEven.monthlyOnPremiseOperatingCost)}. Operation includes upkeep and the saved on-premise storage and transfer charges.`,
      { fontSize: 8 },
    );
  } else {
    addParagraph("Break-even analysis is unavailable because the saved scenario does not contain the required cost details.");
  }

  addSection("Hybrid infrastructure comparison");
  const hybrid = calculateHybridInfrastructure(scenario?.costData, 50, 50);
  if (hybrid.errors?.length) {
    addParagraph("Hybrid comparison is unavailable because the saved scenario does not contain the required IaaS details.");
  } else {
    addParagraph(
      `Illustrative 50% reserved / 50% on-demand allocation for ${hybrid.selectedTierName}; this split is used only for the report. It is not a saved user selection.`,
      { fontSize: 8 },
    );
    addTable(
      ["Measure", "Hybrid result"],
      [
        ["Reserved instance-hours", numberText(hybrid.reservedInstanceHours)],
        ["On-demand instance-hours", numberText(hybrid.onDemandInstanceHours)],
        ["Hybrid total monthly cost", currencyText(hybrid.totalCost)],
        [
          "Difference vs fully on-demand",
            hybridDifferenceText(
              hybrid.alternatives.onDemand.difference,
              "fully on-demand",
            ),
        ],
        [
          "Difference vs fully reserved",
            hybridDifferenceText(
              hybrid.alternatives.reserved.difference,
              "fully reserved",
            ),
        ],
      ],
      [52, 48],
    );
  }

  addSection("Pricing assumptions and disclaimer");
  const tierRates = ABES_CLOUD_RATES.iaas.tiers
    .map(
      (tier) =>
        `${tier.name}: ${currencyText(tier.hourlyRate)}/hour, ${numberText(tier.capacityRps)} req/s`,
    )
    .join("; ");
  addTable(
    ["Assumption", "Current rate card value"],
    [
      ["Rate card", `${ABES_CLOUD_RATES.rateCardName} (fictional) / INR`],
      ["IaaS tiers", tierRates],
      ["Reserved IaaS discount", `${numberText(ABES_CLOUD_RATES.iaas.reservedDiscount * 100)}%`],
      ["PaaS", `${currencyText(ABES_CLOUD_RATES.paas.hourlyRatePerInstance)}/instance-hour`],
      ["SaaS", `${currencyText(ABES_CLOUD_RATES.saas.monthlyRatePerUser)}/user-month`],
      [
        "On-premise",
        `${currencyText(ABES_CLOUD_RATES.onPremise.purchaseCostPerServer)} per server; ${currencyText(ABES_CLOUD_RATES.onPremise.monthlyUpkeepPerServer)}/server-month upkeep; ${numberText(ABES_CLOUD_RATES.onPremise.amortisationMonths)}-month amortisation`,
      ],
      ["Storage", `${currencyText(ABES_CLOUD_RATES.shared.storagePerGbPerMonth)}/GB-month`],
      ["Data transfer out", `${currencyText(ABES_CLOUD_RATES.shared.dataTransferOutPerGb)}/GB`],
      [
        "Monthly billing",
        `${numberText(ABES_CLOUD_RATES.system.monthlyBillingHours)} hours; target utilisation ${numberText(ABES_CLOUD_RATES.system.targetUtilisation * 100)}%`,
      ],
      [
        "Break-even projection",
        "One initial hardware purchase; no replacement is modeled within the selected horizon",
      ],
    ],
    [29, 71],
  );
  addParagraph(
    "CloudWise estimates use fictional ABES Cloud prices and simplified workload assumptions. They are for educational planning only, not provider quotes or financial advice. Cost and recommendation results do not by themselves establish which architecture is more suitable. Saved scenario costs remain the original saved snapshot; current rate-card assumptions are shown for context.",
    { fontSize: 8 },
  );

  const pageCount = pdf.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    pdf.setPage(page);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7);
    pdf.setTextColor(...MUTED_COLOR);
    pdf.text(
      `CloudWise | Fictional ABES Cloud estimates | Page ${page} of ${pageCount}`,
      LEFT,
      PAGE_HEIGHT - 8,
    );
  }

  return pdf;
}
