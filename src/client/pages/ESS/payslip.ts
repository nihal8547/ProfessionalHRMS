export const payslipMonth = (item: any) => {
  const year = item.batch?.year || item.payroll?.year || new Date().getFullYear();
  const month = item.batch?.month || item.payroll?.month || 1;
  return new Date(year, month - 1).toLocaleString('en-GB', { month: 'long', year: 'numeric' });
};

export const payslipAllowances = (item: any) =>
  Number(item.housingAllowance || 0) + Number(item.transportAllowance || 0) + Number(item.otherAllowances || 0) + Number(item.extraHoursPay || 0);

export const payslipDeductions = (item: any) =>
  Number(item.absenceDeduction || 0) + Number(item.sickLeaveDeduction || 0) + Number(item.otherDeductions || 0);

/** The shape PayslipModal expects. */
export const toPayslipRecord = (item: any) => ({ ...item, salaryMonth: payslipMonth(item), employee: item.employee });
