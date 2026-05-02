// logging_middleware/index.js
const API_URL = "http://20.207.122.201/evaluation-service/logs";

const VALID_STACKS = ["backend", "frontend"];
const VALID_LEVELS = ["debug", "info", "warn", "error", "fatal"];
const VALID_PACKAGES = [
  "cache", "controller", "cron_job", "db", "domain", "handler", "repository", "route", "service", // backend
  "api", "component", "hook", "page", "state", "style", // frontend
  "auth", "config", "middleware", "utils" // both
];

/**
 * Reusable Logging Middleware
 * @param {string} stack - e.g., 'backend' or 'frontend'
 * @param {string} level - e.g., 'info', 'error'
 * @param {string} pkg - e.g., 'api', 'component', 'handler'
 * @param {string} message - Descriptive log message
 */
async function Log(stack, level, pkg, message) {
  if (!VALID_STACKS.includes(stack)) throw new Error(`Invalid stack: ${stack}`);
  if (!VALID_LEVELS.includes(level)) throw new Error(`Invalid level: ${level}`);
  if (!VALID_PACKAGES.includes(pkg)) throw new Error(`Invalid package: ${pkg}`);

  const token = process.env.NOTIFICATION_API_TOKEN;
  if (!token) {
    console.warn("Logging failed: NOTIFICATION_API_TOKEN is not set in environment.");
    return;
  }

  const payload = {
    stack: stack,
    level: level,
    package: pkg,
    message: message
  };

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      console.error(`Log API returned ${response.status}: ${response.statusText}`);
    } else {
      const data = await response.json();
      // Optional: console.log(`Log successfully pushed: ${data.logID}`);
    }
  } catch (error) {
    console.error("Failed to push log:", error);
  }
}

module.exports = { Log };
