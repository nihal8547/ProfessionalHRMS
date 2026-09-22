// =============================================================================
// Qatar Labor Law RAG Knowledge Base
// Law No. 14 of 2004 + Amendments + Ministerial Decisions
// =============================================================================

export interface LawArticle {
  topic: string;
  keywords: string[];
  content: string;
}

// ---------------------------------------------------------------------------
// Structured RAG Response Types
// ---------------------------------------------------------------------------
export interface RAGResult {
  found: boolean;
  topic: string;
  articles: LawArticle[];
  suggestion?: string;
}

export const QatarLaborLawKnowledge: LawArticle[] = [

  {
    topic: 'Article 4 – Non-Waiver of Rights',
    keywords: ['rights', 'waiver', 'non-waiver', 'minimum rights', 'employee rights',
      'cannot waive', 'waive rights', 'basic rights', 'legal minimum', 'entitlement waiver'],
    content: `Qatar Labor Law Article 4 – Non-Waiver of Rights:
• Any agreement that waives or reduces employee rights guaranteed by this Law is NULL and VOID.
• This applies even if the employee signs a waiver voluntarily.
• Minimum rights (leave, EOSB, overtime pay) CANNOT be contractually reduced below the statutory floor.
• Key implication: Employers cannot use employment contracts to circumvent Labor Law minimums.`,
  },

  {
    topic: 'Article 54 – End of Service Gratuity (EOSB)',
    keywords: ['gratuity', 'eosb', 'end of service', 'end-of-service', 'resignation',
      'termination', 'settlement', 'severance', 'final payment', 'service benefit'],
    content: `Qatar Labor Law Article 54 – EOSB / Gratuity:
• Minimum qualifying service: 1 year of continuous employment.
• Rate: 21 days of BASIC salary for each completed year of service.
• Pro-rata applies for fractions of a year beyond 1 year.
• Calculated on the LAST DRAWN basic salary (excludes allowances).
• Formula: EOSB = (Basic Salary ÷ 30) × 21 × Years of Service
• Example: Basic QAR 3,000 × 5 years → (3000÷30) × 21 × 5 = QAR 10,500
• Forfeiture: Employer may reduce/withhold under Article 61 (gross misconduct).`,
  },

  {
    topic: 'Article 73 – Normal Working Hours',
    keywords: ['working hours', 'duty hours', 'work schedule', 'shift hours',
      'daily hours', 'weekly hours'],
    content: `Qatar Labor Law Article 73 – Normal Working Hours:
• Maximum: 8 hours per day / 48 hours per week.
• Ramadan: Reduced to 6 hours/day, 36 hours/week for Muslim employees.
• Hours are exclusive of meal/rest breaks.
• Night shift: Work between 9 PM and 6 AM.`,
  },

  {
    topic: 'Article 74 & 75 – Overtime Rates & Limits',
    keywords: ['overtime', 'ot', 'extra hours', 'overtime rate', 'overtime pay',
      'overtime calculation', 'weekend overtime', 'holiday overtime', 'night overtime'],
    content: `Qatar Labor Law Article 74 & 75 – Overtime:
RATES:
• Weekday OT (day hours): Hourly rate × 1.25
• Night OT (9 PM – 6 AM): Hourly rate × 1.50
• Friday rest day: Hourly rate × 1.50
• Public holiday: Hourly rate × 1.50
LIMITS:
• Max OT: 2 hours/day (except emergencies). Total max: 10 hrs/day.
FORMULA:
• Hourly Rate = Basic Salary ÷ 30 ÷ 8
• OT Pay = Hourly Rate × OT Hours × Rate Multiplier
EXAMPLE: Basic QAR 3,000 → Hourly = QAR 12.50
• 2 hrs weekday OT → 12.50 × 2 × 1.25 = QAR 31.25`,
  },

  {
    topic: 'Article 80 – Annual Leave Entitlement',
    keywords: ['annual leave', 'vacation', 'leave entitlement', 'leave days', 'yearly leave',
      'leave balance', 'leave encashment', 'leave settlement', 'leave salary'],
    content: `Qatar Labor Law Article 80 – Annual Leave:
ENTITLEMENT:
• < 5 years service: 3 weeks (21 days) per year.
• ≥ 5 years service: 4 weeks (28 days) per year.
• Accrual: 1.75 days/month (<5 yrs) | 2.33 days/month (≥5 yrs).
LEAVE SETTLEMENT ON EXIT:
• Formula: (Basic Salary ÷ 30) × Remaining Leave Days
• Paid before proceeding on leave.`,
  },

  {
    topic: 'Article 116 – Annual Leave Scheduling Rights',
    keywords: ['leave scheduling', 'leave dates', 'employer leave schedule', 'leave timing',
      'when to take leave', 'leave approval', 'leave plan', 'leave calendar'],
    content: `Qatar Labor Law Article 116 – Annual Leave Scheduling:
• Employer has the right to schedule annual leave dates based on operational needs.
• Employer must inform employees of planned leave dates at least 1 month in advance.
• Employee may request specific leave dates — employer must reasonably consider these.
• Employer MAY split annual leave into two parts (max) if operational necessity demands.
• Leave cannot be carried forward indefinitely; unused leave should be settled.`,
  },

  {
    topic: 'Article 82 – Sick Leave',
    keywords: ['sick leave', 'medical leave', 'sick', 'illness', 'hospital',
      'sick pay', 'medical certificate', 'sickness'],
    content: `Qatar Labor Law Article 82 – Sick Leave (per year, after probation):
• Tier 1: First 2 weeks (14 days) → 100% full pay.
• Tier 2: Next 4 weeks (28 days) → 50% half pay.
• Tier 3: Next 6 weeks (42 days) → Unpaid.
• Total: Up to 84 days per year.
• Medical certificate required for all sick leave claims.`,
  },

  {
    topic: 'Ministerial Decision No. 17/2021 – Summer Midday Outdoor Work Ban',
    keywords: ['summer ban', 'midday ban', 'heat ban', 'outdoor work', 'sun ban',
      'summer restriction', 'hot weather', 'outdoor ban', 'june', 'july', 'august',
      'september', 'midday restriction'],
    content: `Ministerial Decision No. 17/2021 – Summer Midday Ban:
• BANNED PERIOD: June 1 – September 15 annually.
• BANNED HOURS: 10:00 AM to 3:30 PM daily.
• APPLIES TO: All outdoor work (construction, delivery, maintenance, etc.).
• PENALTY: Fines + site closure for violating employers.
• EXCEPTIONS: Emergency works with prior ADLSA approval only.
• OBLIGATIONS: Shaded rest areas, cool water, adequate breaks must be provided.`,
  },

  {
    topic: 'Article 73 – Ramadan Working Hours',
    keywords: ['ramadan', 'ramzan', 'fasting', 'ramadan hours', 'ramadan schedule',
      'reduced hours', 'ramadan shift', 'holy month'],
    content: `Qatar Labor Law – Ramadan Working Hours:
• Muslim employees: 6 hours/day max, 36 hours/week during Ramadan.
• Non-Muslim employees: Standard 8 hours/day (unless employer grants reduction).
• OT during Ramadan: Exceptional cases only; same rates apply.
• Iftar break: Common practice (30 min); not legally mandated.`,
  },

  {
    topic: 'Article 78 – Public Holidays',
    keywords: ['public holiday', 'national holiday', 'official holiday', 'holiday pay',
      'eid holiday', 'national day', 'public holiday pay', 'holiday'],
    content: `Qatar Labor Law Article 78 – Public Holidays:
OFFICIAL HOLIDAYS: New Year (Jan 1), National Sports Day (Feb), Eid Al Fitr (3 days),
Eid Al Adha (3 days), Al Hijra New Year, Prophet's Birthday, Qatar National Day (Dec 18).
PAY RULES:
• Working on holiday: Alternative day off + 1.50× basic hourly rate.
• Not required to work: Normal daily wage paid.`,
  },

  {
    topic: 'Article 40 – Probation Period',
    keywords: ['probation', 'probation period', 'trial period', 'probationary',
      'new employee', 'probation end', 'confirmation'],
    content: `Qatar Labor Law Article 40 – Probation:
• Maximum: 6 months from date of joining.
• Termination during probation: 1 week notice by either party.
• Probation served only ONCE per employee per employer.
• Annual leave and EOSB do NOT accrue during probation.`,
  },

  {
    topic: 'Article 49 – Notice Period for Termination',
    keywords: ['notice period', 'notice', 'resignation notice', 'termination notice',
      'notice pay', 'notice in lieu', 'termination', 'notice days'],
    content: `Qatar Labor Law Article 49 – Notice Period:
• < 2 years service: Minimum 1 month notice.
• ≥ 2 years service: Minimum 2 months notice.
NOTICE PAY IN LIEU:
• Formula: (Basic Salary ÷ 30) × Notice Days`,
  },

  {
    topic: 'Article 45 – Transfer of Employment / Job Mobility',
    keywords: ['transfer', 'job change', 'noc', 'no objection', 'mobility', 'job mobility',
      'change employer', 'kafala reform', 'employer transfer', 'work permit transfer',
      'new employer', 'move job'],
    content: `Qatar Labor Law Article 45 & Job Mobility Reform (2020):
• After completing 1 year of service, an employee may change jobs WITHOUT employer NOC (No Objection Certificate).
• Employee must serve the contractual notice period or pay notice-in-lieu.
• Employer CANNOT prevent job change by withholding NOC after 1 year.
• Passport retention to prevent job change: STRICTLY ILLEGAL.
• Exception: During first year of service, employer NOC or mutual agreement is required.
• New visa/QID will be processed by new employer.`,
  },

  {
    topic: 'Article 61 – Summary Dismissal (Without Notice/EOSB)',
    keywords: ['dismissal', 'termination cause', 'fired', 'summary dismissal',
      'misconduct', 'gross misconduct', 'immediate termination', 'article 61'],
    content: `Qatar Labor Law Article 61 – Grounds for Summary Dismissal:
Employer may terminate WITHOUT notice or gratuity if employee:
1. Submits forged documents / false identity.
2. Causes serious financial loss through negligence.
3. Is absent 7+ consecutive days or 15+ non-consecutive days per year without justification.
4. Is intoxicated/under drugs during work hours.
5. Assaults employer, manager, or colleagues.
6. Reveals confidential business information.
7. Convicted of a crime of honor or integrity.`,
  },

  {
    topic: 'Wage Protection System (WPS) – Timely Salary Payment',
    keywords: ['wps', 'wage protection', 'salary payment', 'late salary', 'salary delay',
      'timely payment', 'payroll compliance', 'adlsa', 'wage'],
    content: `Qatar Wage Protection System (WPS):
• Salaries must be paid by the 7th of the following month via approved WPS banks.
• Delay > 7 days: Complaint may be filed with ADLSA.
• Delay > 30 days: Fines, license suspension, recruitment ban for employer.`,
  },

  {
    topic: 'Article 96 – Maternity Leave',
    keywords: ['maternity', 'maternity leave', 'pregnancy', 'delivery', 'childbirth',
      'prenatal', 'postnatal', 'mother leave'],
    content: `Qatar Labor Law Article 96 – Maternity Leave:
• Entitlement: 50 days paid leave (prenatal + postnatal combined).
• Pay: Full basic salary + allowances.
• Breastfeeding: 1 hour daily (paid) for up to 12 months post-birth.
• Dismissal protection: Cannot terminate pregnant employee or within 1 year of childbirth.`,
  },

  {
    topic: 'Hajj Leave – Once-Per-Service Religious Leave',
    keywords: ['hajj', 'hajj leave', 'pilgrimage', 'mecca', 'umrah', 'religious leave',
      'hajj days', 'pilgrimage leave', 'hajj entitlement'],
    content: `Qatar HR Practice – Hajj Leave:
• Entitlement: 5 working days of paid Hajj leave (once in a lifetime per employer).
• Applies to Muslim employees only.
• Must be taken during the official Hajj season.
• Employee must provide proof of Hajj booking/registration.
• Cannot be combined with annual leave (treated as a separate entitlement).
• If employee has already performed Hajj leave with a previous employer, it is not repeated.`,
  },

  {
    topic: 'Paternity & Family Leave – Internal HR Policy',
    keywords: ['paternity', 'paternity leave', 'father leave', 'family leave', 'newborn leave',
      'baby leave', 'child birth leave', 'husband leave'],
    content: `Qatar HR Practice – Paternity / Family Leave:
• Qatar Labor Law has NO statutory paternity leave entitlement.
• Company HR Policy (common practice in Qatar): 3 days paid paternity leave upon birth of child.
• This is an internal company policy and is granted at employer discretion.
• Confirm the exact number of days with your HR Manager, as it may vary by company.
• Note: Not legally mandated — falls under Article 4 (employer may grant more, not less than policy).`,
  },

  {
    topic: 'QID, Work Permit & Visa Rules',
    keywords: ['qid', 'qatar id', 'residence permit', 'work permit', 'visa', 'sponsor',
      'kafala', 'iqama', 'residence card', 'visa expiry', 'id expiry'],
    content: `Qatar QID & Work Permit:
• Every foreign employee must hold a valid Qatar Residence Permit (QID).
• Employer responsible for visa and QID renewal fees.
• Mobility Permit (2020 reform): After 1+ year service, employee may change jobs without employer NOC.
• Passport retention by employer: STRICTLY ILLEGAL (criminal offense).`,
  },

  {
    topic: 'Leave Without Pay (LWP)',
    keywords: ['leave without pay', 'lwp', 'lwop', 'unpaid leave', 'no pay leave',
      'salary deduction leave', 'absent'],
    content: `Qatar HR Practice – Leave Without Pay (LWP):
• Granted at employer's discretion (no statutory entitlement).
• Deduction: Daily Rate × LWP Days. Daily Rate = Basic Salary ÷ 30.
• LWP does NOT break continuity of service for gratuity calculation.
• 7+ consecutive unauthorized absences may justify dismissal under Article 61.`,
  },

  {
    topic: 'Article 67 – Permissible Wage Deductions',
    keywords: ['deduction', 'salary deduction', 'wage deduction', 'loan deduction',
      'advance deduction', 'penalty deduction'],
    content: `Qatar Labor Law Article 67 – Permissible Deductions:
• Loan/advance repayment: Max 10% of monthly wage per installment.
• Absence/LWP deductions (proportionate).
• Fine for damage caused by employee negligence (limited).
• TOTAL deductions must NOT exceed 50% of monthly wage.`,
  },

  {
    topic: 'Total Monthly Compensation Calculation',
    keywords: ['total salary', 'gross salary', 'net salary', 'total compensation',
      'ctc', 'salary breakdown', 'monthly pay', 'package'],
    content: `Qatar HRMS – Salary Structure:
GROSS = Basic + Housing Allowance + Transport Allowance + Other Allowances.
NET = Gross – Deductions (loans, LWP, penalties).
KEY LEGAL CALCULATIONS (all use BASIC SALARY):
• EOSB/Gratuity: (Basic ÷ 30) × 21 × Years
• OT Hourly Rate: Basic ÷ 30 ÷ 8
• Notice Pay: (Basic ÷ 30) × Notice Days
• Sick (half pay): Basic ÷ 2 (during Tier 2 sick leave)
• Leave Encashment: (Basic ÷ 30) × Leave Days`,
  },

  {
    topic: 'Article 109 – Work Injury & Compensation',
    keywords: ['injury', 'accident', 'work injury', 'occupational disease',
      'workers compensation', 'workplace accident'],
    content: `Qatar Labor Law Article 109 – Work Injury:
• Employer pays full medical treatment costs.
• Full pay during temporary disability (up to 6 months).
• Permanent disability: Lump sum = Disability% × 3 years wages.
• Death: Family receives compensation = 3 × last monthly wage.
• Employer must report injuries to ADLSA within 48 hours.`,
  },

  {
    topic: 'Article 118 – Labor Dispute Resolution',
    keywords: ['dispute', 'complaint', 'labor court', 'adlsa', 'ministry of labor',
      'grievance', 'labor dispute', 'worker complaint'],
    content: `Qatar – Dispute Resolution Process:
STEP 1: File complaint with ADLSA → Mediation within 30 days.
STEP 2: If mediation fails → Referred to Labor Court (3–6 months).
• Emergency orders available for unpaid wages.
• Workers earning < QAR 4,000/month qualify for free legal aid.
• IMPORTANT: All claims must be filed within 1 year of the alleged violation.`,
  },

];

// =============================================================================
// RAG Search Function — relevance-scored keyword matching
// Returns structured RAGResult for reliable empty-state detection by the AI
// =============================================================================
export function searchQatarLaborLawAndPolicy(topicQuery: string): string {
  if (!topicQuery || topicQuery.trim().length === 0) {
    const result: RAGResult = {
      found: false,
      topic: topicQuery || '',
      articles: [],
      suggestion: 'Please provide a topic to search in the Qatar Labor Law knowledge base.',
    };
    return JSON.stringify(result);
  }

  const query = topicQuery.toLowerCase().trim();
  const queryWords = query.split(/\s+/);

  const scored = QatarLaborLawKnowledge.map(law => {
    let score = 0;

    if (law.topic.toLowerCase().includes(query)) score += 10;

    for (const kw of law.keywords) {
      if (query.includes(kw)) score += 5;
      if (kw.includes(query)) score += 3;
    }

    for (const word of queryWords) {
      if (word.length < 3) continue;
      for (const kw of law.keywords) {
        if (kw.includes(word)) score += 2;
        if (word.includes(kw)) score += 1;
      }
      if (law.topic.toLowerCase().includes(word)) score += 3;
      if (law.content.toLowerCase().includes(word)) score += 1;
    }

    return { law, score };
  });

  const matched = scored
    .filter(s => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(s => s.law);

  if (matched.length === 0) {
    const result: RAGResult = {
      found: false,
      topic: topicQuery,
      articles: [],
      suggestion:
        `No matching article found for: "${topicQuery}". ` +
        `Try topics like: Gratuity/EOSB, Overtime, Annual Leave, Sick Leave, ` +
        `Working Hours, Ramadan, Summer Ban, Probation, Notice Period, WPS, ` +
        `Maternity Leave, Hajj Leave, Paternity Leave, Passport Rules, Job Mobility, Disputes.`,
    };
    return JSON.stringify(result);
  }

  const result: RAGResult = {
    found: true,
    topic: topicQuery,
    articles: matched,
  };
  return JSON.stringify(result);
}
