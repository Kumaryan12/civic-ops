"use client";

import { useEffect, useMemo, useState } from "react";
import type {
  Complaint,
  ComplaintInput,
  DashboardView,
  SystemHealth,
} from "@/types";

import { getSeedComplaints } from "@/lib/data";
import {
  advanceComplaintStatus,
  buildTransparencyReport,
  escalateComplaint as runEscalationAgent,
  getSlaState,
  processComplaint,
  rejectResolutionByCitizen,
  addOfficerClosureProof,
  verifyResolutionByCitizen,
} from "@/lib/agents";
import {
  buildPredictedRisks,
  runAutoEscalationAgent,
} from "@/lib/predictiveAgents";
import { isClosed } from "@/lib/utils/formatters";
import { buildReportText } from "@/lib/utils/dashboardUtils";

const STORAGE_KEY = "civicops-ai-complaints-v2";

const initialForm: ComplaintInput = {
  citizenName: "",
  citizenContact: "",
  description:
    "Garbage has not been collected near Sector 14 market for 5 days. Bad smell is spreading and many families are affected.",
  locationText: "Sector 14",
  imageHint: "",
  imageUrl: "",
  locationSource: "manual",
};

type ComplaintsApiResponse = {
  mode: "local" | "supabase" | "error";
  configured: boolean;
  complaints: Complaint[] | null;
  message?: string;
};

type ProcessComplaintApiResponse = {
  success: boolean;
  mode: "local" | "supabase";
  databaseId?: string | null;
  complaint?: Complaint;
  message?: string;
};

type ComplaintActionApiResponse = {
  success: boolean;
  mode: "local" | "supabase";
  databaseId?: string | null;
  complaint?: Complaint;
  message?: string;
};

type HealthApiResponse = {
  success: boolean;
  health?: SystemHealth;
  message?: string;
};

type SafeLocalStorage = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
};

function isSupabaseEnabledInBrowser() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

function getBrowserStorage(): SafeLocalStorage | null {
  if (typeof globalThis === "undefined") {
    return null;
  }

  const maybeBrowser = globalThis as unknown as {
    localStorage?: SafeLocalStorage;
  };

  return maybeBrowser.localStorage ?? null;
}

function readLocalComplaints() {
  try {
    const storage = getBrowserStorage();

    if (!storage) return null;

    const saved = storage.getItem(STORAGE_KEY);

    if (!saved) return null;

    const parsed = JSON.parse(saved) as Complaint[];

    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }

    return null;
  } catch {
    return null;
  }
}

function writeLocalComplaints(complaints: Complaint[]) {
  const storage = getBrowserStorage();

  if (!storage) return;

  storage.setItem(STORAGE_KEY, JSON.stringify(complaints));
}

export function useCivicOpsState() {
  const [activeView, setActiveView] = useState<DashboardView>("overview");
  const [form, setForm] = useState<ComplaintInput>(initialForm);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [lastCreatedId, setLastCreatedId] = useState<string | null>(null);

  const [dataMode, setDataMode] = useState<"local" | "supabase">("local");
  const [isLoading, setIsLoading] = useState(true);
  const [systemHealth, setSystemHealth] = useState<SystemHealth | null>(null);
  const [systemError, setSystemError] = useState<string | null>(null);

  const loadSystemHealth = async () => {
    try {
      const response = await fetch("/api/system/health");
      const result = (await response.json()) as HealthApiResponse;

      if (response.ok && result.success && result.health) {
        setSystemHealth(result.health);
        return result.health;
      }
    } catch (error) {
      console.error("[loadSystemHealth]", error);
    }

    return null;
  };

  const submitOfficerClosureProof = (
  id: string,
  closureNote: string,
  closureImageUrl?: string
) => {
  setComplaints((current) => {
    const updated = current.map((item) => {
      if (item.id !== id) return item;

      return addOfficerClosureProof(item, closureNote, closureImageUrl);
    });

    writeLocalComplaints(updated);

    return updated;
  });
};

  const loadComplaints = async () => {
    setIsLoading(true);
    setSystemError(null);

    try {
      await loadSystemHealth();

      if (isSupabaseEnabledInBrowser()) {
        const response = await fetch("/api/complaints");
        const result = (await response.json()) as ComplaintsApiResponse;

        if (
          response.ok &&
          result.configured &&
          Array.isArray(result.complaints)
        ) {
          setComplaints(result.complaints);
          setSelectedId(result.complaints[0]?.id ?? null);
          setDataMode("supabase");
          return;
        }
      }

      const local = readLocalComplaints();

      if (local) {
        setComplaints(local);
        setSelectedId(local[0]?.id ?? null);
        setDataMode("local");
        return;
      }

      const initial = getSeedComplaints();
      setComplaints(initial);
      setSelectedId(initial[0]?.id ?? null);
      writeLocalComplaints(initial);
      setDataMode("local");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to load complaints.";

      console.error("[useCivicOpsState] Falling back to local demo mode", error);
      setSystemError(message);

      const local = readLocalComplaints() ?? getSeedComplaints();
      setComplaints(local);
      setSelectedId(local[0]?.id ?? null);
      writeLocalComplaints(local);
      setDataMode("local");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadComplaints();
  }, []);

  useEffect(() => {
    if (complaints.length > 0 && dataMode === "local") {
      writeLocalComplaints(complaints);
    }
  }, [complaints, dataMode]);

  const selectedComplaint = useMemo(() => {
    return complaints.find((item) => item.id === selectedId) ?? complaints[0] ?? null;
  }, [complaints, selectedId]);

  const report = useMemo(() => {
    return buildTransparencyReport(complaints);
  }, [complaints]);

  const reportText = useMemo(() => {
    return buildReportText(complaints);
  }, [complaints]);

  const predictedRisks = useMemo(() => {
    return buildPredictedRisks(complaints);
  }, [complaints]);

  const criticalOpen = useMemo(() => {
    return complaints.filter(
      (complaint) => complaint.priority === "Critical" && !isClosed(complaint)
    );
  }, [complaints]);

  const slaRisk = useMemo(() => {
    return complaints.filter((complaint) => {
      const state = getSlaState(complaint);
      return !isClosed(complaint) && (state === "at_risk" || state === "breached");
    });
  }, [complaints]);

  const submitComplaint = async () => {
    if (!form.description.trim() || !form.locationText.trim()) {
      return null;
    }

    try {
      const response = await fetch("/api/agent/process-complaint", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          existingComplaints: complaints,
        }),
      });

      const result = (await response.json()) as ProcessComplaintApiResponse;

      if (response.ok && result.success && result.complaint) {
        const complaint = result.complaint;
        const updatedComplaints = runAutoEscalationAgent([
          complaint,
          ...complaints,
        ]);

        setComplaints(updatedComplaints);
        setSelectedId(complaint.id);
        setLastCreatedId(complaint.id);
        setActiveView("admin");
        setForm(initialForm);
        setDataMode(result.mode === "supabase" ? "supabase" : "local");

        if (result.mode !== "supabase") {
          writeLocalComplaints(updatedComplaints);
        }

        return complaint;
      }
    } catch (error) {
      console.error("[submitComplaint] API failed, using local fallback", error);
    }

    const complaint = processComplaint(form, complaints);
    const updatedComplaints = runAutoEscalationAgent([complaint, ...complaints]);

    setComplaints(updatedComplaints);
    setSelectedId(complaint.id);
    setLastCreatedId(complaint.id);
    setActiveView("admin");
    setForm(initialForm);
    setDataMode("local");
    writeLocalComplaints(updatedComplaints);

    return complaint;
  };

  async function runComplaintAction(
    id: string,
    endpoint: "status" | "escalate" | "verify",
    localUpdater: (complaint: Complaint) => Complaint,
    action?: "verify" | "reject"
  ) {
    const currentComplaint = complaints.find((complaint) => complaint.id === id);

    if (!currentComplaint) return;

    if (dataMode === "supabase" && isSupabaseEnabledInBrowser()) {
      try {
        const response = await fetch(`/api/complaints/${id}/${endpoint}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            complaint: currentComplaint,
            action,
          }),
        });

        const result = (await response.json()) as ComplaintActionApiResponse;

        if (response.ok && result.success && result.complaint) {
          const updatedComplaint = result.complaint;

          setComplaints((current) =>
            current.map((item) => (item.id === id ? updatedComplaint : item))
          );

          return;
        }
      } catch (error) {
        console.error(`[${endpoint}] API failed, using local fallback`, error);
      }
    }

    setComplaints((current) => {
      const updated = current.map((item) => {
        if (item.id !== id) return item;
        return localUpdater(item);
      });

      writeLocalComplaints(updated);

      return updated;
    });
  }

  const progressComplaint = (id: string) => {
    void runComplaintAction(id, "status", advanceComplaintStatus);
  };

  const escalateComplaint = (id: string) => {
    void runComplaintAction(id, "escalate", runEscalationAgent);
  };

  const verifyCitizenResolution = (id: string) => {
    void runComplaintAction(id, "verify", verifyResolutionByCitizen, "verify");
  };

  const rejectCitizenResolution = (id: string) => {
    void runComplaintAction(id, "verify", rejectResolutionByCitizen, "reject");
  };

  const runAutomationScan = () => {
    const updatedComplaints = runAutoEscalationAgent(complaints);
    setComplaints(updatedComplaints);
    setActiveView("intelligence");

    if (dataMode === "local") {
      writeLocalComplaints(updatedComplaints);
    }
  };

  const resetDemo = () => {
    const initial = getSeedComplaints();

    setComplaints(initial);
    setSelectedId(initial[0]?.id ?? null);
    setLastCreatedId(null);
    setActiveView("overview");
    setDataMode("local");

    writeLocalComplaints(initial);
  };

  return {
    activeView,
    setActiveView,

    form,
    setForm,

    complaints,
    selectedComplaint,
    selectedId,
    setSelectedId,
    lastCreatedId,

    report,
    reportText,
    predictedRisks,
    criticalOpen,
    slaRisk,

    dataMode,
    isLoading,
    systemHealth,
    systemError,

    refreshComplaints: loadComplaints,

    submitComplaint,
    progressComplaint,
    escalateComplaint,
    verifyCitizenResolution,
    rejectCitizenResolution,
    submitOfficerClosureProof,
    runAutomationScan,
    resetDemo,
  };
}