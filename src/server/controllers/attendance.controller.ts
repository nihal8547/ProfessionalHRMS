import { Request, Response, NextFunction } from 'express';
import { AttendanceService } from '../services/attendance.service';

export class AttendanceController {
  public static async syncBiometric(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { source, records } = req.body;
      
      let result;
      if (source === 'BIOMETRIC_DEVICE') {
        const { PunchProcessorService } = await import('../services/devices/punch-processor.service');
        const count = await PunchProcessorService.processRawLogs(companyId);
        result = { count };
      } else {
        result = await AttendanceService.syncBiometricData(companyId, records || []);
      }
      
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  public static async uploadCSV(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'No file uploaded' });
      }
      
      const companyId = req.user!.companyId;
      
      // Dynamic import of xlsx
      const xlsx = await import('xlsx');
      
      const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      
      const monthStr = req.body.month; // e.g. "2024-05"
      
      // Convert sheet to json array
      const rawData = xlsx.utils.sheet_to_json(sheet, { defval: '' }) as any[];
      
      const records = [];
      
      // Determine if horizontal grid format (has columns '01', '02', '1', '2' etc)
      const isHorizontalGrid = rawData.length > 0 && ('01' in rawData[0] || '1' in rawData[0] || 1 in rawData[0]);

      if (isHorizontalGrid) {
        if (!monthStr) {
          return res.status(400).json({ success: false, message: 'Month selection is required for horizontal grid formats.' });
        }
        const [year, month] = monthStr.split('-');

        for (const row of rawData) {
          const empCode = row['Employee ID'] || row['Employee_ID'] || row['empCode'] || row['emp'] || row[Object.keys(row)[0]];
          if (!empCode) continue;

          for (let day = 1; day <= 31; day++) {
            const dayKeyStr = day.toString().padStart(2, '0');
            const val = row[dayKeyStr] || row[day.toString()] || row[day];
            
            if (val && typeof val === 'string' && val.includes('-')) {
              const [inTime, outTime] = val.split('-').map(t => t.trim());
              if (inTime && outTime) {
                records.push({
                  empCode: String(empCode).trim(),
                  date: `${year}-${month}-${dayKeyStr}`,
                  checkIn: `${inTime}:00`,
                  checkOut: `${outTime}:00`,
                  isRamadan: false,
                  isHoliday: false
                });
              }
            } else if (val && typeof val === 'string' && val.includes(':')) {
               // Only check-in provided or single time
               records.push({
                  empCode: String(empCode).trim(),
                  date: `${year}-${month}-${dayKeyStr}`,
                  checkIn: `${val.trim()}:00`,
                  isRamadan: false,
                  isHoliday: false
               });
            }
          }
        }
      } else {
        // Vertical List format
        for (const row of rawData) {
          // Keys might be 'empCode', 'EmpCode', 'Date', etc. (Case insensitive extraction)
          const getVal = (keyStr: string) => {
            const key = Object.keys(row).find(k => k.toLowerCase().includes(keyStr.toLowerCase()));
            return key ? row[key] : undefined;
          };

          const empCode = getVal('empCode') || getVal('emp');
          const date = getVal('date');
          let checkIn = getVal('checkIn') || getVal('check In') || getVal('punchIn');
          let checkOut = getVal('checkOut') || getVal('check Out') || getVal('punchOut');
          const totalHrs = getVal('totalHrs') || getVal('total hours') || getVal('hours');
          
          // If they provided total hours but no check-in/out, mock it based on 08:00 AM start
          if (!checkIn && totalHrs && !isNaN(Number(totalHrs))) {
            checkIn = '08:00:00';
            const outHour = 8 + Number(totalHrs);
            checkOut = `${Math.floor(outHour).toString().padStart(2, '0')}:${((outHour % 1) * 60).toString().padStart(2, '0')}:00`;
          }

          if (empCode && date && checkIn) {
            records.push({
              empCode: String(empCode).trim(),
              date: String(date).trim(),
              checkIn: String(checkIn).trim(),
              checkOut: checkOut ? String(checkOut).trim() : undefined,
              isRamadan: String(getVal('ramadan')).toLowerCase() === 'true' || String(getVal('ramadan')) === '1',
              isHoliday: String(getVal('holiday')).toLowerCase() === 'true' || String(getVal('holiday')) === '1'
            });
          }
        }
      }

      if (records.length === 0) {
        return res.status(400).json({ 
          success: false, 
          message: 'No valid records found. Please check the file format.' 
        });
      }

      const result = await AttendanceService.syncBiometricData(companyId, records);
      const successCount = result.filter((r: any) => r.status === 'Success').length;
      const errorCount = result.length - successCount;

      res.status(200).json({ 
        success: true, 
        data: { count: successCount, errors: errorCount },
        message: 'File processed successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  public static async logAttendance(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { employeeId, ...data } = req.body;
      const result = await AttendanceService.logAttendance(companyId, employeeId, data);
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  public static async getDailyAttendance(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const date = req.query.date as string;
      if (!date) {
        return res.status(400).json({ success: false, message: 'Date query is required' });
      }
      const result = await AttendanceService.getDailyAttendance(companyId, req.query);
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  public static async getMonthlySummary(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { employeeId } = req.params;
      const month = parseInt(req.query.month as string);
      const year = parseInt(req.query.year as string);

      if (!month || !year) {
        return res.status(400).json({ success: false, message: 'Month and year queries are required' });
      }

      const result = await AttendanceService.getMonthlySummary(companyId, employeeId, month, year);
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }
}
