export const STORAGE_KEY = "digitalis.workspace.v1";
export const SESSION_KEY = "digitalis.session.v1";

export function safeJsonParse(value, fallback = null) {
  try {
    return JSON.parse(value);
  } catch (error) {
    return fallback;
  }
}

export function loadSavedStore(storage = localStorage) {
  try {
    const parsed = JSON.parse(storage.getItem(STORAGE_KEY));
    if (parsed && parsed.users) return parsed;
  } catch (error) {
    console.warn("Could not parse saved Digitalis workspace", error);
  }
  return { users: [] };
}

export function saveWorkspaceStore(store, storage = localStorage) {
  storage.setItem(STORAGE_KEY, JSON.stringify(store));
}

export function getSavedSession(storage = localStorage) {
  return storage.getItem(SESSION_KEY) || "";
}

export function setSavedSession(userId, storage = localStorage) {
  if (userId) storage.setItem(SESSION_KEY, userId);
  else storage.removeItem(SESSION_KEY);
}

export function resetSavedWorkspace(storage = localStorage) {
  storage.removeItem(STORAGE_KEY);
  storage.removeItem(SESSION_KEY);
}
