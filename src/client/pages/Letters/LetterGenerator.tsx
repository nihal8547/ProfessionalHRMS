import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Printer, Smartphone } from 'lucide-react';
import { format } from 'date-fns';
import api from '@/lib/api';
import { toast } from '@/hooks/useToast';
import { useAuth } from '@/context/AuthContext';
import { Button, Choices, EmptyState, Field, Note, PageHeader, Panel, inputClass } from '@/components/ui';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { PaperFoot, PaperHead, SignatureLine } from '@/components/PaperHead';

type LetterType = 'SALARY_CERTIFICATE' | 'NOC_DRIVING' | 'NOC_VISA' | 'EXPERIENCE_CERT';
type Language = 'EN' | 'AR' | 'BILINGUAL';

const schema = z.object({
  employeeId: z.string().min(1, "Employee is required"),
});

type LetterFormValues = z.infer<typeof schema>;

interface LetterRequest {
  id: string;
  employeeId: string;
  letterType: LetterType;
  language: Language;
  addressee: string;
  note?: string | null;
  employee: { firstName: string; lastName: string };
}

const LETTERS: { value: LetterType; label: string; detail: string }[] = [
  { value: 'SALARY_CERTIFICATE', label: 'Salary certificate', detail: 'For banks' },
  { value: 'NOC_DRIVING', label: 'NOC for driving licence', detail: 'For the traffic department' },
  { value: 'NOC_VISA', label: 'NOC for a visa', detail: 'Tourist or business' },
  { value: 'EXPERIENCE_CERT', label: 'Experience certificate', detail: 'For past and current staff' },
];

export default function LetterGenerator() {
  const { control, watch, setValue, formState: { errors } } = useForm<LetterFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { employeeId: '' }
  });

  const { user } = useAuth();
  const isPlainStaff = user?.role?.trim().toLowerCase() === 'employee';
  const selectedEmployeeId = watch('employeeId');
  const [letterType, setLetterType] = useState<LetterType>('SALARY_CERTIFICATE');
  const [language, setLanguage] = useState<Language>('BILINGUAL');
  const [addressee, setAddressee] = useState('To Whom It May Concern');
  const [includeSalary, setIncludeSalary] = useState(true);

  const { data: employees = [], isLoading: isLoadingEmployees } = useQuery({
    queryKey: ['employees', 'active'],
    queryFn: async () => {
      const res = await api.get('/employees?limit=1000');
      return res.data.data;
    }
  });

  // Letters that staff asked for in the mobile app
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const requestId = params.get('request');
  const { data: requests = [] } = useQuery<LetterRequest[]>({
    queryKey: ['letters', 'requests'],
    queryFn: async () => (await api.get('/letters/requests')).data.data,
    enabled: !isPlainStaff
  });
  const request = requests.find((r) => r.id === requestId);
  useEffect(() => {
    if (!request) return;
    setValue('employeeId', request.employeeId);
    setLetterType(request.letterType);
    setLanguage(request.language);
    setAddressee(request.addressee);
    setIncludeSalary(request.letterType === 'SALARY_CERTIFICATE');
  }, [request?.id]);

  const send = useMutation({
    mutationFn: async () => {
      const amount = (value: unknown) => Number(value || 0);
      const rows = [
        { en: 'Basic salary', ar: 'الراتب الأساسي', amount: amount(employee.basicSalary) },
        { en: 'Housing allowance', ar: 'بدل السكن', amount: amount(employee.housingAllowance) },
        { en: 'Transport allowance', ar: 'بدل المواصلات', amount: amount(employee.transportAllowance) },
        { en: 'Other allowances', ar: 'بدلات أخرى', amount: amount(employee.otherAllowances) }
      ].filter((row) => row.amount > 0);
      const total = rows.reduce((sum, row) => sum + row.amount, 0);
      await api.post('/letters/issue', {
        employeeId: employee.id,
        letterType,
        requestId: request?.employeeId === employee.id ? request?.id : null,
        content: {
          reference, date: currentDate, language, title, body,
          addressee: { en: addressee, ar: arAddressee },
          salary: includeSalary ? [...rows, { en: 'Total', ar: 'إجمالي الراتب', amount: total }] : null
        }
      });
    },
    onSuccess: () => {
      toast({ title: 'Sent to the app', description: `${employee.firstName} can open it in Papers.`, type: 'success' });
      queryClient.invalidateQueries({ queryKey: ['letters'] });
      queryClient.invalidateQueries({ queryKey: ['pending-approvals'] });
      queryClient.invalidateQueries({ queryKey: ['pending-approvals-count'] });
      setParams({});
    },
    onError: (error: any) => toast({ title: 'Not sent', description: error.response?.data?.message || 'Please try again.', type: 'error' })
  });

  const { data: settings } = useQuery({
    queryKey: ['companySettings'],
    queryFn: async () => {
      try {
        const res = await api.get('/company/settings');
        return res.data.data;
      } catch {
        return null;
      }
    }
  });

  const employee = employees?.find((e: any) => e.id === selectedEmployeeId);

  // Kept for as long as the page is open, so the number does not change while typing.
  const [reference] = useState(() => `HR/${new Date().getFullYear()}/${Math.floor(Math.random() * 1000).toString().padStart(4, '0')}`);
  const currentDate = format(new Date(), 'dd MMMM yyyy');

  const getLetterTitle = () => {
    switch (letterType) {
      case 'SALARY_CERTIFICATE': return { en: 'Salary certificate', ar: 'شهادة راتب' };
      case 'NOC_DRIVING': return { en: 'No objection certificate', ar: 'شهادة عدم ممانعة' };
      case 'NOC_VISA': return { en: 'No objection certificate', ar: 'شهادة عدم ممانعة' };
      case 'EXPERIENCE_CERT': return { en: 'Experience certificate', ar: 'شهادة خبرة' };
    }
  };

  const getAddresseeTranslation = () => {
    if (addressee.toLowerCase().includes('to whom it may concern')) {
      return 'إلى من يهمه الأمر،،،';
    }
    if (addressee.toLowerCase().includes('traffic')) {
      return 'السادة / الإدارة العامة للمرور المحترمين،،،';
    }
    return addressee;
  };

  const getLetterBody = () => {
    if (!employee) return { en: '', ar: '' };
    
    const enStart = `This is to certify that Mr./Ms. **${employee.firstName} ${employee.lastName}**, holding Qatar ID No. **${employee.qidNumber}** and Nationality **${employee.nationality}**, is an employee of our company working in the capacity of **${employee.designation}** since **${format(new Date(employee.joinDate), 'dd MMM yyyy')}**.`;
    const arStart = `تشهد الشركة بأن السيد/ة **${employee.firstName} ${employee.lastName}**، يحمل بطاقة شخصية قطرية رقم **${employee.qidNumber}** وجنسية **${employee.nationality}**، يعمل لدينا بمهنة **${employee.designation}** وذلك منذ تاريخ **${format(new Date(employee.joinDate), 'dd MMM yyyy')}**.`;

    switch (letterType) {
      case 'SALARY_CERTIFICATE':
        return {
          en: `${enStart}\n\nThis certificate is issued upon the employee's request for the purpose of submitting it to **${addressee}** without any liability on the part of the company.`,
          ar: `${arStart}\n\nوقد أعطيت له هذه الشهادة بناءً على طلبه لتقديمها إلى **${getAddresseeTranslation()}** دون أدنى مسؤولية على الشركة.`
        };
      case 'NOC_DRIVING':
        return {
          en: `${enStart}\n\nWe have no objection to the aforementioned employee obtaining a Qatari Driving License.`,
          ar: `${arStart}\n\nوليس لدينا مانع من حصول الموظف المذكور على رخصة قيادة قطرية.`
        };
      case 'NOC_VISA':
        return {
          en: `${enStart}\n\nWe have no objection to the aforementioned employee traveling and obtaining the necessary entry visas. He/She will resume duty immediately upon returning from leave.`,
          ar: `${arStart}\n\nوليس لدينا مانع من سفر الموظف المذكور وحصوله على تأشيرات الدخول اللازمة، وسيباشر عمله فور عودته من الإجازة.`
        };
      case 'EXPERIENCE_CERT':
        return {
          en: `${enStart}\n\nDuring his/her tenure, we found him/her to be hardworking, dedicated, and highly professional. We wish him/her success in future endeavors.`,
          ar: `${arStart}\n\nوخلال فترة عمله/ا معنا، وجدناه/ا مجتهد/ة ومخلص/ة في عمله/ا. ونتمنى له/ا التوفيق في مسيرته/ا المهنية المستقبلية.`
        };
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const body = getLetterBody();
  const title = getLetterTitle();
  const arAddressee = getAddresseeTranslation();

  return (
    <div className="space-y-6 print:m-0 print:p-0">
      <div className="print:hidden">
        <PageHeader title="Write a letter" description="Pick a letter and a person. The page on the right is ready to print." />
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[360px_minmax(0,1fr)] print:m-0 print:block print:p-0">
        <Panel className="print:hidden">
          <div className="space-y-5">
            {requests.length > 0 && (
              <div>
                <p className="mb-2 text-sm font-medium">Asked for in the app</p>
                <div className="space-y-2">
                  {requests.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      aria-pressed={r.id === requestId}
                      onClick={() => setParams({ request: r.id })}
                      className={`w-full rounded-xl border px-4 py-3 text-left text-sm ${r.id === requestId ? 'border-primary bg-soft text-soft-foreground ring-1 ring-primary' : 'border-border hover:bg-muted'}`}
                    >
                      <span className="block font-medium">{r.employee.firstName} {r.employee.lastName}</span>
                      <span className="block text-xs opacity-80">{LETTERS.find((l) => l.value === r.letterType)?.label}, for {r.addressee}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {request?.note && <Note>{request.note}</Note>}
            <fieldset>
              <legend className="mb-2 text-sm font-medium">Which letter?</legend>
              <div className="space-y-2.5">
                {LETTERS.map((l) => (
                  <button
                    key={l.value}
                    type="button"
                    aria-pressed={letterType === l.value}
                    onClick={() => setLetterType(l.value)}
                    className={`w-full rounded-xl border px-4 py-3 text-left text-sm ${letterType === l.value ? 'border-primary bg-soft text-soft-foreground ring-1 ring-primary' : 'border-border hover:bg-muted'}`}
                  >
                    <span className="block font-medium">{l.label}</span>
                    <span className="block text-xs opacity-80">{l.detail}</span>
                  </button>
                ))}
              </div>
            </fieldset>
            <Field label="Who is it for?" error={errors.employeeId?.message}>
              <SearchableSelect
                name="employeeId"
                control={control}
                options={employees.map((emp: any) => ({ value: emp.id, label: `${emp.firstName} ${emp.lastName}, ${emp.empCode}` }))}
                placeholder="Choose a person"
                isLoading={isLoadingEmployees}
              />
            </Field>
            <Field label="Addressed to"><input type="text" className={inputClass} value={addressee} onChange={(e) => setAddressee(e.target.value)} placeholder="Qatar National Bank" /></Field>
            <div>
              <p className="mb-1.5 text-sm font-medium">Language</p>
              <Choices label="Language" value={language} onChange={setLanguage} options={[{ value: 'BILINGUAL', label: 'Both' }, { value: 'EN', label: 'English' }, { value: 'AR', label: 'Arabic' }]} />
            </div>
            <label className="flex min-h-[2.75rem] cursor-pointer items-center gap-3 text-sm">
              <input type="checkbox" checked={includeSalary} onChange={(e) => setIncludeSalary(e.target.checked)} className="h-5 w-5 rounded border-input accent-primary" />
              Show the salary details
            </label>
            <Button className="w-full" onClick={handlePrint} disabled={!employee}><Printer className="mr-2 h-4 w-4" />Print or save PDF</Button>
            {!isPlainStaff && (
              <Button className="w-full" variant="outline" onClick={() => send.mutate()} disabled={!employee} isLoading={send.isPending}><Smartphone className="mr-2 h-4 w-4" />Send to the staff app</Button>
            )}
          </div>
        </Panel>

        <div className="min-w-0 print:m-0 print:block print:w-full print:p-0">
          {employee ? (
            <div id="printable-letter" className="print-document-sheet mx-auto w-full max-w-[860px] bg-white p-6 text-[#12282B] sm:p-12 xl:min-h-[1000px] print:static print:m-0 print:min-h-0 print:w-full print:max-w-none print:p-0">
              <PaperHead company={{ ...user?.company, ...settings }} />

              {/* Meta data */}
              <div className="flex justify-between mb-8 text-sm">
                <div>{currentDate}</div>
                <div>Ref: {reference}</div>
              </div>

              {/* Addressee */}
              <div className="mb-8 text-sm flex justify-between">
                {(language === 'EN' || language === 'BILINGUAL') && (
                  <div>{addressee}</div>
                )}
                {(language === 'AR' || language === 'BILINGUAL') && (
                  <div dir="rtl" className="text-right">{arAddressee}</div>
                )}
              </div>

              {/* Title */}
              <div className="text-center mb-10">
                {(language === 'EN' || language === 'BILINGUAL') && (
                  <h3 className="mb-1 text-lg font-medium">{title.en}</h3>
                )}
                {(language === 'AR' || language === 'BILINGUAL') && (
                  <h3 className="text-xl font-medium" dir="rtl">{title.ar}</h3>
                )}
              </div>

              {/* Body Text */}
              <div className={`space-y-8 text-sm leading-relaxed ${language === 'BILINGUAL' ? 'grid gap-8 sm:grid-cols-2 sm:space-y-0 print:grid-cols-2 print:space-y-0' : ''}`}>
                {(language === 'EN' || language === 'BILINGUAL') && (
                  <div>
                    {body.en.split('\n\n').map((paragraph, idx) => (
                      <p key={idx} className="mb-4" dangerouslySetInnerHTML={{__html: paragraph.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')}}></p>
                    ))}
                  </div>
                )}
                
                {(language === 'AR' || language === 'BILINGUAL') && (
                  <div dir="rtl" className="text-right font-arabic">
                    {body.ar.split('\n\n').map((paragraph, idx) => (
                      <p key={idx} className="mb-4 text-base leading-loose" dangerouslySetInnerHTML={{__html: paragraph.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')}}></p>
                    ))}
                  </div>
                )}
              </div>

              {/* Salary Breakdown (Optional) */}
              {includeSalary && (
                <div className={`mt-10 ${language === 'BILINGUAL' ? 'grid gap-8 sm:grid-cols-2 print:grid-cols-2' : ''}`}>
                  {(language === 'EN' || language === 'BILINGUAL') && (
                    <div>
                      <h4 className="mb-3 text-sm font-medium">Salary Details:</h4>
                      <table className="w-full text-sm border-collapse">
                        <tbody>
                          <tr><td className="py-1">Basic Salary:</td><td className="font-medium text-right">QAR {Number(employee.basicSalary || 0).toLocaleString()}</td></tr>
                          <tr><td className="py-1">Housing Allowance:</td><td className="font-medium text-right">QAR {Number(employee.housingAllowance || 0).toLocaleString()}</td></tr>
                          <tr><td className="py-1">Transport Allowance:</td><td className="font-medium text-right">QAR {Number(employee.transportAllowance || 0).toLocaleString()}</td></tr>
                          <tr className="border-t border-gray-300 font-bold"><td className="py-1 pt-2">Total Gross Salary:</td><td className="text-right pt-2">QAR {(Number(employee.basicSalary || 0) + Number(employee.housingAllowance || 0) + Number(employee.transportAllowance || 0) + Number(employee.otherAllowance || 0)).toLocaleString()}</td></tr>
                        </tbody>
                      </table>
                    </div>
                  )}

                  {(language === 'AR' || language === 'BILINGUAL') && (
                    <div dir="rtl">
                      <h4 className="mb-3 text-sm font-medium font-arabic text-right">تفاصيل الراتب:</h4>
                      <table className="w-full text-sm border-collapse font-arabic">
                        <tbody>
                          <tr><td className="py-1 text-right">الراتب الأساسي:</td><td className="font-medium text-left" dir="ltr">QAR {Number(employee.basicSalary || 0).toLocaleString()}</td></tr>
                          <tr><td className="py-1 text-right">بدل السكن:</td><td className="font-medium text-left" dir="ltr">QAR {Number(employee.housingAllowance || 0).toLocaleString()}</td></tr>
                          <tr><td className="py-1 text-right">بدل المواصلات:</td><td className="font-medium text-left" dir="ltr">QAR {Number(employee.transportAllowance || 0).toLocaleString()}</td></tr>
                          <tr className="border-t border-gray-300 font-bold"><td className="py-1 pt-2 text-right">إجمالي الراتب:</td><td className="text-left pt-2" dir="ltr">QAR {(Number(employee.basicSalary || 0) + Number(employee.housingAllowance || 0) + Number(employee.transportAllowance || 0) + Number(employee.otherAllowance || 0)).toLocaleString()}</td></tr>
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              <PaperFoot company={settings}>
                <div className="mt-20 flex items-end justify-between gap-6">
                  <div className="w-44"><SignatureLine en="Human Resources" ar="إدارة الموارد البشرية" /></div>
                  <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full border border-dashed border-gray-400 text-center text-xs text-gray-500">Company<br />seal</div>
                  <div className="w-44"><SignatureLine en="General Manager" ar="المدير العام" /></div>
                </div>
              </PaperFoot>
            </div>
          ) : (
            <Panel className="print:hidden"><EmptyState title="The letter shows here">Choose who the letter is for.</EmptyState></Panel>
          )}
        </div>
      </div>
    </div>
  );
}
