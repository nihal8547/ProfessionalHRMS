import { prisma } from '../lib/prisma';
import { AppError } from '../middlewares/error.middleware';
import { Login } from '../lib/access';
import { StaffNewsService } from './staff-news.service';

const employee = { select: { id: true, firstName: true, lastName: true, empCode: true, department: true } };

export class LetterService {
  public static async getWaiting(companyId: string) {
    return prisma.letterRequest.findMany({
      where: { status: 'PENDING', employee: { companyId } },
      include: { employee },
      orderBy: { createdAt: 'asc' }
    });
  }

  /** Saves the letter HR wrote, so it shows in the staff app. `requestId` is the request it answers, if any. */
  public static async issue(companyId: string, login: Login, data: { employeeId: string; letterType: string; content: object; requestId?: string | null }) {
    const { employeeId, letterType, content, requestId } = data;
    const person = await prisma.employee.findFirst({ where: { id: employeeId, companyId }, select: { id: true } });
    if (!person) throw new AppError('Employee not found or does not belong to your company', 404);

    const { letter, request } = await prisma.$transaction(async (db) => {
      const letter = await db.issuedLetter.create({ data: { employeeId, letterType, fileUrl: '', content } });
      if (!requestId) return { letter, request: null };
      const { count } = await db.letterRequest.updateMany({
        where: { id: requestId, employeeId, status: 'PENDING' },
        data: { status: 'READY', letterId: letter.id, decidedBy: login.id }
      });
      if (count === 0) throw new AppError('This request is already answered, or it is for another person.', 409);
      return { letter, request: await db.letterRequest.findUniqueOrThrow({ where: { id: requestId } }) };
    });

    StaffNewsService.webChanged(companyId, 'letters');
    if (request) await StaffNewsService.requestAnswered('LETTER', 'PENDING', request);
    else await StaffNewsService.add({ employeeId, kind: 'LETTER', title: 'Letter ready', body: 'Open it in Papers', refId: letter.id });
    return letter;
  }
}
