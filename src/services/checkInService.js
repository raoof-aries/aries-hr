/**
 * TEMPORARY MOCK: there is no check-in backend yet.
 * Any QR code is accepted and check-ins are kept in this browser only.
 * To go live, replace the bodies of these functions with API calls and keep
 * the returned shapes the same; the screens need no changes.
 */
const RECORDS_STORAGE_KEY = "aries-hr.mock-check-ins";
const ROTATION_STORAGE_KEY = "aries-hr.mock-check-in-rotation";

export const CHECK_IN_CATEGORY = {
  CEO_RESERVED: "ceo-reserved",
  RESERVED: "reserved",
  NORMAL: "normal",
};

const CATEGORY_ROTATION = [
  CHECK_IN_CATEGORY.CEO_RESERVED,
  CHECK_IN_CATEGORY.RESERVED,
  CHECK_IN_CATEGORY.NORMAL,
];

function readRecords() {
  try {
    const records = JSON.parse(localStorage.getItem(RECORDS_STORAGE_KEY));
    return Array.isArray(records) ? records : [];
  } catch {
    return [];
  }
}

function findRecord(code) {
  return readRecords().find((record) => record.code === code) || null;
}

// QR text containing "ceo", "reserved" or "normal" picks that category.
// Any other QR takes the next category in turn, so all three can be tested.
function pickCategory(code) {
  const text = code.toLowerCase();
  if (/\bceo\b/.test(text)) return CHECK_IN_CATEGORY.CEO_RESERVED;
  if (/\breserved\b/.test(text)) return CHECK_IN_CATEGORY.RESERVED;
  if (/\bnormal\b/.test(text)) return CHECK_IN_CATEGORY.NORMAL;

  const turn = Number(localStorage.getItem(ROTATION_STORAGE_KEY)) || 0;
  localStorage.setItem(ROTATION_STORAGE_KEY, String(turn + 1));
  return CATEGORY_ROTATION[turn % CATEGORY_ROTATION.length];
}

/** Returns the existing check-in for a code, or null. */
export async function getCheckIn(code) {
  return findRecord(code);
}

/** Checks a code in. `alreadyCheckedIn` is true if it was checked in before. */
export async function submitCheckIn(code) {
  const existing = findRecord(code);
  if (existing) {
    return { alreadyCheckedIn: true, record: existing };
  }

  const record = {
    code,
    category: pickCategory(code),
    checkedInAt: new Date().toISOString(),
  };
  localStorage.setItem(
    RECORDS_STORAGE_KEY,
    JSON.stringify([...readRecords(), record]),
  );
  return { alreadyCheckedIn: false, record };
}

/** Test helper: forgets all check-ins so the same QR can be used again. */
export function clearTestCheckIns() {
  localStorage.removeItem(RECORDS_STORAGE_KEY);
}
