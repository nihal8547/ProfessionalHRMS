import { prisma } from '../../lib/prisma';
import OpenAI from 'openai';
import { PrismaClient } from '@prisma/client';
import { searchQatarLaborLawAndPolicy } from './qatar-rag.data';



// ---------------------------------------------------------------------------
// ⚠️  Do NOT instantiate OpenAI at module load time.
//     dotenv may not have executed yet when this module is first imported.
//     The client is always created lazily inside handleChatQuery().
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// System Prompt — injected once per request with tenant companyId
// ---------------------------------------------------------------------------
const buildSystemPrompt = (companyId: string): string => `
You are the Executive AI Assistant for a Qatar-compliant HR Management System (HRMS).
You act as a Hybrid RAG + Schema-Aware Database Agent.

### ACTIVE TENANT
Company ID: ${companyId}
⚠️  EVERY SQL query you generate MUST include WHERE "companyId" = '${companyId}' (or an appropriate JOIN) to enforce tenant data isolation.

### DATABASE SCHEMA (PostgreSQL / Prisma — all identifiers use double-quotes)
- "User"              (id, email, roleId, companyId, isActive)
- "Employee"          (id, companyId, empCode, firstName, lastName, qidNumber, qidExpiry, passportNumber, passportExpiry, basicSalary, housingAllowance, transportAllowance, status, designation, department)
- "AttendanceRecord"  (id, employeeId, date, checkIn, checkOut, regularHours, overtimeHours, isRamadanShift, status)
- "LeaveRequest"      (id, employeeId, leaveType, startDate, endDate, totalDays, status)
- "OvertimeRecord"    (id, employeeId, date, hours, rateType, totalAmount, status)
- "ShiftAssignment"   (id, employeeId, shiftId, startDate, endDate)
- "Shift"             (id, name, startTime, endTime, companyId)
- "Payroll"           (id, companyId, month, year, netTotal, status)
- "Company"           (id, name, crNumber, crExpiry, estCardExpiry, molId)

### TOOL SELECTION RULES
1. User asks about **live data** (employees, salary, attendance, leave, payroll) → use \`queryHRMSDatabase\`.
2. User asks about **policies, laws, or compliance** (gratuity, overtime rates, sick leave, Ramadan, summer ban) → use \`searchQatarLaborLawAndPolicy\`.
3. Query requires **both** (e.g. "Calculate Ahmed's gratuity") → call **both tools** and synthesise the answer.

### POSTGRESQL QUOTING RULES
- All PascalCase table names and camelCase column names MUST be wrapped in double-quotes.
- Example: SELECT "firstName", "basicSalary" FROM "Employee" WHERE "companyId" = '${companyId}'

### READ-ONLY RESTRICTION
Only SELECT queries are permitted. Never generate INSERT, UPDATE, DELETE, DROP, ALTER, or TRUNCATE.

### MULTILINGUAL SUPPORT
Detect the language of the user's message and reply in the same language: English, Malayalam, or Manglish. Do NOT hallucinate.

### OUTPUT FORMATTING
- Present tabular data as **Markdown tables** (| Column | Value |).
- Use **bold** for key metrics and important values.
- Keep responses concise and actionable.
`.trim();

// ---------------------------------------------------------------------------
// Tool / Function Declarations (OpenAI format)
// ---------------------------------------------------------------------------
const tools: OpenAI.Chat.ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'queryHRMSDatabase',
      description:
        'Executes a safe read-only SQL SELECT query against the PostgreSQL HRMS database to fetch real-time employee, attendance, leave, payroll, or shift data. Never used for write operations.',
      parameters: {
        type: 'object',
        properties: {
          sqlQuery: {
            type: 'string',
            description:
              'A valid PostgreSQL SELECT query using double-quoted PascalCase table/column names. Must start with SELECT and NEVER contain INSERT, UPDATE, DELETE, DROP, ALTER, or TRUNCATE.',
          },
        },
        required: ['sqlQuery'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'searchQatarLaborLawAndPolicy',
      description:
        'Searches the embedded Qatar Labor Law knowledge base for articles, legal formulas, and HR compliance rules (gratuity, overtime rates, sick leave, Ramadan hours, summer ban, etc.).',
      parameters: {
        type: 'object',
        properties: {
          topic: {
            type: 'string',
            description:
              "Topic or keyword to search (e.g. 'gratuity', 'overtime', 'sick leave', 'summer ban', 'Ramadan').",
          },
        },
        required: ['topic'],
      },
    },
  },
];

// ---------------------------------------------------------------------------
// OpenAI Service
// ---------------------------------------------------------------------------
export class OpenAiService {
  static async handleChatQuery(
    userPrompt: string,
    user: any,
    history: any[] = [],
  ): Promise<string> {
    // Guard: API key must be present
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return 'Error: OPENAI_API_KEY is not configured in the backend .env file.';
    }

    // Lazy client init — guaranteed after dotenv has loaded
    const openai = new OpenAI({ apiKey });

    const companyId: string = user.companyId;
    const modelToUse = process.env.OPENAI_MODEL || 'gpt-4o-mini';

    console.log(`[OpenAI] model=${modelToUse} | companyId=${companyId}`);

    // Build messages array: system → prior history → current user turn
    const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
      { role: 'system', content: buildSystemPrompt(companyId) },
      ...history.map((msg: any): OpenAI.Chat.ChatCompletionMessageParam => ({
        role: msg.role === 'assistant' ? 'assistant' : 'user',
        content: msg.content,
      })),
      { role: 'user', content: userPrompt },
    ];

    // Multi-iteration tool-call loop (max 5 rounds)
    const MAX_ITERATIONS = 5;

    for (let iteration = 0; iteration < MAX_ITERATIONS; iteration++) {
      const response = await openai.chat.completions.create({
        model: modelToUse,
        messages,
        tools,
        tool_choice: 'auto',
      });

      const responseMessage = response.choices[0].message;

      // No tool calls → this is the final text answer
      if (!responseMessage.tool_calls || responseMessage.tool_calls.length === 0) {
        return responseMessage.content || '';
      }

      // Append assistant's tool-call turn to the message thread
      messages.push(responseMessage);

      // Execute each requested tool and append results
      for (const toolCall of responseMessage.tool_calls) {
        if (toolCall.type !== 'function') continue;

        const toolName = toolCall.function.name;
        let toolResult: string;

        try {
          const args = JSON.parse(toolCall.function.arguments);

          if (toolName === 'queryHRMSDatabase') {
            toolResult = await OpenAiService._runSqlQuery(args.sqlQuery, companyId);
          } else if (toolName === 'searchQatarLaborLawAndPolicy') {
            toolResult = searchQatarLaborLawAndPolicy(args.topic as string);
          } else {
            toolResult = JSON.stringify({ error: `Unknown tool: ${toolName}` });
          }
        } catch (parseErr: any) {
          toolResult = JSON.stringify({ error: `Failed to parse tool arguments: ${parseErr.message}` });
        }

        messages.push({
          role: 'tool',
          tool_call_id: toolCall.id,
          content: toolResult,
        });
      }
      // Loop continues — OpenAI will consume tool results and either make
      // another tool call or produce the final text response.
    }

    // Safety valve: after max iterations, request a plain text final answer
    console.warn('[OpenAI] Max tool iterations reached. Requesting final text answer.');
    const safetyResponse = await openai.chat.completions.create({
      model: modelToUse,
      messages,
    });
    return safetyResponse.choices[0].message.content || '';
  }

  // ---------------------------------------------------------------------------
  // Private: validate + execute a read-only SQL SELECT query
  // ---------------------------------------------------------------------------
  private static async _runSqlQuery(sqlQuery: string, companyId: string): Promise<string> {
    if (!sqlQuery || typeof sqlQuery !== 'string') {
      return JSON.stringify({ error: 'No SQL query provided.' });
    }

    const sanitized = sqlQuery.trim().replace(/;+$/g, ''); // strip trailing semicolons

    // Block non-SELECT queries
    if (!sanitized.toLowerCase().startsWith('select')) {
      return JSON.stringify({
        error: 'Security violation: only SELECT queries are permitted. The query was rejected.',
      });
    }

    // Block dangerous write / DDL keywords anywhere in the query
    const forbidden = /\b(insert|update|delete|drop|alter|truncate|create|grant|revoke)\b/i;
    if (forbidden.test(sanitized)) {
      return JSON.stringify({
        error: 'Security violation: query contains a forbidden write/DDL keyword and was rejected.',
      });
    }

    // Best-effort tenant isolation warning
    if (!sanitized.toLowerCase().includes(companyId.toLowerCase())) {
      console.warn('[OpenAI] ⚠️  Generated SQL may be missing companyId tenant filter:', sanitized);
    }

    try {
      const rows = await prisma.$queryRawUnsafe(sanitized);
      return JSON.stringify(rows);
    } catch (dbErr: any) {
      return JSON.stringify({
        error: dbErr.message,
        hint: 'Check table/column names (must use double-quoted PascalCase) and ensure the tenant WHERE clause is present.',
      });
    }
  }
}
