# Advanced Reporting Module - Production Readiness Report

This report outlines the current state of the Advanced Reporting Module, highlighting missing features, security vulnerabilities, performance bottlenecks, and UI/UX gaps that need to be addressed before deploying to a production environment.

## 1. Security & Authentication Issues
* **Missing Role-Based Access Control (RBAC):** The routes in `advanced-report.routes.ts` use `requireAuth`, which ensures the user is logged in. However, they do not verify if the user has the 'reports' or 'advanced-reports' permission (e.g., using `requireAuth` with a required module).
* **No Object-Level Permissions:** Users from the same company can currently view or overwrite each other's schedules if not strictly filtered by `userId`.
* **Prisma Injection Vulnerability:** In `advanced-report.controller.ts`, the code spreads user input directly into Prisma queries: `where: { companyId, ...filters }`. If `filters` is not strictly validated via Zod, a malicious user could pass unintended query operators to access unauthorized data.

## 2. Performance & Scalability Issues
* **Hardcoded Data Limits:** The `advanced-report.controller.ts` currently has a hardcoded `take: 200` limit for fetching data. While good for testing, production environments require proper pagination (offset/limit or cursor-based) or background stream processing.
* **Large File Exports:** For companies with thousands of employees, generating a massive `.xlsx` file in-memory using `xlsx.write({ type: 'buffer' })` can block the Node.js event loop and cause Out-Of-Memory (OOM) crashes. Production apps typically use streaming (e.g., `exceljs` streams) or generate large reports via background workers (saving to AWS S3/GCP Cloud Storage) and emailing a download link.
* **Frontend Data Aggregation:** The Recharts graph aggregates data on the frontend. If the query returns 50,000 rows, the browser will freeze. Aggregation (GROUP BY) should be pushed to the database via Prisma `groupBy`.

## 3. Missing Features & Functional Gaps
* **Frontend "Save Template" is Incomplete:** The UI has a "Save Template" button, but it is not connected to the `createTemplate` API. Users cannot save their Drag & Drop configurations for later use.
* **Frontend Scheduling is a Mock:** The `handleScheduleSubmit` function inside `AdvancedReportBuilder.tsx` currently just shows an `alert()`. It does not send the CRON expression or emails to the `/schedules` API endpoint.
* **Backend Email Delivery:** The `report-scheduler.job.ts` cron job is set up to find due reports, but the actual logic to generate the Excel file and send it via email (e.g., using Nodemailer/SendGrid) is currently mocked/commented out.
* **Load Saved Templates:** There is no UI dropdown to load previously saved templates. The backend `getTemplates` API is ready, but the frontend doesn't consume it yet.

## 4. UI/UX Improvements Needed
* **Loading States & Error Boundaries:** The "Generate" and "Export" buttons do not show loading spinners. If an export takes 10 seconds, the user might click the button multiple times.
* **Chart Flexibility:** Currently, the chart only supports a simple Bar Chart with a basic "Group By" count. In production, users will want to select the Y-Axis (e.g., Sum of Salary) instead of just "Count".
* **Column Ordering Bug Potential:** AG Grid columns are passed as `columnDefs`. When reordering in the Drag & Drop list, the grid updates, but saving that specific state (including column widths and applied filters inside the grid) requires hooking into AG Grid's `getColumnState()`.

---

### Recommended Next Steps for Production:

1. **Step 1 (Critical):** Connect the frontend "Schedule" and "Save Template" buttons to their respective backend APIs.
2. **Step 2 (Security):** Add strict Zod validation for `filters` to prevent injection, and add RBAC permissions to the API routes.
3. **Step 3 (Performance):** Implement server-side pagination for the Data Grid and server-side aggregation for the Charts.
4. **Step 4 (Completion):** Implement the actual Nodemailer logic in `report-scheduler.job.ts` so scheduled reports are actually delivered.
