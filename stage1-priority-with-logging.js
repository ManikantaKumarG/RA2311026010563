const { Log } = require("./logging_middleware");

const API_URL = "http://20.207.122.201/evaluation-service/notifications";

const typeWeight = {
  Placement: 3,
  Result: 2,
  Event: 1,
};

function computeScore(notification) {
  const weight = typeWeight[notification.Type] ?? 0;
  const timestamp = Date.parse(notification.Timestamp);
  if (Number.isNaN(timestamp)) {
    throw new Error(`Invalid Timestamp: ${notification.Timestamp}`);
  }
  // Formula prioritizes weight deeply over timestamp
  return weight * 1_000_000_000_000 + timestamp; 
}

function topNotifications(notifications, limit = 10) {
  return notifications
    .map((notification) => ({
      ...notification,
      score: computeScore(notification),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

async function fetchNotifications(token) {
  if (!token) {
    throw new Error("No API token provided.");
  }

  const response = await fetch(API_URL, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    },
  });

  if (!response.ok) {
    throw new Error(`Fetch failed: ${response.status} ${response.statusText}`);
  }

  const body = await response.json();
  if (!Array.isArray(body.notifications)) {
    throw new Error("Unexpected API response: missing notifications array");
  }

  return body.notifications;
}

async function main() {
  const token = process.env.NOTIFICATION_API_TOKEN;
  const limit = 10;

  try {
    // Log the start of the process
    await Log("backend", "info", "utils", "Starting Priority Inbox fetch process");

    if (!token) {
      await Log("backend", "error", "auth", "Missing NOTIFICATION_API_TOKEN");
      console.error("Error: Please set NOTIFICATION_API_TOKEN environment variable.");
      process.exit(1);
    }

    const notifications = await fetchNotifications(token);
    await Log("backend", "info", "service", `Successfully fetched ${notifications.length} notifications`);

    const top = topNotifications(notifications, limit);
    await Log("backend", "info", "utils", "Successfully computed top 10 priority notifications");

    console.log(`\n=== TOP ${limit} PRIORITY INBOX ===\n`);
    top.forEach((item, index) => {
      console.log(
        `${index + 1}. [${item.Type}] ${item.Message}\n    Time: ${item.Timestamp}`
      );
    });
    console.log(`\n(Priority logic: Placement > Result > Event + Recency)`);

  } catch (error) {
    console.error("Error:", error.message || error);
    // Log the fatal error
    await Log("backend", "fatal", "service", `Stage 1 execution failed: ${error.message}`);
    process.exit(1);
  }
}

main();
