import { useLocalSearchParams } from 'expo-router';
import { ReactNode, useState } from 'react';
import { View } from 'react-native';
import { post } from '../../lib/api';
import { useDays, useMe, useSend } from '../../lib/data';
import { useUi } from '../../lib/prefs';
import { clock, daysBetween, hours, today } from '../../lib/time';
import { LEAVE, LETTER, money, number } from '../../lib/words';
import { Big, Btn, Card, Empty, errorText, Facts, Field, goBack, Notice, Pick, Screen, Square, Txt } from '../../ui/kit';
import { PhotoField } from '../../ui/photo';
import { DateField, TimeField } from '../../ui/pickers';

const PAGES: Record<string, [string, () => ReactNode]> = {
  leave: ['Ask for leave', () => <Leave />], overtime: ['Ask for overtime', () => <Overtime />], expense: ['Claim an expense', () => <Expense />],
  loan: ['Loan or advance', () => <Loan />], letter: ['Ask for a letter', () => <Letter />], timefix: ['Fix my time', () => <TimeFix />]
};

export default function Ask() {
  const { kind } = useLocalSearchParams<{ kind: string }>();
  const page = PAGES[kind];
  return page ? page[1]() : <Screen title=" " back><Empty icon="alert" title="Not found" /></Screen>;
}

/** The form around every request: title, errors, the send button, and the "sent" page. `check` gives the first thing to correct. */
function Form({ kind, data, check, button = 'Send to HR', children }: { kind: string; data: () => object; check: () => string | false; button?: string; children: ReactNode }) {
  const { c, t } = useUi();
  const [wrong, setWrong] = useState('');
  const send = useSend(() => post(`/app/requests/${kind}`, data()));
  const title = t(PAGES[kind][0]);
  if (send.isSuccess) {
    return (
      <Screen title={title} back foot={<Btn onPress={goBack}>{t('Done')}</Btn>}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, paddingBottom: 40 }}>
          <Square icon="check" size={104} bg={c.soft} fg={c.onSoft} />
          <Txt heading size={26} weight={600} center>{t('Sent to HR')}</Txt>
          <Txt size={16} mut center>{t('HR sees it now. You get news here when it is answered.')}</Txt>
        </View>
      </Screen>
    );
  }
  const press = () => {
    const problem = check() || '';
    setWrong(problem);
    if (!problem) send.mutate(undefined);
  };
  const problem = wrong || (send.error && errorText(send.error));
  return (
    <Screen title={title} back gap={20} foot={<>{problem ? <Notice tone="bad">{t(problem)}</Notice> : null}<Btn onPress={press} busy={send.isPending}>{t(button)}</Btn></>}>
      {children}
    </Screen>
  );
}
const Two = ({ children }: { children: ReactNode[] }) => <View style={{ flexDirection: 'row', gap: 12 }}>{children.map((child, i) => <View key={i} style={{ flex: 1, minWidth: 0 }}>{child}</View>)}</View>;
/** Reads "1,250.50" and Arabic digits too. NaN when it is not a number. */
const toNumber = (text: string) => {
  const plain = text.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[,\s]/g, '');
  return /^\d+(\.\d{1,2})?$/.test(plain) ? Number(plain) : NaN;
};
const useOptions = () => {
  const { t } = useUi();
  return (list: Record<string, string>) => Object.entries(list).map(([value, label]) => ({ value, label: t(label) }));
};

function Leave() {
  const { t } = useUi();
  const options = useOptions();
  const left = useMe().data?.leave.left;
  const [type, setType] = useState('ANNUAL');
  const [from, setFrom] = useState(today());
  const [to, setTo] = useState(today());
  const [reason, setReason] = useState('');
  const [file, setFile] = useState('');
  const { ABSENCE: _, ...types } = LEAVE;
  const days = daysBetween(from, to) + 1;
  return (
    <Form
      kind="leave" button="Send request" data={() => ({ type, from, to, reason: reason.trim() || undefined, file: file || undefined })}
      check={() => !from || !to ? 'Choose a day' : days < 1 && 'The last day is before the first day'}
    >
      <Pick label={t('Type')} options={options(types)} value={type} onChange={setType} />
      <Two>
        <DateField label={t('First day')} value={from} onChange={(d) => { setFrom(d); if (d > to) setTo(d); }} />
        <DateField label={t('Last day')} value={to} onChange={setTo} min={from} />
      </Two>
      {days > 0 && (
        <Card style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Big size={30}>{t(days === 1 ? '{n} day' : '{n} days', { n: days })}</Big>
          {type === 'ANNUAL' && left !== undefined && (
            <View style={{ alignItems: 'flex-end' }}><Txt mut>{t('{n} days now', { n: number(left) })}</Txt><Txt weight={600}>{t('{n} days after', { n: number(left - days) })}</Txt></View>
          )}
        </Card>
      )}
      {type === 'ANNUAL' && left !== undefined && days > left && <Notice tone="wait">{t('This is more than the days you have left. HR may not approve it.')}</Notice>}
      <Field label={t('Reason, if you want')} value={reason} onChangeText={setReason} maxLength={500} />
      <PhotoField label={t('Add a paper or photo')} value={file} onChange={setFile} />
    </Form>
  );
}

function Overtime() {
  const { t } = useUi();
  const start = useLocalSearchParams<{ date?: string }>().date || today();
  const [date, setDate] = useState(start);
  const [typed, setTyped] = useState<{ h: string; m: string } | null>(null);
  const [reason, setReason] = useState('');
  const day = useDays(date, date, Boolean(date)).data?.[0];
  // The extra time of the chosen day is filled in until the person writes their own.
  const { h, m } = typed || { h: String(Math.floor((day?.extra || 0) / 60)), m: String((day?.extra || 0) % 60) };
  const minutes = (Number(h) || 0) * 60 + (Number(m) || 0);
  const digits = (v: string) => v.replace(/\D/g, '').slice(0, 2);
  return (
    <Form
      kind="overtime" data={() => ({ date, minutes, reason: reason.trim() })}
      check={() => !date ? 'Choose a day' : minutes < 1 ? 'Write how long' : minutes > 720 ? 'At most 12 hours a day' : !reason.trim() && 'Write what you did'}
    >
      <DateField label={t('Day')} value={date} onChange={(d) => { setDate(d); setTyped(null); }} max={today()} />
      {day && <Facts rows={[[t('You worked'), hours(day.worked)], [t('Normal hours'), hours(day.worked - day.extra)], [t('Extra'), hours(day.extra)]]} />}
      <Two>
        <Field label={t('Hours')} value={h} onChangeText={(v) => setTyped({ h: digits(v), m })} keyboardType="number-pad" />
        <Field label={t('Minutes')} value={m} onChangeText={(v) => setTyped({ h, m: digits(v) })} keyboardType="number-pad" />
      </Two>
      <Field label={t('What did you do?')} value={reason} onChangeText={setReason} maxLength={300} multiline />
    </Form>
  );
}

const EXPENSES = { 'Travel & Accommodation': 'Travel', Transportation: 'Transport', 'Office Supplies': 'Office things', 'Client Entertainment': 'Client meeting', Other: 'Other' };
function Expense() {
  const { t } = useUi();
  const options = useOptions();
  const [category, setCategory] = useState('Transportation');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(today());
  const [description, setDescription] = useState('');
  const [file, setFile] = useState('');
  return (
    <Form
      kind="expense" data={() => ({ category, amount: toNumber(amount), date, description: description.trim(), file: file || undefined })}
      check={() => !(toNumber(amount) > 0) ? 'Write the amount' : !date ? 'Choose a day' : !description.trim() && 'Write what it was'}
    >
      <Pick label={t('For')} options={options(EXPENSES)} value={category} onChange={setCategory} />
      <Field label={t('Amount, QAR')} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
      <DateField label={t('Day')} value={date} onChange={setDate} max={today()} />
      <Field label={t('What was it?')} value={description} onChangeText={setDescription} maxLength={500} />
      <PhotoField label={t('Take a photo of the receipt')} value={file} onChange={setFile} />
    </Form>
  );
}

const LOANS = { 'Salary Advance': 'Salary advance', 'Personal Loan': 'Personal loan', 'Emergency Loan': 'Emergency loan' };
function Loan() {
  const { t } = useUi();
  const options = useOptions();
  const [type, setType] = useState('Salary Advance');
  const [amount, setAmount] = useState('');
  const [months, setMonths] = useState(3);
  const [reason, setReason] = useState('');
  const value = toNumber(amount);
  return (
    <Form
      kind="loan" data={() => ({ type, amount: value, months, reason: reason.trim() })}
      check={() => !(value > 0) ? 'Write the amount' : !reason.trim() && 'Write the reason'}
    >
      <Pick label={t('Type')} options={options(LOANS)} value={type} onChange={setType} />
      <Field label={t('Amount, QAR')} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
      <Pick label={t('Pay back over')} options={[1, 3, 6, 12, 24].map((n) => ({ value: n, label: t(n === 1 ? '{n} month' : '{n} months', { n }) }))} value={months} onChange={setMonths} />
      {value > 0 && <Card gap={6}><Txt mut>{t('Taken from your pay each month')}</Txt><Big size={30}>{`${money(value / months)} QAR`}</Big></Card>}
      <Field label={t('Reason')} value={reason} onChangeText={setReason} maxLength={500} multiline />
    </Form>
  );
}

function Letter() {
  const { t } = useUi();
  const options = useOptions();
  const [type, setType] = useState('SALARY_CERTIFICATE');
  const [addressee, setAddressee] = useState('');
  const [language, setLanguage] = useState('EN');
  const [note, setNote] = useState('');
  return (
    <Form kind="letter" data={() => ({ type, addressee: addressee.trim(), language, note: note.trim() || undefined })} check={() => !addressee.trim() && 'Write who it is for'}>
      <Pick label={t('Which letter?')} options={options(LETTER)} value={type} onChange={setType} />
      <Field label={t('Who is it for?')} value={addressee} onChangeText={setAddressee} maxLength={200} placeholder={t('For example, the name of the bank')} />
      <Pick label={t('Language')} options={options({ EN: 'English', AR: 'Arabic', BILINGUAL: 'Both' })} value={language} onChange={setLanguage} />
      <Field label={t('Tell HR more, if you want')} value={note} onChangeText={setNote} maxLength={300} />
      <Txt mut>{t('HR checks it. You get news when it is ready in Papers.')}</Txt>
    </Form>
  );
}

const WRONG = ['I forgot to scan', 'No internet', 'Phone problem', 'Wrong time'];
function TimeFix() {
  const { t } = useUi();
  const start = useLocalSearchParams<{ date?: string }>().date || today();
  const [date, setDate] = useState(start);
  const [reason, setReason] = useState(WRONG[0]);
  const [typed, setTyped] = useState<{ in?: string; out?: string }>({});
  const [note, setNote] = useState('');
  const day = useDays(date, date, Boolean(date)).data?.[0];
  // Starts from what is saved for the day, or from the planned shift.
  const past = date < today();
  const inAt = typed.in ?? (day?.in ? clock(day.in) : day?.shift?.start || '');
  const outAt = typed.out ?? (day?.out ? clock(day.out) : past ? day?.shift?.splitEnd || day?.shift?.end || '' : '');
  return (
    <Form
      kind="timefix" data={() => ({ date, in: inAt, out: outAt || undefined, reason, note: note.trim() || undefined })}
      check={() => !date ? 'Choose a day' : !inAt ? 'Write when you came in' : past && !outAt && 'Write when you went out'}
    >
      <DateField label={t('Day')} value={date} onChange={(d) => { setDate(d); setTyped({}); }} max={today()} />
      <Pick label={t('What is wrong?')} options={WRONG.map((w) => ({ value: w, label: t(w) }))} value={reason} onChange={setReason} />
      <Two>
        <TimeField label={t('Came in')} value={inAt} onChange={(v) => setTyped({ ...typed, in: v })} />
        <TimeField label={t('Went out')} value={outAt} onChange={(v) => setTyped({ ...typed, out: v })} />
      </Two>
      {day && <Txt size={14} mut>{day.in ? t('Saved now: {a} to {b}', { a: clock(day.in), b: day.out ? clock(day.out) : t('no time out') }) : t('Nothing is saved for this day now.')}</Txt>}
      <Field label={t('Tell HR more')} value={note} onChangeText={setNote} maxLength={300} multiline />
      <Txt mut>{t('HR checks before your time changes.')}</Txt>
    </Form>
  );
}
