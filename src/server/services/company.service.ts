import { prisma } from '../lib/prisma';
import { PrismaClient, Prisma } from '@prisma/client';
import { AppError } from '../middlewares/error.middleware';



export class CompanyService {
  public static async getSettings(companyId: string) {
    if (!companyId || companyId === 'PLATFORM_SUPER_ADMIN') {
      return {
        id: 'PLATFORM_SUPER_ADMIN',
        nameEn: 'Webbea SaaS Platform',
        nameAr: 'منصة ويبيا السحابية',
        companyNameEn: 'Webbea SaaS Platform',
        companyNameAr: 'منصة ويبيا السحابية',
        crNumber: '000000',
        crExpiry: '2030-12-31',
        computerCardNumber: '000000',
        computerCardExpiry: '2030-12-31',
        molEmployerId: 'MOL-WEBBEA',
        corporateBankName: 'Qatar National Bank (QNB)',
        corporateIban: 'QA00QNBA000000000000000000000',
        documentHeader: '',
        documentFooter: '',
        logoUrl: '',
        standardWorkingHours: 8,
        ramadanModeActive: false,
        summerBanActive: true,
        standardOtMultiplier: 1.25,
        holidayOtMultiplier: 1.50,
      };
    }

    const company = await prisma.company.findUnique({
      where: { id: companyId }
    });
    if (!company) throw new AppError('Company not found', 404);
    return {
      ...company,
      companyNameEn: company.nameEn,
      companyNameAr: company.nameAr || '',
      crNumber: company.crNumber || '',
      crExpiry: company.crExpiry ? company.crExpiry.toISOString().split('T')[0] : '',
      computerCardNumber: company.establishmentCard || '',
      computerCardExpiry: company.establishmentExpiry ? company.establishmentExpiry.toISOString().split('T')[0] : '',
      molEmployerId: company.molId || '',
      corporateBankName: company.bankName || '',
      corporateIban: company.bankIban || '',
      documentHeader: company.documentHeader || '',
      documentFooter: company.documentFooter || '',
      logoUrl: (company as any).logoUrl || '',
      standardWorkingHours: 8,
      ramadanModeActive: false,
      summerBanActive: true,
      standardOtMultiplier: 1.25,
      holidayOtMultiplier: 1.50,
    };
  }

  public static async updateSettings(companyId: string, data: any) {
    if (!companyId || companyId === 'PLATFORM_SUPER_ADMIN') {
      return this.getSettings('PLATFORM_SUPER_ADMIN');
    }

    const updateData: any = {};
    
    // Map fields
    if (data.companyNameEn !== undefined) updateData.nameEn = data.companyNameEn;
    if (data.companyNameAr !== undefined) updateData.nameAr = data.companyNameAr;
    if (data.crNumber !== undefined) updateData.crNumber = data.crNumber || null;
    if (data.crExpiry !== undefined) updateData.crExpiry = data.crExpiry ? new Date(data.crExpiry) : null;
    if (data.computerCardNumber !== undefined) updateData.establishmentCard = data.computerCardNumber || null;
    if (data.computerCardExpiry !== undefined) updateData.establishmentExpiry = data.computerCardExpiry ? new Date(data.computerCardExpiry) : null;
    if (data.molEmployerId !== undefined) updateData.molId = data.molEmployerId || null;
    if (data.corporateBankName !== undefined) updateData.bankName = data.corporateBankName || null;
    if (data.corporateIban !== undefined) updateData.bankIban = data.corporateIban || null;
    if (data.documentHeader !== undefined) updateData.documentHeader = data.documentHeader || null;
    if (data.documentFooter !== undefined) updateData.documentFooter = data.documentFooter || null;
    if (data.logoUrl !== undefined) updateData.logoUrl = data.logoUrl || null;

    const company = await prisma.company.update({
      where: { id: companyId },
      data: updateData
    });
    return company;
  }

  public static async getDocuments(companyId: string) {
    const isSuper = companyId === 'PLATFORM_SUPER_ADMIN' || !companyId;
    const documents = await prisma.companyDocument.findMany({
      where: isSuper ? {} : { companyId },
      orderBy: { createdAt: 'desc' }
    });
    return documents;
  }

  public static async uploadDocument(companyId: string, data: any) {
    const document = await prisma.companyDocument.create({
      data: {
        companyId,
        type: data.type,
        documentUrl: data.documentUrl || 'https://example.com/dummy.pdf', // Using dummy URL for now since we don't have a real storage bucket connected
        expiryDate: new Date(data.expiryDate)
      }
    });
    return document;
  }

  public static async deleteDocument(companyId: string, documentId: string) {
    const doc = await prisma.companyDocument.findFirst({
      where: { id: documentId, companyId }
    });
    
    if (!doc) throw new AppError('Document not found', 404);

    await prisma.companyDocument.delete({
      where: { id: documentId }
    });
    
    return true;
  }
}
