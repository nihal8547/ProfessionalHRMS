import { Response } from 'express';
import { logger } from '../utils/logger';

interface ConnectedClient {
  id: string;
  companyId?: string;
  userId: string;
  isSuperAdmin: boolean;
  res: Response;
  connectedAt: Date;
}

export class RealtimeService {
  private static clients: Map<string, ConnectedClient> = new Map();
  private static heartbeatInterval: NodeJS.Timeout | null = null;

  /**
   * Initialize background heartbeat to keep SSE connections open through proxies (Nginx / Cloudflare)
   */
  public static init() {
    if (this.heartbeatInterval) return;

    this.heartbeatInterval = setInterval(() => {
      const pingPayload = `: ping ${Date.now()}\n\n`;
      for (const [clientId, client] of this.clients.entries()) {
        try {
          client.res.write(pingPayload);
        } catch (err) {
          logger.warn(`Failed to ping client ${clientId}, removing from pool`);
          this.removeClient(clientId);
        }
      }
    }, 25000); // 25s ping
  }

  /**
   * Register a new client SSE connection
   */
  public static addClient(clientId: string, clientData: {
    companyId?: string;
    userId: string;
    isSuperAdmin: boolean;
    res: Response;
  }) {
    this.init();

    this.clients.set(clientId, {
      id: clientId,
      companyId: clientData.companyId,
      userId: clientData.userId,
      isSuperAdmin: clientData.isSuperAdmin,
      res: clientData.res,
      connectedAt: new Date()
    });

    logger.info(`[Realtime] Client connected: ${clientId} (User: ${clientData.userId}, Company: ${clientData.companyId || 'SUPER_ADMIN'}). Total: ${this.clients.size}`);

    // Send initial handshake
    this.sendEventToResponse(clientData.res, 'connected', {
      clientId,
      timestamp: new Date().toISOString(),
      message: 'Real-time event stream active'
    });
  }

  /**
   * Remove a disconnected client
   */
  public static removeClient(clientId: string) {
    if (this.clients.has(clientId)) {
      this.clients.delete(clientId);
      logger.info(`[Realtime] Client disconnected: ${clientId}. Total active: ${this.clients.size}`);
    }
  }

  /**
   * Helper to write an SSE event to an Express Response
   */
  private static sendEventToResponse(res: Response, event: string, data: any) {
    try {
      const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
      res.write(payload);
    } catch (err) {
      logger.error(`[Realtime] Error writing to response:`, err);
    }
  }

  /**
   * Emit an event to ALL active sessions of a specific tenant company
   */
  public static emitToCompany(companyId: string, event: string, data: any) {
    let count = 0;
    for (const [_, client] of this.clients.entries()) {
      if (client.companyId === companyId) {
        this.sendEventToResponse(client.res, event, data);
        count++;
      }
    }
    logger.info(`[Realtime] Dispatched event "${event}" to company ${companyId} (${count} clients notified)`);
  }

  /**
   * Emit an event specifically to Super Admins (e.g. new registration, subscription update)
   */
  public static emitToSuperAdmin(event: string, data: any) {
    let count = 0;
    for (const [_, client] of this.clients.entries()) {
      if (client.isSuperAdmin) {
        this.sendEventToResponse(client.res, event, data);
        count++;
      }
    }
    logger.info(`[Realtime] Dispatched event "${event}" to Super Admins (${count} clients notified)`);
  }

  /**
   * Emit broadcast event to every connected user across all companies
   */
  public static broadcast(event: string, data: any) {
    for (const [_, client] of this.clients.entries()) {
      this.sendEventToResponse(client.res, event, data);
    }
    logger.info(`[Realtime] Broadcasted event "${event}" to all ${this.clients.size} clients`);
  }

  /**
   * Total active connections
   */
  public static getActiveCount(): number {
    return this.clients.size;
  }
}
