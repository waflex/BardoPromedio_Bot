function guarded(name, task) {
  return async (...args) => {
    try {
      return await task(...args);
    } catch (error) {
      console.error("[" + name + "]", error?.name, error?.code ?? "Task failed");
    }
  };
}

function schedule(name, task, interval, immediate = false) {
  let running = false;
  const run = guarded(name, async () => {
    if (running) return;
    running = true;
    try {
      await task();
    } finally {
      running = false;
    }
  });
  if (immediate) void run();
  return setInterval(run, interval);
}

module.exports = { guarded, schedule };
