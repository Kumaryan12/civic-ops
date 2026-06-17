import assert from "node:assert/strict";
import test from "node:test";

import {
  escalateComplaint,
  mapLocationToWard,
  processComplaint,
} from "../lib/agents";

test("maps Chennai location text to the configured GCC ward", () => {
  const ward = mapLocationToWard("Garbage pile near T. Nagar market");

  assert.equal(ward.ward, "Ward 133 - T. Nagar");
  assert.equal(
    ward.municipality,
    "Greater Chennai Corporation - Zone 10 Kodambakkam"
  );
});

test("maps Chennai GPS coordinates to the nearest ward and routing target", () => {
  const complaint = processComplaint(
    {
      citizenName: "Test Citizen",
      citizenContact: "9999999999",
      description:
        "Garbage has not been collected near the market for 5 days and bad smell is spreading.",
      locationText: "Device GPS location",
      latitude: 13.0418,
      longitude: 80.2341,
      locationSource: "device",
    },
    []
  );

  assert.equal(complaint.ward, "Ward 133 - T. Nagar");
  assert.equal(
    complaint.municipality,
    "Greater Chennai Corporation - Zone 10 Kodambakkam"
  );
  assert.equal(complaint.departmentName, "Municipal Sanitation Unit");
  assert.equal(complaint.locationSource, "device");
  assert.ok(
    complaint.agentTrace.some((trace) =>
      trace.decision.includes("GPS mapped to Ward 133 - T. Nagar")
    )
  );
  assert.ok(
    complaint.notificationAudit?.some(
      (item) => item.event === "department_assignment"
    )
  );
});

test("keeps non-Chennai GPS coordinates pending for municipal GIS review", () => {
  const complaint = processComplaint(
    {
      citizenName: "Test Citizen",
      citizenContact: "9999999999",
      description: "Streetlight is not working and the road is dark.",
      locationText: "Device GPS location",
      latitude: 28.50123,
      longitude: 77.11234,
      locationSource: "device",
    },
    []
  );

  assert.equal(complaint.ward, "Jurisdiction pending");
  assert.equal(complaint.municipality, "Outside Chennai reference area");
});

test("classifies open manhole near school as critical public works issue", () => {
  const complaint = processComplaint(
    {
      citizenName: "Test Citizen",
      citizenContact: "9999999999",
      description:
        "Open manhole on the main road near school. Children and vehicles are passing very close to it.",
      locationText: "Adyar main road near school",
      latitude: 13.0067,
      longitude: 80.2578,
      locationSource: "device",
    },
    []
  );

  assert.equal(complaint.issueType, "open_manhole");
  assert.equal(complaint.priority, "Critical");
  assert.equal(complaint.departmentName, "Public Works Department");
  assert.equal(complaint.slaHours, 6);
});

test("detects duplicate complaints within the same ward and issue type", () => {
  const firstComplaint = processComplaint(
    {
      citizenName: "Citizen One",
      citizenContact: "9000000001",
      description:
        "Garbage has not been collected near T. Nagar market for 5 days.",
      locationText: "T. Nagar market",
      latitude: 13.0418,
      longitude: 80.2341,
      locationSource: "device",
    },
    []
  );

  const secondComplaint = processComplaint(
    {
      citizenName: "Citizen Two",
      citizenContact: "9000000002",
      description:
        "Garbage is still not collected near T. Nagar market and bad smell is spreading.",
      locationText: "T. Nagar market",
      latitude: 13.0418,
      longitude: 80.2341,
      locationSource: "device",
    },
    [firstComplaint]
  );

  assert.equal(secondComplaint.duplicateCount, 1);
  assert.equal(secondComplaint.clusterId, firstComplaint.clusterId);
});

test("escalation adds supervisor routing and notification audit entry", () => {
  const complaint = processComplaint(
    {
      citizenName: "Test Citizen",
      citizenContact: "9999999999",
      description:
        "Open manhole near school is dangerous and vehicles are passing close to it.",
      locationText: "Adyar main road",
      latitude: 13.0067,
      longitude: 80.2578,
      locationSource: "device",
    },
    []
  );

  const escalated = escalateComplaint(complaint);

  assert.equal(escalated.escalationLevel, 1);
  assert.equal(escalated.escalatedTo, "PWD Ward Supervisor");
  assert.ok(
    escalated.notificationAudit?.some(
      (item) => item.event === "escalation_alert"
    )
  );
});
