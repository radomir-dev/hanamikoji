const clsEntries = [];

const clsRectOf = (value) => {
  if (value === null || typeof value !== "object") {
    return null;
  }
  const { x, y, width, height } = value;
  if ([x, y, width, height].some((part) => typeof part !== "number")) {
    return null;
  }
  return { x, y, width, height };
};

const clsDescribeNode = (node) => {
  if (!(node instanceof Element)) {
    return node === null ? "(unknown)" : "#text";
  }
  const tag = node.tagName.toLowerCase();
  const id = node.id === "" ? "" : `#${node.id}`;
  const classes = [...node.classList]
    .slice(0, 3)
    .map((name) => `.${name}`)
    .join("");
  const text = (node.textContent ?? "").replaceAll(/\s+/gu, " ").trim().slice(0, 32);
  return text === "" ? `${tag}${id}${classes}` : `${tag}${id}${classes} "${text}"`;
};

const clsReadSource = (source) => {
  if (source === null || typeof source !== "object") {
    return null;
  }
  return {
    node: clsDescribeNode(source.node),
    previousRect: clsRectOf(source.previousRect),
    currentRect: clsRectOf(source.currentRect),
  };
};

const clsReadEntry = (entry) => {
  const { value, hadRecentInput, startTime } = entry;
  if (typeof value !== "number" || typeof hadRecentInput !== "boolean") {
    return null;
  }
  const rawSources = Array.isArray(entry.sources) ? entry.sources : [];
  const sources = rawSources.map(clsReadSource).filter((source) => source !== null);
  return { value, hadRecentInput, startTime, sources };
};

const clsObserver = new PerformanceObserver((list) => {
  for (const entry of list.getEntries()) {
    const read = clsReadEntry(entry);
    if (read !== null) {
      clsEntries.push(read);
    }
  }
});
clsObserver.observe({ type: "layout-shift", buffered: true });

window.__readLayoutShifts = () => clsEntries;
window.__clearLayoutShifts = () => {
  clsEntries.length = 0;
};
