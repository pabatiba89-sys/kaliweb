export function assetState(records) {
  if (records.some((x) => x.status.key === "success")) return "done";
  if (records.some((x) => x.status.key === "processing")) return "training";
  if (records.some((x) => x.status.key === "failed")) return "failed";
  return records.length ? "unknown" : "todo";
}
export function filmState(records) {
  const keys = records.map((x) => x.status.key);
  if (keys.includes("published")) return ["done", "done"];
  return [
    keys.includes("success")
      ? "done"
      : keys.includes("processing")
        ? "making"
        : keys.includes("failed")
          ? "failed"
          : "todo",
    "todo",
  ];
}
export function configState(scope) {
  if (!scope) return "unknown";
  try {
    const config = JSON.parse(
      localStorage.getItem("director:flows:1:" + scope),
    );
    return config && Object.keys(config).length ? "done" : "todo";
  } catch {
    return "unknown";
  }
}
