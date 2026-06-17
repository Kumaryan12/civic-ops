"use client";

import type { ComplaintInput } from "@/types";

interface DemoScenarioButtonsProps {
  onSelect: (scenario: ComplaintInput) => void;
}

const DEMO_SCENARIOS: Array<{
  title: string;
  tag: string;
  description: string;
  form: ComplaintInput;
}> = [
  {
    title: "Garbage hotspot",
    tag: "Public health",
    description: "Shows duplicate clustering, sanitation routing, and 48h SLA.",
    form: {
      citizenName: "Demo Citizen",
      citizenContact: "9999999999",
      locationText: "T. Nagar market",
      description:
        "Garbage has not been collected near T. Nagar market for 5 days. Bad smell is spreading and many families are affected.",
      imageHint: "Photo shows garbage dump near market road.",
      latitude: 13.0418,
      longitude: 80.2341,
      locationSource: "manual",
    },
  },
  {
    title: "Open manhole",
    tag: "Critical safety",
    description: "Shows critical severity, emergency SLA, and escalation risk.",
    form: {
      citizenName: "Demo Citizen",
      citizenContact: "9999999999",
      locationText: "Adyar main road near school",
      description:
        "Open manhole on the main road near school. Vehicles are passing very close to it and children walk through this road.",
      imageHint: "Photo shows uncovered manhole on road.",
      latitude: 13.0067,
      longitude: 80.2578,
      locationSource: "manual",
    },
  },
  {
    title: "Streetlight fault",
    tag: "Night safety",
    description: "Shows electrical routing and public safety risk signal.",
    form: {
      citizenName: "Demo Citizen",
      citizenContact: "9999999999",
      locationText: "Mylapore temple",
      description:
        "Streetlight not working near Mylapore temple. The area becomes dark after evening and people feel unsafe at night.",
      imageHint: "Photo shows dark street with non-working lamp post.",
      latitude: 13.0339,
      longitude: 80.2697,
      locationSource: "manual",
    },
  },
  {
    title: "Water leakage",
    tag: "Urgent utility",
    description: "Shows water department routing and 24h SLA.",
    form: {
      citizenName: "Demo Citizen",
      citizenContact: "9999999999",
      locationText: "Adyar main road",
      description:
        "Water leakage on the main road. Water is flowing continuously and the road is becoming slippery for vehicles.",
      imageHint: "Photo shows water leaking from underground pipeline.",
      latitude: 13.0067,
      longitude: 80.2578,
      locationSource: "manual",
    },
  },
  {
    title: "Drainage overflow",
    tag: "Rain impact",
    description: "Shows drainage routing, flood risk, and ward hotspot creation.",
    form: {
      citizenName: "Demo Citizen",
      citizenContact: "9999999999",
      locationText: "Velachery market",
      description:
        "Drainage overflow near the market after rain. Dirty water is coming onto the road and mosquitoes are increasing.",
      imageHint: "Photo shows overflowing drain near shops.",
      latitude: 12.9815,
      longitude: 80.218,
      locationSource: "manual",
    },
  },
];

export default function DemoScenarioButtons({
  onSelect,
}: DemoScenarioButtonsProps) {
  return (
    <div className="scenario-panel">
      <div className="scenario-header">
        <div>
          <span className="system-label">Demo Scenarios</span>
          <h3>One-click civic issue simulations</h3>
        </div>
        <p>
          Use these during judging to instantly demonstrate different agent
          decisions.
        </p>
      </div>

      <div className="scenario-grid">
        {DEMO_SCENARIOS.map((scenario) => (
          <button
            className="scenario-card"
            key={scenario.title}
            onClick={() => onSelect(scenario.form)}
            type="button"
          >
            <span>{scenario.tag}</span>
            <strong>{scenario.title}</strong>
            <p>{scenario.description}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
