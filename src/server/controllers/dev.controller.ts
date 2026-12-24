import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import fs from 'fs';
import path from 'path';

export class DevController {
  /**
   * System Health, Database Connectivity & Platform Overview
   */
  public static async getStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const startTime = Date.now();
      await prisma.$queryRaw`SELECT 1`;
      const dbPingMs = Date.now() - startTime;

      const [totalCompanies, totalEmployees, totalUsers, totalAttendance] = await Promise.all([
        prisma.company.count(),
        prisma.employee.count(),
        prisma.user.count(),
        prisma.attendanceRecord.count(),
      ]);

      const memory = process.memoryUsage();

      res.status(200).json({
        success: true,
        data: {
          server: {
            status: 'HEALTHY',
            uptimeSeconds: Math.floor(process.uptime()),
            nodeVersion: process.version,
            environment: process.env.NODE_ENV || 'production',
            dbPingMs,
            memory: {
              rssMb: Math.round(memory.rss / 1024 / 1024),
              heapTotalMb: Math.round(memory.heapTotal / 1024 / 1024),
              heapUsedMb: Math.round(memory.heapUsed / 1024 / 1024),
            }
          },
          platformStats: {
            totalCompanies,
            totalEmployees,
            totalUsers,
            totalAttendance
          }
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Compact company list for Developer company switcher
   */
  public static async getCompanies(req: Request, res: Response, next: NextFunction) {
    try {
      const companies = await prisma.company.findMany({
        select: {
          id: true,
          nameEn: true,
          nameAr: true,
          crNumber: true,
          _count: {
            select: {
              employees: true,
              users: true
            }
          }
        },
        orderBy: { nameEn: 'asc' }
      });

      res.status(200).json({
        success: true,
        data: companies
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Fetch recent error / application logs for debugging
   */
  public static async getLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const logType = (req.query.type as string) || 'error';
      const limit = Math.min(Number(req.query.limit) || 100, 500);

      const logsDir = path.join(process.cwd(), 'logs');
      if (!fs.existsSync(logsDir)) {
        return res.status(200).json({
          success: true,
          data: {
            logType,
            entries: [],
            message: 'Logs directory is empty or not yet created.'
          }
        });
      }

      const files = fs.readdirSync(logsDir);
      const prefix = logType === 'error' ? 'error-' : 'application-';
      const matchingFiles = files
        .filter(f => f.startsWith(prefix) && f.endsWith('.log'))
        .sort()
        .reverse();

      if (matchingFiles.length === 0) {
        return res.status(200).json({
          success: true,
          data: {
            logType,
            entries: [],
            message: `No ${logType} log files found.`
          }
        });
      }

      // Read from latest file
      const latestFile = path.join(logsDir, matchingFiles[0]);
      const content = fs.readFileSync(latestFile, 'utf8');
      const lines = content.split('\n').filter(Boolean);
      const recentLines = lines.slice(-limit).reverse();

      const parsedEntries = recentLines.map(line => {
        try {
          return JSON.parse(line);
        } catch {
          return { message: line, timestamp: new Date().toISOString() };
        }
      });

      res.status(200).json({
        success: true,
        data: {
          logType,
          fileName: matchingFiles[0],
          totalEntriesInFile: lines.length,
          entries: parsedEntries
        }
      });
    } catch (error) {
      next(error);
    }
  }
}

