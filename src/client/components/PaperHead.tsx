import { Sadu } from '@/components/ui';

/** Company letterhead for printed papers: the uploaded header image, or the company details. */
export function PaperHead({ company }: { company?: any }) {
  if (company?.documentHeader) {
    return (
      <div className="mb-6 flex w-full justify-center">
        <img src={company.documentHeader} alt="" className="max-h-36 w-full object-contain object-top" />
      </div>
    );
  }
  const cr = company?.crNumber || 'N/A';
  const est = company?.computerCardNumber || company?.establishmentCard || 'N/A';
  const mol = company?.molEmployerId || company?.molId;
  const nameEn = company?.companyNameEn || company?.nameEn || 'Your company name';
  const nameAr = company?.companyNameAr || company?.nameAr || '';
  return (
    <div className="mb-6">
      <div className="flex items-start justify-between gap-6 pb-4">
        <div className="flex items-center gap-3.5">
          {company?.logoUrl && <img src={company.logoUrl} alt="" className="h-14 w-14 shrink-0 object-contain" />}
          <div>
            <div className="text-lg font-semibold text-[#0B3B3F]">{nameEn}</div>
            <div className="text-xs text-gray-600">CR {cr}, Est. ID {est}{mol ? `, MOL ${mol}` : ''}</div>
            <div className="text-xs text-gray-600">State of Qatar</div>
          </div>
        </div>
        <div dir="rtl" className="text-right">
          <div className="text-lg font-semibold text-[#0B3B3F]">{nameAr}</div>
          <div className="text-xs text-gray-600">س.ت {cr}، قيد منشأة {est}</div>
          <div className="text-xs text-gray-600">دولة قطر</div>
        </div>
      </div>
      <Sadu height={10} />
    </div>
  );
}

/** Uploaded footer image, or the signature lines given as children. */
export function PaperFoot({ company, children }: { company?: any; children: React.ReactNode }) {
  if (!company?.documentFooter) return <>{children}</>;
  return (
    <div className="mt-8 flex w-full justify-center">
      <img src={company.documentFooter} alt="" className="max-h-44 w-full object-contain object-bottom" />
    </div>
  );
}

export function SignatureLine({ en, ar, note }: { en: string; ar: string; note?: string }) {
  return (
    <div className="border-t border-gray-500 pt-2 text-sm">
      <div>{en}, <span dir="rtl">{ar}</span></div>
      {note && <div className="mt-0.5 text-xs text-gray-600">{note}</div>}
    </div>
  );
}
