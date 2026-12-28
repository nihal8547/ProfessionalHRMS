export type Shift = { name: string; start: string; end: string; splitStart: string | null; splitEnd: string | null; minutes: number };
export type Day = {
  date: string; in: string | null; out: string | null; inPlace: string | null; outPlace: string | null;
  worked: number; extra: number; open: boolean; forgot: boolean; late: boolean; holiday: boolean;
  leave: string | null; off: boolean; changedAt: string | null; shift: Shift | null;
};
export type Summary = {
  person: {
    id: string; firstName: string; lastName: string; empCode: string; designation: string; department: string; phone: string | null;
    qidNumber: string; nationality: string; joinDate: string; bankName: string | null; bankIban: string | null; photo: string | null; email: string;
  };
  company: { nameEn: string; nameAr: string | null; logoUrl: string | null };
  leave: { left: number; used: number; total: number };
  unread: number; canApprove: boolean; approvals: number;
  lastPayslip: { month: number; year: number } | null;
  nextPaper: { type: string; title: string | null; ends: string } | null;
  lastReview: { status: string; rating: number | null } | null;
};
export type Home = Summary & {
  today: string; now: string; qrOnly: boolean; days: Day[];
  status: { date: string; in: string; out: string | null; place: string | null; worked: number; extra: number; open: boolean; forgot: boolean } | null;
};
export type Kind = 'LEAVE' | 'LOAN' | 'EXPENSE' | 'OVERTIME' | 'LETTER' | 'TIMEFIX';
export type Request = {
  id: string; kind: Kind; state: string; sentAt: string; type?: string; days?: number; from?: string; to?: string; note?: string | null;
  file?: string | null; amount?: number; months?: number; monthly?: number; left?: number; minutes?: number; in?: string; out?: string | null; letterId?: string | null;
};
export type Payslip = {
  id: string; month: number; year: number; paid: boolean; net: number;
  plus: { label: string; amount: number }[]; minus: { label: string; amount: number }[];
};
export type LetterContent = {
  reference: string; date: string; language: 'EN' | 'AR' | 'BILINGUAL';
  addressee: Both; title: Both; body: Both; salary: (Both & { amount: number })[] | null;
};
type Both = { en: string; ar: string };
export type Papers = {
  documents: { id: string; type: string; title: string | null; ends: string; url: string | null }[];
  letters: { id: string; type: string; date: string; content: LetterContent | null; url: string | null }[];
};
export type Head = {
  nameEn: string; nameAr: string | null; crNumber: string | null; establishmentCard: string | null; logoUrl: string | null;
  documentHeader: string | null; documentFooter: string | null;
};
export type Question = { id: string; text: string; type: 'rating' | 'yes_no' | 'text' };
export type Review = {
  id: string; period: string; status: string; dueDate: string | null; canWrite: boolean; reviewer: string | null; questions: Question[];
  mine: Record<string, string> | null; manager: Record<string, string> | null; rating: number | null; comments: string | null;
};
export type News = { id: string; kind: 'SCHEDULE' | 'REQUEST' | 'PAYSLIP' | 'LETTER' | 'PAPER' | 'REVIEW'; title: string; body: string; refId: string | null; readAt: string | null; createdAt: string };
export type Approval = {
  id: string; type: Kind; details: string; amountOrDuration: string; date: string; raw: any;
  employee: { firstName: string; lastName: string; empCode: string; department: string; profileImageUrl: string | null };
};
