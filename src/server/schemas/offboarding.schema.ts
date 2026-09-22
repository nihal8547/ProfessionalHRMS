import { z } from 'zod';

export const initiateOffboardingSchema = z.object({
  body: z.object({
    employeeId: z.string().min(1, 'Employee is required'),
    resignationDate: z.string().min(1, 'Resignation date is required'),
    lastWorkingDay: z.string().min(1, 'Last working day is required'),
    noticePeriodDays: z.coerce.number().min(0).default(30),
    reason: z.string().min(1, 'Reason is required')
  })
});

export const updateOffboardingStatusSchema = z.object({
  body: z.object({
    clearanceStatus: z.enum(['PENDING', 'CLEARED']).optional(),
    visaCancellationStatus: z.enum(['PENDING', 'CANCELLED']).optional(),
    status: z.enum(['INITIATED', 'COMPLETED']).optional()
  }),
  params: z.object({
    id: z.string().min(1)
  })
});

export const updateOffboardingRecordSchema = z.object({
  body: z.object({
    employeeId: z.string().optional(),
    resignationDate: z.string().optional(),
    lastWorkingDay: z.string().optional(),
    noticePeriodDays: z.coerce.number().min(0).optional(),
    reason: z.string().min(1).optional()
  }),
  params: z.object({
    id: z.string().min(1)
  })
});

export const deleteOffboardingRecordSchema = z.object({
  params: z.object({
    id: z.string().min(1)
  })
});

export const createFlightTicketSchema = z.object({
  body: z.object({
    employeeId: z.string().min(1, 'Employee is required'),
    requestType: z.enum(['ANNUAL_LEAVE', 'FINAL_EXIT', 'BUSINESS_TRIP']),
    destination: z.string().min(2),
    preferredDate: z.string()
  })
});

export const updateFlightTicketSchema = z.object({
  body: z.object({
    employeeId: z.string().optional(),
    requestType: z.enum(['ANNUAL_LEAVE', 'FINAL_EXIT', 'BUSINESS_TRIP']).optional(),
    destination: z.string().min(2).optional(),
    preferredDate: z.string().optional(),
    status: z.enum(['PENDING', 'BOOKED', 'CANCELLED']).optional(),
    ticketUrl: z.string().optional().nullable(),
    cost: z.coerce.number().min(0).optional()
  }),
  params: z.object({
    id: z.string().min(1)
  })
});

export const deleteFlightTicketSchema = z.object({
  params: z.object({
    id: z.string().uuid()
  })
});
