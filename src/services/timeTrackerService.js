import { getRuntimeConfig } from "../utils/runtimeConfig";

const TOKEN_STORAGE_KEY = "authToken";

function getAuthHeaders() {
  const authToken = localStorage.getItem(TOKEN_STORAGE_KEY) || "";

  return authToken
    ? {
        Authorization: `Bearer ${authToken}`,
      }
    : {};
}

function isSuccessfulPayload(payload) {
  return payload?.status === true || payload?.status === "true";
}

function normalizeApiClockValue(value) {
  const matchedValue = `${value || ""}`
    .trim()
    .match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);

  if (!matchedValue) {
    return "";
  }

  return `${matchedValue[1].padStart(2, "0")}:${matchedValue[2]}`;
}

function normalizeTimeForApi(value) {
  const matchedValue = `${value || ""}`
    .trim()
    .match(/^(\d{1,2})[:.](\d{2})$/);

  if (!matchedValue) {
    return "";
  }

  const hours = Number(matchedValue[1]);
  const minutes = Number(matchedValue[2]);

  if (hours < 0 || minutes < 0 || minutes > 59) {
    return "";
  }

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function buildTaskId(task, index) {
  const workreportId = `${task?.workreport_id ?? task?.workreportId ?? ""}`.trim();
  return workreportId ? `time-tracker-${workreportId}` : `time-tracker-api-${index}`;
}

function mapApiTaskToTimeTrackerTask(task, index) {
  return {
    id: buildTaskId(task, index),
    workreportId: `${task?.workreport_id ?? task?.workreportId ?? ""}`.trim(),
    taskName: `${task?.taskname ?? task?.taskName ?? ""}`.trim(),
    jobNumber: `${task?.job_no ?? task?.jobNumber ?? ""}`.trim(),
    mainType: "",
    estimatedTime: normalizeApiClockValue(task?.act_time ?? task?.actualTime),
    actualTime: normalizeApiClockValue(task?.act_time ?? task?.actualTime),
    outcome: `${task?.description ?? task?.desc ?? task?.outcome ?? ""}`.trim(),
    isEditing: false,
    isExpanded: false,
    isSaved: true,
    isSaving: false,
    saveStatus: "idle",
    saveError: "",
  };
}

async function postTimeTrackerAction(action, formData) {
  const { apiBaseUrl } = await getRuntimeConfig();

  if (!apiBaseUrl) {
    return {
      success: false,
      message: "API base URL missing. Update runtime config.",
    };
  }

  let response = null;
  let payload = null;

  try {
    response = await fetch(`${apiBaseUrl}?action=${action}`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: formData,
    });

    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  } catch (error) {
    return {
      success: false,
      message: "Cannot reach time tracker API.",
      details: error?.message || "",
    };
  }

  if (!response.ok) {
    return {
      success: false,
      message: payload?.message || `Time tracker request failed (HTTP ${response.status}).`,
      payload,
    };
  }

  return {
    success: isSuccessfulPayload(payload),
    message: payload?.message || "",
    payload,
  };
}

function buildTaskFormData(task, date, { includeWorkreportId = false } = {}) {
  const normalizedDate = `${date || ""}`.trim();
  const workreportId = `${task?.workreportId || ""}`.trim();
  const taskName = `${task?.taskName || ""}`.trim();
  const jobNumber = `${task?.jobNumber || ""}`.trim();
  const actTime = normalizeTimeForApi(task?.estimatedTime || task?.actualTime);
  const description = `${task?.outcome || ""}`.trim();

  if (!normalizedDate || !taskName || !jobNumber || !actTime) {
    return null;
  }

  if (includeWorkreportId && !workreportId) {
    return null;
  }

  const formData = new FormData();

  if (includeWorkreportId) {
    formData.set("workreport_id", workreportId);
  }

  formData.set("date", normalizedDate);
  formData.set("job_no", jobNumber);
  formData.set("taskname", taskName);
  formData.set("act_time", actTime);
  formData.set("description", description);

  return formData;
}

async function listTimeTrackerJobs(dateValue) {
  const normalizedDate = `${dateValue || ""}`.trim();

  if (!normalizedDate) {
    return {
      success: false,
      jobs: [],
      message: "Date is required to load tasks.",
    };
  }

  const formData = new FormData();
  formData.set("date", normalizedDate);

  const result = await postTimeTrackerAction("listFreelancerJob", formData);
  const payloadJobs = Array.isArray(result.payload?.jobs) ? result.payload.jobs : [];

  return {
    ...result,
    jobs: result.success ? payloadJobs.map(mapApiTaskToTimeTrackerTask) : [],
  };
}

async function getTimeTrackerJobSummary(dateValue) {
  const normalizedDate = `${dateValue || ""}`.trim();

  if (!normalizedDate) {
    return null;
  }

  const formData = new FormData();
  formData.set("date", normalizedDate);

  const result = await postTimeTrackerAction("jobSummaryFreelancer", formData);

  if (!result.success) {
    return null;
  }

  return {
    jobCount: `${result.payload?.jobCount ?? 0}`.trim() || "0",
    totalJob: normalizeApiClockValue(result.payload?.total_job) || "00:00",
    netTime: normalizeApiClockValue(result.payload?.net_time) || "00:00",
    monthlyTotal: `${result.payload?.monthly_total ?? ""}`.trim() || "0",
    monthName: `${result.payload?.month_name ?? ""}`.trim(),
  };
}


export async function getTimeTrackerJobDiaryStatus(dateValue) {
  const normalizedDate = `${dateValue || ""}`.trim();

  if (!normalizedDate) {
    return {
      success: false,
      isComplete: false,
      message: "Date is required.",
    };
  }

  const formData = new FormData();
  formData.set("date", normalizedDate);

  const result = await postTimeTrackerAction("jobdiaryStatus", formData);

  return {
    success: result.success,
    isComplete: Number.parseInt(`${result.payload?.is_complete ?? 0}`, 10) === 1,
    message: result.message || "",
    payload: result.payload,
  };
}

async function addTimeTrackerJob(task, date) {
  const formData = buildTaskFormData(task, date);

  if (!formData) {
    return {
      success: false,
      message: "Required fields missing: date, job_no, taskname, act_time",
    };
  }

  return postTimeTrackerAction("addJobFreelancer", formData);
}

async function editTimeTrackerJob(task, date) {
  const formData = buildTaskFormData(task, date, { includeWorkreportId: true });

  if (!formData) {
    return {
      success: false,
      message: "Required fields missing: workreport_id, date, taskname, job_no, act_time",
    };
  }

  return postTimeTrackerAction("editFreelancerJob", formData);
}

export async function getTimeTrackerDayData(dateValue) {
  const [jobResult, summaryMetrics] = await Promise.all([
    listTimeTrackerJobs(dateValue),
    getTimeTrackerJobSummary(dateValue),
  ]);

  return {
    success: jobResult.success,
    message: jobResult.message || "",
    jobs: jobResult.success ? jobResult.jobs : [],
    summaryMetrics: jobResult.success ? summaryMetrics : null,
    payload: jobResult.payload,
  };
}

export async function saveTimeTrackerJob(task, dateValue) {
  return task?.workreportId
    ? editTimeTrackerJob(task, dateValue)
    : addTimeTrackerJob(task, dateValue);
}

export async function deleteTimeTrackerJob(workreportId, dateValue) {
  const normalizedWorkreportId = `${workreportId || ""}`.trim();
  const normalizedDateValue = `${dateValue || ""}`.trim();

  if (!normalizedWorkreportId || !normalizedDateValue) {
    return {
      success: false,
      message: "Required fields missing: workreport_id, date",
    };
  }

  const formData = new FormData();
  formData.set("workreport_id", normalizedWorkreportId);
  formData.set("date", normalizedDateValue);

  const result = await postTimeTrackerAction("deleteFreelancerJob", formData);

  if (!result.success) {
    return {
      success: false,
      message: result.message || "Failed to delete job.",
      payload: result.payload,
    };
  }

  return {
    success: true,
    message: result.message || "Job deleted successfully.",
    payload: result.payload,
  };
}

export async function completeTimeTrackerJobDiary(dateValue) {
  const normalizedDate = `${dateValue || ""}`.trim();

  if (!normalizedDate) {
    return {
      success: false,
      message: "Date is required.",
    };
  }

  const formData = new FormData();
  formData.set("date", normalizedDate);

  const result = await postTimeTrackerAction("completeFeelancerJobdiary", formData);

  if (!result.success) {
    return {
      success: false,
      message: result.message || "Failed to complete job diary.",
      payload: result.payload,
    };
  }

  return {
    success: true,
    message: result.message || "Job diary completed successfully.",
    payload: result.payload,
  };
}
