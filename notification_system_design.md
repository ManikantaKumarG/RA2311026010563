# Stage 1

## System Design and Implementation Strategy: Campus Notifications Platform

### Introduction
Building a robust campus notification platform requires careful attention to both observability and the end-user experience. As the volume of real-time updates regarding placements, academic results, and campus events grows, it becomes critical to have a system that tracks application health through structured logging while ensuring students never miss high-stakes announcements. This document outlines the architectural approach for the logging middleware and the priority-based notification inbox.

### 1. Authentication and Repository Setup
Before interacting with the core services, the application must authenticate against the testing server. The flow begins with a registration process using verified university credentials, which provisions a unique Client ID and Secret. These credentials are then exchanged for a Bearer authorization token. This token is used to secure all subsequent interactions with the protected API endpoints. 

The codebase is organized within a public repository, utilizing strict naming conventions to maintain anonymity during the evaluation process. The architecture intentionally separates concerns into distinct directories, notably isolating the logging middleware from the main frontend and backend applications to promote code reusability.

### 2. Logging Middleware Architecture
Observability is handled by a custom, reusable logging package. Rather than relying on standard console outputs, this middleware pushes structured log events to a centralized API. 

The core logging function takes four specific parameters: `stack`, `level`, `package`, and `message`. 
*   **Stack:** Differentiates the environment, ensuring logs are correctly attributed to either the frontend or backend.
*   **Level:** Ranges from debugging and informational messages to critical and fatal errors, allowing for granular filtering during troubleshooting.
*   **Package:** Strictly typed based on the execution context. For instance, backend logs might originate from a `controller` or `db` handler, while frontend logs are tied to specific `components`, `hooks`, or `states`.

Whenever a significant lifecycle event occurs or an error is caught, this function formats the JSON payload and issues a POST request to the logging service, securely attaching the Bearer token. This structured approach means that months down the line, developers can easily reconstruct the application state and trace issues back to their exact origin.

### 3. Priority Inbox Algorithm (Stage 1)
The primary user-facing challenge in the application is information overload. To solve this, the system implements a Priority Inbox designed to always surface the top 10 most critical unread notifications.

The priority metric is derived from two distinct factors: category weight and recency.
*   **Weighting:** Not all notifications carry the same urgency. Placement updates are the most critical and receive the highest weight (3). Academic results follow closely behind (2), while general campus events have the lowest priority (1).
*   **Recency:** Within the same category, newer notifications must appear first based on their timestamp. 

*Implementation Approach:*
To compute the top 10 notifications efficiently without relying on database queries, we calculate a composite score for each item. The formula scales the category weight significantly higher than the timestamp value. By doing this, a newer "Event" notification will never outrank an older "Placement" notification, satisfying the primary sorting requirement. The timestamp simply acts as a tie-breaker for items sharing the same category weight.

For batch processing the payload, a standard sorting algorithm sorts the array by this computed score in descending order, after which the top 'n' items are sliced from the array. In a continuous stream scenario where new notifications constantly arrive, maintaining a min-heap data structure of size 10 would be highly optimal. As new messages come in, their score is compared against the lowest score currently in the heap. If the new score is higher, the minimum element is ejected and the new one is inserted, keeping the memory footprint minimal and ensuring fast retrievals.

### Conclusion
By combining a strict, modular logging strategy with a highly optimized, user-centric sorting algorithm for notifications, the platform remains highly observable for developers and deeply functional for students.
