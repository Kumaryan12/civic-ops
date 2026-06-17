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
const SELECTED_ID_STORAGE_KEY = "civicops-ai-selected-complaint-v2";
const LAST_CREATED_ID_STORAGE_KEY = "civicops-ai-last-created-v2";

const initialForm: ComplaintInput = {
  citizenName: "",
  citizenContact: "",
  description: "",
  locationText: "",
  imageHint: "",
  imageUrl: "",
  latitude: undefined,
  longitude: undefined,
  locationAccuracy: undefined,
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

type ReportApiResponse = {
  success: boolean;
  mode: "local" | "supabase";
  reportText?: string;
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
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  return Boolean(
    supabaseUrl &&
      supabaseAnonKey &&
      !supabaseUrl.startsWith("your_") &&
      !supabaseAnonKey.startsWith("your_")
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

function readLocalValue(key: string) {
  const storage = getBrowserStorage();

  if (!storage) return null;

  return storage.getItem(key);
}

function writeLocalValue(key: string, value: string | null) {
  const storage = getBrowserStorage();

  if (!storage) return;

  storage.setItem(key, value ?? "");
}

function getComplaintTime(complaint: Complaint) {
  return new Date(complaint.updatedAt || complaint.createdAt).getTime();
}

function mergeComplaintLists(
  primaryComplaints: Complaint[],
  cachedComplaints: Complaint[]
) {
  const byId = new Map<string, Complaint>();

  for (const complaint of cachedComplaints) {
    byId.set(complaint.id, complaint);
  }

  for (const complaint of primaryComplaints) {
    const cached = byId.get(complaint.id);

    if (!cached || getComplaintTime(complaint) >= getComplaintTime(cached)) {
      byId.set(complaint.id, complaint);
    }
  }

  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

function getRememberedSelectedId(complaints: Complaint[]) {
  const rememberedSelectedId = readLocalValue(SELECTED_ID_STORAGE_KEY);
  const rememberedLastCreatedId = readLocalValue(LAST_CREATED_ID_STORAGE_KEY);

  const candidate = [rememberedSelectedId, rememberedLastCreatedId].find(
    (id) => id && complaints.some((complaint) => complaint.id === id)
  );

  return candidate ?? complaints[0]?.id ?? null;
}

export function useCivicOpsState() {
  const [activeView, setActiveView] = useState<DashboardView>("overview");
  const [form, setForm] = useState<ComplaintInput>(initialForm);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [lastCreatedId, setLastCreatedId] = useState<string | null>(null);

  const [dataMode, setDataMode] = useState<"local" | "supabase">("local");
  const [isLoading, setIsLoading] = useState(true);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [generatedReportText, setGeneratedReportText] = useState<string | null>(
    null
  );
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
    const currentComplaint = complaints.find((complaint) => complaint.id === id);

    if (!currentComplaint) return;

    const applyLocalClosure = () => {
      setComplaints((current) => {
        const updated = current.map((item) => {
          if (item.id !== id) return item;

          return addOfficerClosureProof(item, closureNote, closureImageUrl);
        });

        writeLocalComplaints(updated);

        return updated;
      });
    };

    if (dataMode !== "supabase" || !isSupabaseEnabledInBrowser()) {
      applyLocalClosure();
      return;
    }

    void (async () => {
      try {
        const response = await fetch(`/api/complaints/${id}/closure`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            complaint: currentComplaint,
            closureNote,
            closureImageUrl,
          }),
        });

        const result = (await response.json()) as ComplaintActionApiResponse;

        if (response.ok && result.success && result.complaint) {
          setComplaints((current) => {
            const updated = current.map((item) =>
              item.id === id ? (result.complaint as Complaint) : item
            );

            writeLocalComplaints(updated);

            return updated;
          });

          return;
        }
      } catch (error) {
        console.error("[closure] API failed, using local fallback", error);
      }

      applyLocalClosure();
    })();
  };

  const loadComplaints = async () => {
    setIsLoading(true);
    setSystemError(null);

    try {
      const local = readLocalComplaints();

      if (local) {
        setComplaints(local);
        setSelectedId(getRememberedSelectedId(local));
        setLastCreatedId(readLocalValue(LAST_CREATED_ID_STORAGE_KEY));
      }

      const health = await loadSystemHealth();

      if (isSupabaseEnabledInBrowser()) {
        const response = await fetch("/api/complaints");
        const result = (await response.json()) as ComplaintsApiResponse;

        if (
          response.ok &&
          result.configured &&
          Array.isArray(result.complaints)
        ) {
          const mergedComplaints = mergeComplaintLists(
            result.complaints,
            local ?? []
          );
          const nextComplaints =
            mergedComplaints.length > 0
              ? mergedComplaints
              : local ?? getSeedComplaints();

          setComplaints(nextComplaints);
          setSelectedId(getRememberedSelectedId(nextComplaints));
          setLastCreatedId(readLocalValue(LAST_CREATED_ID_STORAGE_KEY));
          setDataMode("supabase");
          setSystemError(null);
          writeLocalComplaints(nextComplaints);
          return;
        }

        setSystemError(
          result.message ??
            `Supabase complaints API returned HTTP ${response.status}.`
        );
      } else if (health?.supabaseConfigured) {
        setSystemError(
          "Supabase is configured on the server, but the browser bundle is missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY. Restart the dev server after updating .env.local."
        );
      } else {
        setSystemError(
          "Supabase is not configured, so CivicOps is using local demo data."
        );
      }

      if (local) {
        setComplaints(local);
        setSelectedId(getRememberedSelectedId(local));
        setDataMode("local");
        return;
      }

      const initial = getSeedComplaints();
      setComplaints(initial);
      setSelectedId(getRememberedSelectedId(initial));
      writeLocalComplaints(initial);
      setDataMode("local");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to load complaints.";

      console.error("[useCivicOpsState] Falling back to local demo mode", error);
      setSystemError(message);

      const local = readLocalComplaints() ?? getSeedComplaints();
      setComplaints(local);
      setSelectedId(getRememberedSelectedId(local));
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

  useEffect(() => {
    writeLocalValue(SELECTED_ID_STORAGE_KEY, selectedId);
  }, [selectedId]);

  useEffect(() => {
    writeLocalValue(LAST_CREATED_ID_STORAGE_KEY, lastCreatedId);
  }, [lastCreatedId]);

  useEffect(() => {
    setGeneratedReportText(null);
  }, [complaints]);

  const selectedComplaint = useMemo(() => {
    return complaints.find((item) => item.id === selectedId) ?? complaints[0] ?? null;
  }, [complaints, selectedId]);

  const report = useMemo(() => {
    return buildTransparencyReport(complaints);
  }, [complaints]);

  const fallbackReportText = useMemo(() => {
    return buildReportText(complaints);
  }, [complaints]);

  const reportText = generatedReportText ?? fallbackReportText;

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
    if (
      !form.description.trim() ||
      typeof form.latitude !== "number" ||
      typeof form.longitude !== "number"
    ) {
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
        writeLocalComplaints(updatedComplaints);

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

          setComplaints((current) => {
            const updated = current.map((item) =>
              item.id === id ? updatedComplaint : item
            );

            writeLocalComplaints(updated);

            return updated;
          });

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

  const generateGovernanceReport = async () => {
    setIsGeneratingReport(true);

    try {
      const response = await fetch("/api/reports/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          complaints,
        }),
      });

      const result = (await response.json()) as ReportApiResponse;

      if (response.ok && result.success && result.reportText) {
        setGeneratedReportText(result.reportText);
        setDataMode(result.mode === "supabase" ? "supabase" : dataMode);
      }
    } catch (error) {
      console.error("[generateGovernanceReport]", error);
    } finally {
      setIsGeneratingReport(false);
    }
  };

  const runAutomationScan = () => {
    const updatedComplaints = runAutoEscalationAgent(complaints);
    setComplaints(updatedComplaints);
    setActiveView("intelligence");
    writeLocalComplaints(updatedComplaints);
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
    isGeneratingReport,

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
    generateGovernanceReport,
    runAutomationScan,
    resetDemo,
  };
}
