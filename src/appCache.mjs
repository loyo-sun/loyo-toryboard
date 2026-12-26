// Only remove data owned by LOYO Storyboard, including older browser builds.
const ownKey = (key) =>
  [
    "framecut",
    "lastFrame",
    "frameStyle",
    "loyo.image.api",
    "loyo.image.key",
  ].includes(key) || key.startsWith("framecut.");

export function clearBrowserKeys(storage) {
  const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i));
  for (const key of keys) if (key && ownKey(key)) storage.removeItem(key);
}

export function clearProjects(db) {
  // Clearing the store leaves the schema usable by other open tabs.
  if (!db) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("projects", "readwrite");
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error || new Error("Project reset aborted"));
    tx.objectStore("projects").clear();
  });
}
