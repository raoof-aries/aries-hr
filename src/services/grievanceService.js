// Grievance / Complaint Box Service
// API actions: listGrievanceType, addGrievance, listGrievances

import { getRuntimeConfig } from "../utils/runtimeConfig";

const TOKEN_STORAGE_KEY = "authToken";

function getAuthHeaders() {
  const authToken = localStorage.getItem(TOKEN_STORAGE_KEY) || "";
  return authToken ? { Authorization: `Bearer ${authToken}` } : {};
}

function isSuccessfulPayload(payload) {
  return payload?.status === true || payload?.status === "true";
}

async function callGrievanceApi(action, { method = "GET", body } = {}) {
  const { apiBaseUrl } = await getRuntimeConfig();

  if (!apiBaseUrl) {
    return { success: false, message: "API base URL missing. Update runtime config." };
  }

  let response = null;
  let payload = null;

  try {
    response = await fetch(`${apiBaseUrl}?action=${action}`, {
      method,
      headers: getAuthHeaders(),
      body,
    });

    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  } catch (error) {
    return {
      success: false,
      message: "Cannot reach the grievance service. Check your connection.",
      details: error?.message || "",
    };
  }

  if (!response.ok) {
    return {
      success: false,
      message: payload?.message || `Grievance request failed (HTTP ${response.status}).`,
      payload,
    };
  }

  return {
    success: isSuccessfulPayload(payload),
    message: payload?.message || "",
    payload,
  };
}

function getStatusTone(statusId, statusName) {
  const name = `${statusName || ""}`.toLowerCase();

  if (/(resolv|close|complet|done)/.test(name)) return "resolved";
  if (/(reject|declin|cancel)/.test(name)) return "rejected";
  if (/(progress|review|process|assign|open|hold)/.test(name)) return "in_progress";
  if (Number(statusId) === 0 || name === "new") return "new";
  return "in_progress";
}

function mapApiGrievance(item, index) {
  const statusName = `${item?.status_name ?? ""}`.trim() || "New";
  const attachmentName = `${item?.attachment_name ?? ""}`.trim();
  const attachmentUrl = `${item?.attachment_url ?? ""}`.trim();

  return {
    id: `${item?.id ?? `grievance-${index}`}`,
    refNo: `${item?.ref_no ?? ""}`.trim() || `#${item?.id ?? index + 1}`,
    typeId: item?.type_id ?? null,
    typeName: `${item?.type_name ?? ""}`.trim() || "General",
    subject: `${item?.subject ?? ""}`.trim() || "(No subject)",
    details: `${item?.details ?? ""}`.trim(),
    severity: `${item?.severity ?? ""}`.trim(),
    statusId: item?.status_id ?? null,
    statusName,
    statusTone: getStatusTone(item?.status_id, statusName),
    raisedAt: `${item?.raised_at ?? ""}`.trim(),
    closedAt: `${item?.closed_at ?? ""}`.trim(),
    attachment:
      attachmentName || attachmentUrl
        ? { name: attachmentName || "Attachment", url: attachmentUrl }
        : null,
  };
}

export async function getGrievanceTypes() {
  const result = await callGrievanceApi("listGrievanceType");

  if (!result.success) {
    return { success: false, message: result.message || "Unable to load grievance types.", data: [] };
  }

  const list = Array.isArray(result.payload?.data) ? result.payload.data : [];
  return {
    success: true,
    data: list
      .map((type) => ({ id: `${type?.id ?? ""}`.trim(), name: `${type?.name ?? ""}`.trim() }))
      .filter((type) => type.id && type.name),
  };
}

export async function getGrievances() {
  const result = await callGrievanceApi("listGrievances");

  if (!result.success) {
    return { success: false, message: result.message || "Unable to load your grievances.", data: [] };
  }

  const list = Array.isArray(result.payload?.data) ? result.payload.data : [];
  return { success: true, data: list.map(mapApiGrievance) };
}

export async function submitGrievance({ typeId, subject, details, attachment = null }) {
  const formData = new FormData();
  formData.set("type", `${typeId}`);
  formData.set("subject", `${subject || ""}`.trim());
  formData.set("details", `${details || ""}`.trim());
  if (attachment) {
    formData.set("attachment", attachment, attachment.name);
  }

  const result = await callGrievanceApi("addGrievance", { method: "POST", body: formData });

  if (!result.success) {
    return { success: false, message: result.message || "Unable to submit your grievance." };
  }

  const data = result.payload?.data;
  const record = Array.isArray(data) ? data[0] : data;
  const refNo =
    `${record?.ref_no ?? result.payload?.ref_no ?? ""}`.trim() ||
    (record?.id ?? result.payload?.id ? `GRV-${String(record?.id ?? result.payload?.id).padStart(6, "0")}` : "");

  return {
    success: true,
    refNo,
    message: result.message || "Your grievance has been submitted to HR.",
  };
}
