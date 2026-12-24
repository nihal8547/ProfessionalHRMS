import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FileText, Printer, Search, FileSignature, Globe, Landmark, Languages } from 'lucide-react';
import { format } from 'date-fns';
import api from '@/lib/api';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { useAuth } from '@/context/AuthContext';

type LetterType = 'SALARY_CERTIFICATE' | 'NOC_DRIVING' | 'NOC_VISA' | 'EXPERIENCE_CERT';
type Language = 'EN' | 'AR' | 'BILINGUAL';

const schema = z.object({
  employeeId: z.string().min(1, "Employee is required"),
});

type LetterFormValues = z.infer<typeof schema>;

export default function LetterGenerator() {
  const { control, watch, formState: { errors } } = useForm<LetterFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { employeeId: '' }
  });

  const { user } = useAuth();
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

  const currentDate = format(new Date(), 'dd MMMM yyyy');

  const getLetterTitle = () => {
    switch (letterType) {
      case 'SALARY_CERTIFICATE': return { en: 'SALARY CERTIFICATE', ar: 'شهادة راتب' };
      case 'NOC_DRIVING': return { en: 'NO OBJECTION CERTIFICATE', ar: 'شهادة عدم ممانعة' };
      case 'NOC_VISA': return { en: 'NO OBJECTION CERTIFICATE', ar: 'شهادة عدم ممانعة' };
      case 'EXPERIENCE_CERT': return { en: 'EXPERIENCE CERTIFICATE', ar: 'شهادة خبرة' };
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
      
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center">
            <FileSignature className="h-6 w-6 mr-2 text-primary" />
            Official Letter & NOC Generator
          </h1>
          <p className="text-sm text-muted-foreground">Generate compliant, bilingual official company letters and certificates.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 print:block print:m-0 print:p-0">
        
        <div className="xl:col-span-4 space-y-6 print:hidden">
          
          <div className="bg-card p-6 rounded-xl border border-border shadow-sm space-y-5">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Select Employee *</label>
              <SearchableSelect
                name="employeeId"
                control={control}
                options={employees.map((emp: any) => ({ 
                  value: emp.id, 
                  label: `${emp.firstName} ${emp.lastName} (${emp.empCode})` 
                }))}
                placeholder="Search employee..."
                isLoading={isLoadingEmployees}
              />
              {errors.employeeId && <p className="text-red-500 text-xs mt-1">{errors.employeeId.message}</p>}
            </div>

            <div>
              <label className="text-sm font-medium mb-1.5 flex items-center">
                <FileText className="h-4 w-4 mr-1.5 text-muted-foreground" /> Letter Type
              </label>
              <select 
                className="w-full px-3 py-2 border border-input rounded-md focus:ring-primary/50 text-sm"
                value={letterType}
                onChange={(e) => setLetterType(e.target.value as LetterType)}
              >
                <option value="SALARY_CERTIFICATE">Salary Certificate (For Banks)</option>
                <option value="NOC_DRIVING">NOC for Qatar Driving License</option>
                <option value="NOC_VISA">NOC for Tourist/Business Visa</option>
                <option value="EXPERIENCE_CERT">Experience & Service Certificate</option>
              </select>
            </div>

            <div>
              <label className="text-sm font-medium mb-1.5 flex items-center">
                <Landmark className="h-4 w-4 mr-1.5 text-muted-foreground" /> Addressee / To
              </label>
              <input 
                type="text" 
                value={addressee}
                onChange={(e) => setAddressee(e.target.value)}
                placeholder="e.g. Qatar National Bank"
                className="w-full px-3 py-2 border border-input rounded-md text-sm" 
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-1.5 flex items-center">
                <Languages className="h-4 w-4 mr-1.5 text-muted-foreground" /> Output Language
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['BILINGUAL', 'EN', 'AR'] as const).map(lang => (
                  <button
                    key={lang}
                    onClick={() => setLanguage(lang)}
                    className={`py-1.5 text-xs font-medium rounded-md border ${
                      language === lang 
                        ? 'bg-primary/10 border-primary/50 text-primary' 
                        : 'bg-transparent border-input text-muted-foreground hover:bg-muted'
                    }`}
                  >
                    {lang === 'EN' ? 'English' : lang === 'AR' ? 'Arabic' : 'Bilingual'}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2">
              <label className="flex items-center space-x-2 text-sm font-medium cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={includeSalary}
                  onChange={(e) => setIncludeSalary(e.target.checked)}
                  className="rounded border-input text-primary focus:ring-primary/50 h-4 w-4"
                />
                <span>Include Salary Breakdown</span>
              </label>
              <p className="text-xs text-muted-foreground ml-6 mt-1">
                Toggle whether the gross salary and allowances are explicitly printed on the letter.
              </p>
            </div>
          </div>

          <button 
            onClick={handlePrint}
            disabled={!employee}
            className="w-full flex items-center justify-center px-4 py-3 bg-primary text-primary-foreground rounded-xl hover:bg-primary/90 transition-colors shadow-sm font-semibold disabled:opacity-50"
          >
            <Printer className="h-5 w-5 mr-2" /> Print / Export PDF
          </button>
        </div>

        {/* Right Preview Panel - The actual Document */}
        <div className="xl:col-span-8 print:w-full print:m-0 print:p-0 print:block">
          {employee ? (
            <div className="bg-white text-black p-10 md:p-14 min-h-[1056px] w-full max-w-[794px] mx-auto rounded-none md:rounded-xl shadow-lg border border-border print:border-none print:shadow-none print:m-0 print:w-full print:p-0 print:static print:max-w-none print:min-h-0 print-document-sheet" id="printable-letter">
              
              {/* Document Header */}
              {settings?.documentHeader ? (
                <div className="mb-10 w-full flex justify-center">
                  <img src={settings.documentHeader} alt="Company Header" className="w-full max-h-40 object-contain object-top" />
                </div>
              ) : (
                <div className="flex justify-between items-center border-b-2 border-gray-800 pb-6 mb-10 gap-4">
                  <div className="flex items-center gap-4">
                    {(settings?.logoUrl || user?.company?.logoUrl) && (
                      <div className="h-16 w-16 rounded-xl border border-gray-200 p-1 flex items-center justify-center shrink-0 bg-white shadow-xs">
                        <img src={settings?.logoUrl || user?.company?.logoUrl} alt="Company Logo" className="h-full w-full object-contain" />
                      </div>
                    )}
                    <div className="text-left">
                      <h2 className="text-2xl font-black text-blue-900 tracking-tight uppercase">
                        {settings?.companyNameEn || settings?.nameEn || user?.company?.nameEn || 'COMPANY NAME'}
                      </h2>
                      <p className="text-xs text-gray-500 mt-1">
                        C.R. No: {settings?.crNumber || user?.company?.crNumber || 'N/A'} | Est. ID: {settings?.computerCardNumber || settings?.establishmentCard || user?.company?.establishmentCard || 'N/A'}
                      </p>
                      {(settings?.molEmployerId || user?.company?.molId) && (
                        <p className="text-xs text-gray-500">MOL ID: {settings?.molEmployerId || user?.company?.molId}</p>
                      )}
                      <p className="text-xs text-gray-500">State of Qatar</p>
                    </div>
                  </div>
                  <div className="text-right" dir="rtl">
                    <h2 className="text-2xl font-black text-blue-900 font-arabic">
                      {settings?.companyNameAr || settings?.nameAr || user?.company?.nameAr || ''}
                    </h2>
                    <p className="text-xs text-gray-500 mt-1 font-arabic">
                      س.ت: {settings?.crNumber || user?.company?.crNumber || 'N/A'} | قيد منشأة: {settings?.computerCardNumber || settings?.establishmentCard || user?.company?.establishmentCard || 'N/A'}
                    </p>
                    <p className="text-xs text-gray-500 font-arabic">دولة قطر</p>
                  </div>
                </div>
              )}

              {/* Meta data */}
              <div className="flex justify-between text-sm font-medium mb-12">
                <div>Date: {currentDate}</div>
                <div>Ref: HR/{new Date().getFullYear()}/{Math.floor(Math.random() * 1000).toString().padStart(4, '0')}</div>
              </div>

              {/* Addressee */}
              <div className="mb-10 text-sm font-bold flex justify-between">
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
                  <h3 className="text-lg font-bold underline uppercase tracking-widest mb-1">{title.en}</h3>
                )}
                {(language === 'AR' || language === 'BILINGUAL') && (
                  <h3 className="text-xl font-bold underline" dir="rtl">{title.ar}</h3>
                )}
              </div>

              {/* Body Text */}
              <div className={`space-y-8 text-[15px] leading-relaxed text-justify ${language === 'BILINGUAL' ? 'grid grid-cols-2 gap-8 space-y-0' : ''}`}>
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
                <div className={`mt-10 ${language === 'BILINGUAL' ? 'grid grid-cols-2 gap-8' : ''}`}>
                  {(language === 'EN' || language === 'BILINGUAL') && (
                    <div>
                      <h4 className="font-bold underline mb-3 text-sm">Salary Details:</h4>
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
                      <h4 className="font-bold underline mb-3 text-sm font-arabic text-right">تفاصيل الراتب:</h4>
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

              {/* Signatures / Footer */}
              {settings?.documentFooter ? (
                <div className="mt-32 w-full flex justify-center">
                  <img src={settings.documentFooter} alt="Company Footer" className="w-full max-h-48 object-contain object-bottom" />
                </div>
              ) : (
                <div className="mt-32 flex justify-between items-end">
                  <div className="text-center w-48">
                    <div className="border-t border-gray-400 pt-2 font-bold text-sm">Human Resources Dept.</div>
                    <div className="text-xs text-gray-500 font-arabic mt-1">إدارة الموارد البشرية</div>
                  </div>
                  
                  <div className="text-center">
                    <div className="w-32 h-32 border-2 border-blue-900 rounded-full flex items-center justify-center text-blue-900 font-black opacity-30 transform -rotate-12 mb-4 mx-auto">
                      COMPANY SEAL
                    </div>
                  </div>

                  <div className="text-center w-48">
                    <div className="border-t border-gray-400 pt-2 font-bold text-sm">General Manager</div>
                    <div className="text-xs text-gray-500 font-arabic mt-1">المدير العام</div>
                  </div>
                </div>
              )}

            </div>
          ) : (
            <div className="bg-muted/30 border-2 border-dashed border-border rounded-xl h-full min-h-[600px] flex flex-col items-center justify-center text-center p-8 print:hidden">
              <Globe className="h-12 w-12 text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-1">Select an Employee</h3>
              <p className="text-muted-foreground text-sm max-w-sm">
                Choose an employee from the panel to instantly generate their official bilingual letter.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
