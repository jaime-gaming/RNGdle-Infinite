let worker,
  serial = 0,
  // True once the worker holds both tables. The first screen opens on the
  // scoring table alone, so a roll can arrive while the badge grid is still
  // downloading; the play button waits for this instead of failing the roll.
  ready = false;
const pending = new Map();
function reset(message) {
  worker?.terminate();
  worker = null;
  ready = false;
  for (const request of pending.values()) {
    clearTimeout(request.timer);
    request.reject(new Error(message));
  }
  pending.clear();
}
function request(type, payload = {}) {
  return new Promise((resolve, reject) => {
    try {
      if (!worker) {
        worker = new Worker(new URL("./roll.worker.js", import.meta.url), {
          type: "module",
        });
        worker.onmessage = ({ data }) => {
          // The worker reports table readiness with the request that asked for
          // it, so a slow badge download is visible without polling the page.
          if (typeof data.ready === "boolean") ready = data.ready;
          const request = pending.get(data.id);
          if (!request) return;
          pending.delete(data.id);
          clearTimeout(request.timer);
          if (data.error) request.reject(new Error(data.error));
          else request.resolve(data.result);
        };
        worker.onerror = () =>
          reset(
            "The random-roll worker could not start. Please retry in a current browser.",
          );
        worker.onmessageerror = () =>
          reset("Unable to read the roll result. Please retry.");
      }
      const id = ++serial;
      const timer = setTimeout(
        () =>
          reset(
            "Loading the scoring data took too long. Check your connection and retry.",
          ),
        60000,
      );
      pending.set(id, { resolve, reject, timer });
      worker.postMessage({ id, type, ...payload });
    } catch (error) {
      reset("Unable to load scoring data. Please retry.");
      reject(error);
    }
  });
}
export const prepareRolls = () => request("init");
export const scoringTablesReady = () => ready;
export const requestScoringStatus = () => request("status");
export const generateRoll = () => request("roll");
export const generateChestRolls = (minTier, count = 1) =>
  request("roll-chest", { minTier, count });

export const restoreRoll = (number) => request("restore", { number });
export const generateRollNumbers = (count) => request("roll-many", { count });
export const restoreRolls = (numbers) => request("restore-many", { numbers });
