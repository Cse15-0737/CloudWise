"use client";

import Link from "next/link";
import { useState } from "react";
import SaveScenarioForm from "./SaveScenarioForm";
import {
  WORKLOAD_STORAGE_KEY,
  WORKLOAD_UPDATED_EVENT,
} from "../lib/recommendations";

const HOURS = Array.from({ length: 24 }, (_, hour) => {
  return `${String(hour).padStart(2, "0")}:00`;
});

const TRAFFIC_PRESETS = {
  "college-erp": [
    0.2, 0.2, 0.1, 0.1, 0.1, 0.3, 1.2, 4.5, 9, 12, 14, 16, 18, 17, 14, 12,
    9, 7, 5, 3, 2, 1, 0.6, 0.3,
  ],
  "food-delivery": [
    1, 0.8, 0.6, 0.5, 0.5, 0.7, 1, 1.8, 2.5, 2.2, 2.8, 5.5, 9, 7, 5, 4,
    4.5, 8, 12, 10, 7, 4, 2, 1.5,
  ],
};

function getValidationErrors({
  expectedUsers,
  hourlyTraffic,
  storageGb,
  monthlyTransferGb,
  osControl,
  campusData,
  softwareType,
  deploymentScope,
}) {
  const errors = {};

  if (expectedUsers.trim() === "") {
    errors.expectedUsers = "Enter the expected number of users.";
  } else if (
    !Number.isInteger(Number(expectedUsers)) ||
    Number(expectedUsers) <= 0
  ) {
    errors.expectedUsers = "Enter a positive whole number.";
  }

  if (hourlyTraffic.length !== 24) {
    errors.hourlyTraffic = "Enter exactly 24 hourly traffic values.";
  }

  HOURS.forEach((hour, index) => {
    const value = hourlyTraffic[index];
    if (value === undefined || value.trim() === "") {
      errors[`hour-${index}`] = `Enter a value for ${hour}.`;
    } else if (!Number.isFinite(Number(value)) || Number(value) < 0) {
      errors[`hour-${index}`] = "Enter a non-negative number.";
    }
  });

  if (storageGb.trim() === "") {
    errors.storageGb = "Enter the required storage.";
  } else if (!Number.isFinite(Number(storageGb)) || Number(storageGb) < 0) {
    errors.storageGb = "Enter a non-negative number.";
  }

  if (monthlyTransferGb.trim() === "") {
    errors.monthlyTransferGb = "Enter the monthly data transfer.";
  } else if (
    !Number.isFinite(Number(monthlyTransferGb)) ||
    Number(monthlyTransferGb) < 0
  ) {
    errors.monthlyTransferGb = "Enter a non-negative number.";
  }

  if (!osControl) {
    errors.osControl = "Select Yes or No.";
  }

  if (!campusData) {
    errors.campusData = "Select Yes or No.";
  }

  if (!softwareType) {
    errors.softwareType = "Select a software type.";
  }

  if (!deploymentScope) {
    errors.deploymentScope = "Select an infrastructure use.";
  }

  return errors;
}

function FieldError({ id, children }) {
  if (!children) {
    return null;
  }

  return (
    <span className="form-error" id={id}>
      {children}
    </span>
  );
}

function removeSavedWorkload() {
  try {
    window.sessionStorage.removeItem(WORKLOAD_STORAGE_KEY);
    window.dispatchEvent(new Event(WORKLOAD_UPDATED_EVENT));
    return "";
  } catch {
    return "Could not clear the previous reviewed workload from this browser session.";
  }
}

function SummaryTable({ values }) {
  return (
    <div className="table-wrap">
      <table className="data-table hourly-review-table">
        <thead>
          <tr>
            <th scope="col">Hour</th>
            <th scope="col">Requests per second</th>
          </tr>
        </thead>
        <tbody>
          {values.map((value, index) => (
            <tr key={HOURS[index]}>
              <td>{HOURS[index]}</td>
              <td>{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function WorkloadConfigurationForm() {
  const [expectedUsers, setExpectedUsers] = useState("");
  const [template, setTemplate] = useState("custom");
  const [hourlyTraffic, setHourlyTraffic] = useState(() => Array(24).fill(""));
  const [storageGb, setStorageGb] = useState("");
  const [monthlyTransferGb, setMonthlyTransferGb] = useState("");
  const [osControl, setOsControl] = useState("");
  const [campusData, setCampusData] = useState("");
  const [softwareType, setSoftwareType] = useState("");
  const [deploymentScope, setDeploymentScope] = useState("");
  const [errors, setErrors] = useState({});
  const [storageError, setStorageError] = useState("");
  const [showReview, setShowReview] = useState(false);

  function invalidateSavedWorkload() {
    setStorageError(removeSavedWorkload());
  }

  function clearError(field) {
    setErrors((currentErrors) => {
      if (!currentErrors[field]) {
        return currentErrors;
      }

      const nextErrors = { ...currentErrors };
      delete nextErrors[field];
      return nextErrors;
    });
  }

  function handleTemplateChange(event) {
    invalidateSavedWorkload();
    const selectedTemplate = event.target.value;
    setTemplate(selectedTemplate);

    if (selectedTemplate === "custom") {
      setHourlyTraffic(Array(24).fill(""));
    } else {
      setHourlyTraffic(
        TRAFFIC_PRESETS[selectedTemplate].map((value) => String(value)),
      );
    }

    setErrors((currentErrors) => {
      const nextErrors = { ...currentErrors };
      delete nextErrors.hourlyTraffic;
      HOURS.forEach((_, index) => delete nextErrors[`hour-${index}`]);
      return nextErrors;
    });
  }

  function updateHourlyTraffic(index, value) {
    invalidateSavedWorkload();
    setHourlyTraffic((currentValues) => {
      const nextValues = [...currentValues];
      nextValues[index] = value;
      return nextValues;
    });
    clearError(`hour-${index}`);
    clearError("hourlyTraffic");
  }

  function resetForm() {
    setStorageError(removeSavedWorkload());
    setExpectedUsers("");
    setTemplate("custom");
    setHourlyTraffic(Array(24).fill(""));
    setStorageGb("");
    setMonthlyTransferGb("");
    setOsControl("");
    setCampusData("");
    setSoftwareType("");
    setDeploymentScope("");
    setErrors({});
    setShowReview(false);
  }

  function getCurrentWorkload() {
    return {
      expectedUsers,
      hourlyTraffic,
      storageGb,
      monthlyTransferGb,
      osControl,
      campusData,
      softwareType,
      deploymentScope,
      trafficTemplate: template,
    };
  }

  function handleSubmit(event) {
    event.preventDefault();
    const clearError = removeSavedWorkload();
    setStorageError(clearError);
    if (clearError) {
      return;
    }

    const nextErrors = getValidationErrors({
      expectedUsers,
      hourlyTraffic,
      storageGb,
      monthlyTransferGb,
      osControl,
      campusData,
      softwareType,
      deploymentScope,
    });

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) {
      const workload = getCurrentWorkload();

      try {
        window.sessionStorage.setItem(
          WORKLOAD_STORAGE_KEY,
          JSON.stringify(workload),
        );
        window.dispatchEvent(new Event(WORKLOAD_UPDATED_EVENT));
        setShowReview(true);
      } catch {
        setStorageError(
          "Could not save this reviewed workload in the browser session. Check browser storage settings and try again.",
        );
      }
    }
  }

  if (showReview) {
    return (
      <section className="workload-review" aria-labelledby="review-title">
        <div className="form-section-header">
          <div>
            <p className="form-section-index">Workload configuration / Review</p>
            <h2 id="review-title">Entered workload summary</h2>
          </div>
          <span className="form-status">Input review</span>
        </div>

        <dl className="review-summary">
          <div>
            <dt>Expected users</dt>
            <dd>{expectedUsers}</dd>
          </div>
          <div>
            <dt>Traffic template</dt>
            <dd>
              {template === "custom"
                ? "Custom Workload"
                : template === "college-erp"
                  ? "College ERP"
                  : "Food Delivery"}
            </dd>
          </div>
          <div>
            <dt>Software type</dt>
            <dd>
              {softwareType === "custom-application"
                ? "Develop a custom application"
                : "Use existing ready-made software"}
            </dd>
          </div>
          <div>
            <dt>Infrastructure use</dt>
            <dd>
              {deploymentScope === "general-public"
                ? "General public access"
                : deploymentScope === "dedicated-organisation"
                  ? "Dedicated use by one organisation"
                  : deploymentScope === "public-and-protected"
                    ? "Public-facing application with protected internal data"
                    : "Shared by multiple institutions"}
            </dd>
          </div>
          <div>
            <dt>Required storage</dt>
            <dd>{storageGb} GB</dd>
          </div>
          <div>
            <dt>Monthly outgoing transfer</dt>
            <dd>{monthlyTransferGb} GB</dd>
          </div>
          <div>
            <dt>OS-level control required</dt>
            <dd>{osControl}</dd>
          </div>
          <div>
            <dt>Data must remain on campus</dt>
            <dd>{campusData}</dd>
          </div>
        </dl>

        <div className="review-traffic-heading">
          <h3>Hourly traffic</h3>
          <span>Requests per second · all 24 hours</span>
        </div>
        {template !== "custom" && (
          <p className="sample-traffic-note review-traffic-note">
            Preset traffic is illustrative sample data. The values shown include
            any edits made to the template.
          </p>
        )}
        <SummaryTable values={hourlyTraffic} />
        <SaveScenarioForm workload={getCurrentWorkload()} />

        <div className="form-actions">
          <Link
            className="form-button form-button-secondary"
            href="/recommendations"
          >
            View Recommendations
          </Link>
          <Link
            className="form-button form-button-secondary"
            href="/cost-analysis"
          >
            View Cost Analysis
          </Link>
          <button
            className="form-button form-button-primary"
            type="button"
            onClick={() => setShowReview(false)}
          >
            Edit Workload
          </button>
          <button
            className="form-button form-button-secondary"
            type="button"
            onClick={resetForm}
          >
            Reset Form
          </button>
        </div>
      </section>
    );
  }

  return (
    <form className="workload-form" onSubmit={handleSubmit} noValidate>
      {Object.keys(errors).length > 0 && (
        <p className="form-error-summary" role="alert">
          Correct the highlighted fields before reviewing this workload.
        </p>
      )}
      {storageError && (
        <p className="form-error-summary" role="alert">
          {storageError}
        </p>
      )}

      <section className="form-section" aria-labelledby="profile-title">
        <div className="form-section-header">
          <div>
            <p className="form-section-index">Section 01</p>
            <h2 id="profile-title">Application Profile</h2>
          </div>
          <span className="form-status">Required</span>
        </div>
        <div className="form-fields-grid">
          <div className="form-field">
            <label htmlFor="expected-users">Number of expected users</label>
            <p className="field-help">
              Enter the estimated total user count as a positive whole number.
            </p>
            <input
              className="form-control"
              id="expected-users"
              type="number"
              required
              min="1"
              step="1"
              inputMode="numeric"
              value={expectedUsers}
              onChange={(event) => {
                invalidateSavedWorkload();
                setExpectedUsers(event.target.value);
                clearError("expectedUsers");
              }}
              aria-invalid={Boolean(errors.expectedUsers)}
              aria-describedby={
                errors.expectedUsers ? "expected-users-error" : undefined
              }
            />
            <FieldError id="expected-users-error">
              {errors.expectedUsers}
            </FieldError>
          </div>
          <div className="form-field">
            <label htmlFor="software-type">What type of software do you need?</label>
            <p className="field-help">
              Choose whether you will develop the software or use a ready-made
              product.
            </p>
            <select
              className="form-control"
              id="software-type"
              required
              value={softwareType}
              onChange={(event) => {
                invalidateSavedWorkload();
                setSoftwareType(event.target.value);
                clearError("softwareType");
              }}
              aria-invalid={Boolean(errors.softwareType)}
              aria-describedby={
                errors.softwareType ? "software-type-error" : undefined
              }
            >
              <option value="">Select a software type</option>
              <option value="custom-application">
                Develop a custom application
              </option>
              <option value="ready-made-software">
                Use existing ready-made software
              </option>
            </select>
            <FieldError id="software-type-error">
              {errors.softwareType}
            </FieldError>
          </div>
        </div>
      </section>

      <section className="form-section" aria-labelledby="traffic-title">
        <div className="form-section-header">
          <div>
            <p className="form-section-index">Section 02</p>
            <h2 id="traffic-title">Traffic Requirements</h2>
          </div>
          <span className="form-status">24 hourly values</span>
        </div>
        <div className="form-section-content">
          <div className="form-field template-field">
            <label htmlFor="traffic-template">Sample workload template</label>
            <select
              className="form-control"
              id="traffic-template"
              value={template}
              onChange={handleTemplateChange}
            >
              <option value="custom">Custom Workload</option>
              <option value="college-erp">College ERP</option>
              <option value="food-delivery">Food Delivery</option>
            </select>
            {template === "custom" ? (
              <p className="field-help">
                Enter requests per second for each hour, from 00:00 to 23:00.
              </p>
            ) : (
              <p className="sample-traffic-note">
                Illustrative sample traffic values are loaded. Edit any hour to
                match your workload.
              </p>
            )}
          </div>

          {errors.hourlyTraffic && (
            <p className="form-error traffic-error" role="alert">
              {errors.hourlyTraffic}
            </p>
          )}

          <div className="hourly-grid" aria-label="Hourly requests per second">
            {HOURS.map((hour, index) => {
              const error = errors[`hour-${index}`];
              const inputId = `traffic-${index}`;
              const errorId = `${inputId}-error`;

              return (
                <div className="hour-input" key={hour}>
                  <label htmlFor={inputId}>{hour}</label>
                  <input
                    className="form-control"
                    id={inputId}
                    type="number"
                    required
                    min="0"
                    step="any"
                    inputMode="decimal"
                    value={hourlyTraffic[index] ?? ""}
                    onChange={(event) =>
                      updateHourlyTraffic(index, event.target.value)
                    }
                    aria-label={`${hour} requests per second`}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? errorId : undefined}
                  />
                  <FieldError id={errorId}>{error}</FieldError>
                </div>
              );
            })}
          </div>
          <p className="field-help traffic-units">
            Each value is requests per second during that hour. Zero is allowed.
          </p>
        </div>
      </section>

      <section className="form-section" aria-labelledby="storage-title">
        <div className="form-section-header">
          <div>
            <p className="form-section-index">Section 03</p>
            <h2 id="storage-title">Storage and Data Transfer</h2>
          </div>
          <span className="form-status">GB / month</span>
        </div>
        <div className="form-fields-grid">
          <div className="form-field">
            <label htmlFor="storage-gb">Required storage (GB)</label>
            <p className="field-help">
              Enter the total storage required. Zero is allowed.
            </p>
            <input
              className="form-control"
              id="storage-gb"
              type="number"
              required
              min="0"
              step="any"
              inputMode="decimal"
              value={storageGb}
              onChange={(event) => {
                invalidateSavedWorkload();
                setStorageGb(event.target.value);
                clearError("storageGb");
              }}
              aria-invalid={Boolean(errors.storageGb)}
              aria-describedby={errors.storageGb ? "storage-gb-error" : undefined}
            />
            <FieldError id="storage-gb-error">{errors.storageGb}</FieldError>
          </div>
          <div className="form-field">
            <label htmlFor="monthly-transfer">
              Outgoing data transfer (GB per month)
            </label>
            <p className="field-help">
              Enter the expected monthly transfer out of the application.
            </p>
            <input
              className="form-control"
              id="monthly-transfer"
              type="number"
              required
              min="0"
              step="any"
              inputMode="decimal"
              value={monthlyTransferGb}
              onChange={(event) => {
                invalidateSavedWorkload();
                setMonthlyTransferGb(event.target.value);
                clearError("monthlyTransferGb");
              }}
              aria-invalid={Boolean(errors.monthlyTransferGb)}
              aria-describedby={
                errors.monthlyTransferGb ? "monthly-transfer-error" : undefined
              }
            />
            <FieldError id="monthly-transfer-error">
              {errors.monthlyTransferGb}
            </FieldError>
          </div>
        </div>
      </section>

      <section className="form-section" aria-labelledby="infrastructure-title">
        <div className="form-section-header">
          <div>
            <p className="form-section-index">Section 04</p>
            <h2 id="infrastructure-title">Infrastructure Constraints</h2>
          </div>
          <span className="form-status">Select Yes or No</span>
        </div>
        <div className="form-section-content">
          <div className="form-field template-field">
            <label htmlFor="deployment-scope">
              How will this infrastructure be used?
            </label>
            <p className="field-help">
              Select the closest match for who uses the infrastructure and how
              the application is exposed.
            </p>
            <select
              className="form-control"
              id="deployment-scope"
              required
              value={deploymentScope}
              onChange={(event) => {
                invalidateSavedWorkload();
                setDeploymentScope(event.target.value);
                clearError("deploymentScope");
              }}
              aria-invalid={Boolean(errors.deploymentScope)}
              aria-describedby={
                errors.deploymentScope ? "deployment-scope-error" : undefined
              }
            >
              <option value="">Select an infrastructure use</option>
              <option value="general-public">General public access</option>
              <option value="dedicated-organisation">
                Dedicated use by one organisation
              </option>
              <option value="public-and-protected">
                Public-facing application with protected internal data
              </option>
              <option value="shared-institutions">
                Shared by multiple institutions
              </option>
            </select>
            <FieldError id="deployment-scope-error">
              {errors.deploymentScope}
            </FieldError>
          </div>
        </div>
        <div className="form-fields-grid">
          <fieldset className="choice-field">
            <legend>Does the application require OS-level control?</legend>
            <div className="choice-options">
              {["Yes", "No"].map((choice) => (
                <label key={choice}>
                  <input
                    type="radio"
                    name="os-control"
                    value={choice}
                    required
                    checked={osControl === choice}
                    onChange={(event) => {
                      invalidateSavedWorkload();
                      setOsControl(event.target.value);
                      clearError("osControl");
                    }}
                    aria-describedby={
                      errors.osControl ? "os-control-error" : undefined
                    }
                  />
                  <span>{choice}</span>
                </label>
              ))}
            </div>
            <FieldError id="os-control-error">{errors.osControl}</FieldError>
          </fieldset>

          <fieldset className="choice-field">
            <legend>Must application data remain on campus?</legend>
            <div className="choice-options">
              {["Yes", "No"].map((choice) => (
                <label key={choice}>
                  <input
                    type="radio"
                    name="campus-data"
                    value={choice}
                    required
                    checked={campusData === choice}
                    onChange={(event) => {
                      invalidateSavedWorkload();
                      setCampusData(event.target.value);
                      clearError("campusData");
                    }}
                    aria-describedby={
                      errors.campusData ? "campus-data-error" : undefined
                    }
                  />
                  <span>{choice}</span>
                </label>
              ))}
            </div>
            <FieldError id="campus-data-error">{errors.campusData}</FieldError>
          </fieldset>
        </div>
      </section>

      <div className="form-actions">
        <button className="form-button form-button-primary" type="submit">
          Review Workload
        </button>
        <button
          className="form-button form-button-secondary"
          type="button"
          onClick={resetForm}
        >
          Reset
        </button>
      </div>
    </form>
  );
}
