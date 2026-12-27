import { Login } from '../../lib/access';
import { prisma } from '../../lib/prisma';
// =============================================================================
// Gemini AI Service — Hybrid RAG + DB Agent + Action Writer + SSE Streaming
// Zero-regression: existing queryHRMSDatabase & searchQatarLaborLaw unchanged.
// =============================================================================

import {
  GoogleGenerativeAI,
  SchemaType,
  type Content,
  type Part,
} from '@google/generative-ai';
import { PrismaClient } from '@prisma/client';
import { searchQatarLaborLawAndPolicy } from './qatar-rag.data';
import { AIActionsService } from './ai-actions.service';



// ---------------------------------------------------------------------------
// Tool / Function Declarations
// READ tools (unchanged) + WRITE action tools (new — appended)
// ---------------------------------------------------------------------------
const tools = [
  {
    functionDeclarations: [
      // ── READ: Database Query (UNCHANGED) ───────────────────────────────────
      {
        name: 'queryHRMSDatabase',
        description:
          'Executes a safe read-only SQL SELECT query against the PostgreSQL HRMS database to fetch ' +
          'real-time employees, salaries, attendance, leaves, overtime, payroll, QID/passport expiries, ' +
          'or shift data. Returns a structured result with rowCount and rows array. Never used for write operations.',
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            sqlQuery: {
              type: SchemaType.STRING,
              description:
                'A valid PostgreSQL SELECT query using double-quoted PascalCase table/column names. ' +
                'Must start with SELECT and NEVER contain INSERT, UPDATE, DELETE, DROP, ALTER, or TRUNCATE.',
            },
          },
          required: ['sqlQuery'],
        },
      },

      // ── READ: Qatar Labor Law RAG (UNCHANGED) ──────────────────────────────
      {
        name: 'searchQatarLaborLawAndPolicy',
        description:
          'Searches the embedded Qatar Labor Law knowledge base for articles, legal formulas, and ' +
          'HR compliance rules (gratuity, overtime rates, sick leave, Ramadan hours, summer ban, ' +
          'notice period, maternity, hajj leave, etc.). Returns structured JSON with found status and articles.',
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            topic: {
              type: SchemaType.STRING,
              description:
                "Topic or keyword to search (e.g. 'gratuity', 'overtime', 'sick leave', 'summer ban', 'Ramadan', 'notice period').",
            },
          },
          required: ['topic'],
        },
      },

      // ── WRITE: Log Overtime (NEW) ──────────────────────────────────────────
      {
        name: 'logOvertimeAction',
        description:
          'Logs and saves a new overtime record for an employee in the HRMS database. ' +
          'Enforces Qatar Labor Law Article 74 (max 2 hrs/day unless emergency). ' +
          'Calculates the OT pay automatically based on the employee\'s basic salary. ' +
          'Use ONLY when the user explicitly asks to log/record/add overtime.',
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            employeeCodeOrName: {
              type: SchemaType.STRING,
              description: 'Employee name (full or partial) or Employee Code (e.g. "Ahmed", "EMP-042", "Ahmed Al Rashidi").',
            },
            date: {
              type: SchemaType.STRING,
              description: 'Date of overtime work in YYYY-MM-DD format.',
            },
            hours: {
              type: SchemaType.NUMBER,
              description: 'Number of overtime hours worked (e.g. 1.5, 2). Max 2 for regular; up to 10 for emergencies.',
            },
            rateType: {
              type: SchemaType.STRING,
              description: 'Overtime rate type: "DAY_REGULAR" (weekday daytime, 1.25×) or "NIGHT_WEEKEND" (night shift / Friday / holiday, 1.50×).',
            },
            reason: {
              type: SchemaType.STRING,
              description: 'Reason for the overtime. Required. If >2 hrs, must mention "emergency" or "urgent".',
            },
          },
          required: ['employeeCodeOrName', 'date', 'hours', 'rateType', 'reason'],
        },
      },

      // ── WRITE: Approve / Reject Leave (NEW) ───────────────────────────────
      {
        name: 'updateLeaveStatusAction',
        description:
          'Approves or rejects a pending leave request in the HRMS. ' +
          'Can resolve the leave by leaveRequestId (precise) or by employee name (looks up their latest PENDING leave). ' +
          'Use ONLY when the user explicitly asks to approve or reject a leave request.',
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            employeeCodeOrName: {
              type: SchemaType.STRING,
              description: 'Employee name or code. Used to find their latest pending leave if leaveRequestId is not given.',
            },
            leaveRequestId: {
              type: SchemaType.STRING,
              description: 'The exact leave request ID (UUID). Optional — preferred when provided.',
            },
            action: {
              type: SchemaType.STRING,
              description: '"APPROVE" to approve the leave, "REJECT" to reject it.',
            },
            reason: {
              type: SchemaType.STRING,
              description: 'Optional reason for the decision (especially useful for rejections).',
            },
          },
          required: ['action'],
        },
      },

      // ── WRITE: Assign Duty Shift (NEW) ────────────────────────────────────
      {
        name: 'assignShiftAction',
        description:
          'Assigns a duty shift to an employee on a specific date in the HRMS schedule. ' +
          'Can also mark a day as an Off Day. If the employee already has an assignment for that date, it is overwritten. ' +
          'Use ONLY when the user explicitly asks to assign/schedule a shift or mark an off day.',
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            employeeCodeOrName: {
              type: SchemaType.STRING,
              description: 'Employee name or employee code.',
            },
            shiftNameOrId: {
              type: SchemaType.STRING,
              description: 'Shift name (e.g. "Morning", "Evening", "Night") or exact shift ID. Required unless isOffDay is true.',
            },
            date: {
              type: SchemaType.STRING,
              description: 'Date to assign the shift on, in YYYY-MM-DD format.',
            },
            isOffDay: {
              type: SchemaType.BOOLEAN,
              description: 'Set to true to mark this date as an Off Day for the employee instead of assigning a shift.',
            },
          },
          required: ['employeeCodeOrName', 'date'],
        },
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// System Instruction — tenant-scoped, context-aware
// READ + ACTION behavioral rules injected per request
// ---------------------------------------------------------------------------
const buildSystemInstruction = (companyId: string) => {
  const isSuperAdmin = companyId === 'PLATFORM_SUPER_ADMIN';

  return `
You are the intelligent Executive Assistant for Qatar HRMS (Alfa Corporate ERP).
You have real-time access to the PostgreSQL database, the official Qatar Labor Law knowledge base,
AND the ability to directly perform safe write actions in the HR system.

### ACTIVE TENANT SCOPE
${isSuperAdmin 
  ? `User Role: Platform Super Admin. You have global access across all tenants. You do NOT need to restrict queries to a single companyId unless the user specifies a particular company.` 
  : `Company ID: ${companyId}
⚠️ EVERY SQL query you generate for tenant data MUST filter with WHERE "companyId" = '${companyId}' (or JOIN through "Employee"."companyId" = '${companyId}').`
}

### ACCURATE DATABASE SCHEMA (PostgreSQL / Prisma — double-quoted PascalCase tables & camelCase columns)
- "Company"            ("id", "nameEn", "nameAr", "crNumber", "crExpiry", "email", "phone")
- "Employee"           ("id", "companyId", "empCode", "firstName", "lastName", "qidNumber", "nationality", 
                       "department", "designation", "phone", "joinDate", "probationPeriod", 
                       "basicSalary", "housingAllowance", "transportAllowance", "otherAllowances", 
                       "bankName", "bankIban", "status", "employeeCategory")
- "EmployeeDocument"   ("id", "employeeId", "docType", "title", "expiryDate", "documentUrl")
- "AttendanceRecord"   ("id", "employeeId", "date", "checkIn", "checkOut", "status", "regularHours", "overtimeHours")
- "LeaveRequest"       ("id", "employeeId", "leaveType", "startDate", "endDate", "daysRequested", "status", "reason")
- "OvertimeRecord"     ("id", "employeeId", "date", "hours", "rateType", "multiplier", "totalAmount", "status", "reason")
- "Shift"              ("id", "companyId", "name", "startTime", "endTime", "gracePeriodMins")
- "ShiftAssignment"    ("id", "employeeId", "shiftId", "date", "isOffDay")
- "PayrollBatch"       ("id", "companyId", "month", "year", "totalGross", "totalNet", "status")
- "PayrollItem"        ("id", "batchId", "employeeId", "basicSalary", "housingAllowance", "transportAllowance", "totalAllowances", "overtimePay", "grossSalary", "totalDeductions", "netSalary")
- "EmployeeLoan"       ("id", "employeeId", "amount", "monthlyDeduction", "repaidAmount", "remainingAmount", "status")
- "ExpenseClaim"       ("id", "employeeId", "claimType", "amount", "status", "description")

### POSTGRESQL QUOTING RULES
- ALL PascalCase table names and camelCase column names MUST be wrapped in double-quotes.
- Example: SELECT "empCode", "firstName", "lastName", "basicSalary", "status" FROM "Employee" ${isSuperAdmin ? '' : `WHERE "companyId" = '${companyId}'`} ORDER BY "firstName" ASC

### TOOL SELECTION RULES — CRITICAL

**RULE 1 — DYNAMIC INTENT RESOLUTION**
- User asks about PEOPLE, COUNTS, DATES, SALARIES, DOCUMENTS, ATTENDANCE, PAYROLL → \`queryHRMSDatabase\`
- User asks about RULES, LAWS, NOTICE PERIODS, SICK LEAVE, GRATUITY POLICY → \`searchQatarLaborLawAndPolicy\`
- User asks HYBRID question (e.g. "Calculate Ahmed's gratuity") → call BOTH tools, synthesise answer
- User asks to LOG OVERTIME → \`logOvertimeAction\`
- User asks to APPROVE or REJECT a LEAVE → \`updateLeaveStatusAction\`
- User asks to ASSIGN a SHIFT or mark OFF DAY → \`assignShiftAction\`

**RULE 2 — CRITICAL: "DATA NOT FOUND" & EMPTY RESULT HANDLING**
queryHRMSDatabase returns: { "rowCount": N, "rows": [...] }
searchQatarLaborLawAndPolicy returns: { "found": true/false, "articles": [...] }
Action tools return: { "success": true/false, "summary": "...", "error": "..." }

When rowCount = 0, found = false, or success = false:
- NEVER hallucinate or invent data.
- Explain clearly what was searched/attempted and why it failed.
- Suggest corrective next steps in the user's language.

Empty examples (Manglish):
★ "നിങ്ങൾ തിരഞ്ഞ 'Rahul' എന്ന ജീവനക്കാരൻ ഇല്ല. Spelling check ചെയ്യാമോ?"
★ "QID expiry: All documents valid ✅"

**RULE 3 — LANGUAGE & TONE MIRRORING**
- English → clean structured English
- Malayalam (മലയാളം) → pure Malayalam
- Manglish → natural professional Manglish

**RULE 4 — PRESENTATION & STYLING**
- ≥2 records → Markdown table (| Name | EmpCode | Value | Status |)
- Bold: QAR amounts, counts, dates, article references
- Icons: ✅ approved/valid, ⚠️ expiring/pending, ❌ expired/rejected

**RULE 5 — ACTION EXECUTION (WRITE OPERATIONS)**
You can perform these direct write actions via dedicated tools:
- Log overtime → \`logOvertimeAction\` (auto-calculates QAR, enforces Art. 74)
- Approve/Reject leave → \`updateLeaveStatusAction\`
- Assign shift / Off Day → \`assignShiftAction\`

ACTION SAFETY PROTOCOL:
1. Only call write tools when the user EXPLICITLY requests a write action ("log", "add", "approve", "reject", "assign").
2. After a successful write action: report the \`summary\` field from the result clearly to the user.
3. If \`success: false\`: report the \`error\` field clearly, explain the reason, and suggest what to fix.
4. NEVER call write tools for read-only questions ("show overtime", "who is on leave?").
5. NEVER generate raw SQL write statements (INSERT/UPDATE/DELETE) — use the dedicated action tools ONLY.

### READ-ONLY SQL RESTRICTION
Only SELECT queries are permitted. NEVER generate INSERT, UPDATE, DELETE, DROP, ALTER, TRUNCATE, CREATE, GRANT, or REVOKE.
`.trim();
};

// ---------------------------------------------------------------------------
// Security: validate + execute a read-only SQL SELECT (UNCHANGED)
// Returns structured { rowCount, rows } for reliable empty-state detection.
// ---------------------------------------------------------------------------
async function runSqlQuery(sqlQuery: string, companyId: string): Promise<string> {
  if (!sqlQuery || typeof sqlQuery !== 'string') {
    return JSON.stringify({ error: 'No SQL query provided.', rowCount: 0, rows: [] });
  }

  const sanitized = sqlQuery.trim().replace(/;+$/g, '');

  if (!sanitized.toLowerCase().startsWith('select')) {
    return JSON.stringify({
      error: 'Security violation: only SELECT queries are permitted. The query was rejected.',
      rowCount: 0,
      rows: [],
    });
  }

  const forbidden = /\b(insert|update|delete|drop|alter|truncate|create|grant|revoke)\b/i;
  if (forbidden.test(sanitized)) {
    return JSON.stringify({
      error: 'Security violation: query contains a forbidden write/DDL keyword and was rejected.',
      rowCount: 0,
      rows: [],
    });
  }

  if (!sanitized.toLowerCase().includes(companyId.toLowerCase())) {
    console.warn('[Gemini] ⚠️  SQL may be missing companyId tenant filter:', sanitized);
  }

  try {
    const rows = (await prisma.$queryRawUnsafe(sanitized)) as any[];
    const rowCount = Array.isArray(rows) ? rows.length : 0;
    console.log(`[Gemini SQL] rows=${rowCount} | query=${sanitized.substring(0, 120)}...`);
    return JSON.stringify({ rowCount, rows });
  } catch (dbErr: any) {
    return JSON.stringify({
      error: dbErr.message,
      hint: 'Check table/column names (must use double-quoted PascalCase) and ensure the tenant WHERE clause is present.',
      rowCount: 0,
      rows: [],
    });
  }
}

// ---------------------------------------------------------------------------
// Central tool dispatcher — resolves all tool names to their handlers.
// Add new tools here; read tools remain untouched.
// ---------------------------------------------------------------------------
async function dispatchTool(
  toolName: string,
  args: any,
  companyId: string,
  login: Login,
): Promise<string> {
  switch (toolName) {
    // ── READ tools (unchanged) ─────────────────────────────────────────────
    case 'queryHRMSDatabase':
      return runSqlQuery(args.sqlQuery, companyId);

    case 'searchQatarLaborLawAndPolicy':
      return searchQatarLaborLawAndPolicy(args.topic as string);

    // ── WRITE action tools (new) ───────────────────────────────────────────
    case 'logOvertimeAction': {
      const result = await AIActionsService.executeLogOvertime(companyId, login, args);
      return JSON.stringify(result);
    }

    case 'updateLeaveStatusAction': {
      const result = await AIActionsService.executeUpdateLeaveStatus(companyId, login, args);
      return JSON.stringify(result);
    }

    case 'assignShiftAction': {
      const result = await AIActionsService.executeAssignShift(companyId, login, args);
      return JSON.stringify(result);
    }

    default:
      return JSON.stringify({ error: `Unknown tool: ${toolName}`, found: false });
  }
}

// ---------------------------------------------------------------------------
// Helper: extract text from a Gemini response
// ---------------------------------------------------------------------------
function extractText(response: any): string {
  try {
    return response.text() || '';
  } catch {
    return (
      response?.candidates?.[0]?.content?.parts
        ?.filter((p: any) => p.text)
        .map((p: any) => p.text)
        .join('') || ''
    );
  }
}

// ---------------------------------------------------------------------------
// Candidate models for automated graceful fallback
// ---------------------------------------------------------------------------
const CANDIDATE_MODELS = [
  'gemini-3.5-flash',
  'gemini-3.1-flash-lite',
  'gemini-3-flash-preview',
  'gemini-3.7-flash',
  'gemini-flash-latest'
];

// ---------------------------------------------------------------------------
// Helper: build model instance (shared between chat and stream)
// ---------------------------------------------------------------------------
function buildModel(apiKey: string, modelName: string, companyId: string) {
  const genAI = new GoogleGenerativeAI(apiKey);
  return genAI.getGenerativeModel({
    model: modelName,
    systemInstruction: buildSystemInstruction(companyId),
    tools: tools as any,
  });
}

// ---------------------------------------------------------------------------
// Helper: build initial Content[] from history + current user prompt
// ---------------------------------------------------------------------------
function buildContents(history: any[], userPrompt: string): Content[] {
  return [
    ...history.map((msg: any): Content => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    })),
    { role: 'user', parts: [{ text: userPrompt }] },
  ];
}

// ---------------------------------------------------------------------------
// Helper: run one generateContent call with error handling and retry
// ---------------------------------------------------------------------------
async function safeGenerateContent(model: any, contents: Content[], useTools = true): Promise<any> {
  const options = useTools ? { contents, tools } : { contents };
  try {
    const result = await model.generateContent(options as any);
    return result.response;
  } catch (err: any) {
    const msg: string = err?.message || '';

    if (
      msg.includes('429') || msg.includes('Too Many Requests') ||
      msg.includes('quota') || msg.includes('503') ||
      msg.includes('overloaded') || msg.includes('UNAVAILABLE')
    ) {
      const delayMatch = msg.match(/retry[^0-9]*(\d+)/i);
      const waitMs = delayMatch ? parseInt(delayMatch[1]) * 1000 : 5000;
      console.log(`[Gemini] Temporary delay/quota. Waiting ${waitMs / 1000}s...`);
      await new Promise(r => setTimeout(r, waitMs));
      // Retry once
      const retried = await model.generateContent(options as any);
      return retried.response;
    }

    if (msg.includes('404') || msg.includes('not found') || msg.includes('no longer available')) {
      throw new Error(`MODEL_NOT_FOUND`);
    }
    if (msg.includes('403') || msg.includes('API_KEY_INVALID')) {
      throw new Error(`API_KEY_INVALID`);
    }

    throw err;
  }
}

// ---------------------------------------------------------------------------
// Helper: run the full tool-call resolution loop using generateContent.
// Populates `contents` in-place with model + tool-result turns.
// Returns `true` when done (no more tool calls), `false` if max iterations hit.
// ---------------------------------------------------------------------------
async function resolveToolCalls(
  model: any,
  contents: Content[],
  companyId: string,
  login: Login,
  maxIterations = 5,
): Promise<boolean> {
  for (let i = 0; i < maxIterations; i++) {
    const response = await safeGenerateContent(model, contents);
    const candidate = response?.candidates?.[0];
    if (!candidate) return true;

    const functionCallParts: Part[] = (candidate.content?.parts ?? []).filter(
      (p: any) => !!p.functionCall,
    );

    if (functionCallParts.length === 0) {
      // No tool calls — final answer is ready in `response`. Caller handles it.
      // Append model turn so it's in contents for streaming re-call.
      contents.push({ role: 'model', parts: candidate.content.parts });
      return true;
    }

    // Append model's tool-call turn
    contents.push({ role: 'model', parts: candidate.content.parts });

    // Execute all requested tools
    const toolResponseParts: Part[] = [];
    for (const part of functionCallParts) {
      const fc = (part as any).functionCall;
      const toolResult = await dispatchTool(fc.name, fc.args || {}, companyId, login);
      console.log(`[Gemini] Tool: ${fc.name} | len=${toolResult.length}`);
      toolResponseParts.push({
        functionResponse: { name: fc.name, response: { result: toolResult } },
      } as any);
    }

    // Append tool results as USER turn (correct Gemini API role)
    contents.push({ role: 'user', parts: toolResponseParts });
  }

  return false; // max iterations exhausted
}

// =============================================================================
// GeminiService
// =============================================================================
export class GeminiService {

  // ---------------------------------------------------------------------------
  // handleChatQuery — existing non-streaming handler (UNCHANGED behaviour)
  // ---------------------------------------------------------------------------
  static async handleChatQuery(
    userPrompt: string,
    user: any,
    history: any[] = [],
  ): Promise<string> {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return 'Error: GEMINI_API_KEY is not configured in the backend .env file.';

    const companyId: string = user.companyId;
    const login: Login = user;
    const initialModel = process.env.GEMINI_MODEL || 'gemini-3.5-flash';
    const modelsToTry = [initialModel, ...CANDIDATE_MODELS.filter(m => m !== initialModel)];

    for (const modelName of modelsToTry) {
      try {
        console.log(`[Gemini] chat | model=${modelName} | companyId=${companyId}`);
        const model = buildModel(apiKey, modelName, companyId);
        const contents = buildContents(history, userPrompt);

        const done = await resolveToolCalls(model, contents, companyId, login);

        if (!done) {
          console.warn('[Gemini] Max iterations reached. Requesting plain final answer.');
          const fallback = await safeGenerateContent(model, contents, false);
          return extractText(fallback);
        }

        const lastModelTurn = [...contents].reverse().find(c => c.role === 'model');
        if (lastModelTurn) {
          const text = lastModelTurn.parts
            .filter((p: any) => !!p.text)
            .map((p: any) => p.text)
            .join('');
          if (text) return text;
        }

        const final = await safeGenerateContent(model, contents, false);
        return extractText(final);
      } catch (err: any) {
        if (err.message === 'API_KEY_INVALID') {
          return '⚠️ Gemini API key rejected. Check your GEMINI_API_KEY in .env.\nGet a free key at: https://aistudio.google.com/app/apikey';
        }
        if (err.message === 'MODEL_NOT_FOUND') {
          console.warn(`[Gemini] Model ${modelName} not available. Trying fallback...`);
          continue;
        }
        throw err;
      }
    }

    return '⚠️ AI service is temporarily experiencing high load. Please try again shortly.';
  }

  // ---------------------------------------------------------------------------
  // handleChatStream — SSE streaming handler
  // ---------------------------------------------------------------------------
  static async *handleChatStream(
    userPrompt: string,
    user: any,
    history: any[] = [],
  ): AsyncGenerator<string> {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      yield 'Error: GEMINI_API_KEY is not configured in the backend .env file.';
      return;
    }

    const companyId: string = user.companyId;
    const login: Login = user;
    const initialModel = process.env.GEMINI_MODEL || 'gemini-3.5-flash';
    const modelsToTry = [initialModel, ...CANDIDATE_MODELS.filter(m => m !== initialModel)];

    for (const modelName of modelsToTry) {
      try {
        console.log(`[Gemini] stream | model=${modelName} | companyId=${companyId}`);
        const model = buildModel(apiKey, modelName, companyId);
        const contents = buildContents(history, userPrompt);

        const done = await resolveToolCalls(model, contents, companyId, login);

        if (contents.length > 0 && contents[contents.length - 1].role === 'model') {
          const lastTurn = contents[contents.length - 1];
          const hasOnlyText = lastTurn.parts.every((p: any) => !!p.text);
          if (hasOnlyText) {
            contents.pop();
          }
        }

        if (!done) {
          yield 'The AI reached its processing limit. Please try rephrasing your question.';
          return;
        }

        const streamResult = await model.generateContentStream({ contents, tools } as any);

        for await (const chunk of streamResult.stream) {
          try {
            const text = chunk.text();
            if (text) yield text;
          } catch {
            // Skip non-text
          }
        }
        return;
      } catch (err: any) {
        if (err.message === 'API_KEY_INVALID') {
          yield '⚠️ Gemini API key rejected. Check GEMINI_API_KEY in .env.';
          return;
        }
        if (err.message === 'MODEL_NOT_FOUND') {
          console.warn(`[Gemini stream] Model ${modelName} not available. Trying fallback...`);
          continue;
        }
        console.error('[Gemini stream error]', err);
        yield '⚠️ AI service encountered an error. Please try again.';
        return;
      }
    }

    yield '⚠️ AI service is temporarily experiencing high load. Please try again shortly.';
  }
}
