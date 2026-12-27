import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import React, { Suspense } from 'react';
import { LoadingState } from '@/components/ui';
import MainLayout from '@/components/layout/MainLayout';

const EmployeeList = React.lazy(() => import('@/pages/Employees/EmployeeList'));
const MonthlyPayroll = React.lazy(() => import('@/pages/Payroll/MonthlyPayroll'));
const AttendanceDashboard = React.lazy(() => import('@/pages/Attendance/AttendanceDashboard'));
const QrCodePage = React.lazy(() => import('@/pages/Attendance/QrCodePage'));
const QrGateScreen = React.lazy(() => import('@/pages/Attendance/QrGateScreen'));
const WorkPlaces = React.lazy(() => import('@/pages/Settings/WorkPlaces'));
const TimesheetList = React.lazy(() => import('@/pages/Attendance/TimesheetList'));
const DutyScheduler = React.lazy(() => import('@/pages/Attendance/DutyScheduler'));
const OvertimeManagement = React.lazy(() => import('@/pages/Attendance/OvertimeManagement'));
const LeaveApprovals = React.lazy(() => import('@/pages/Leaves/LeaveApprovals'));
const GratuityCalculator = React.lazy(() => import('@/pages/Settlements/GratuityCalculator'));
const ExpiryTracker = React.lazy(() => import('@/pages/Compliance/ExpiryTracker'));
const Dashboard = React.lazy(() => import('@/pages/Dashboard/Dashboard'));
const EmployeeDetail = React.lazy(() => import('@/pages/Employees/EmployeeDetail'));
const LetterGenerator = React.lazy(() => import('@/pages/Letters/LetterGenerator'));
const CompanySettings = React.lazy(() => import('@/pages/Settings/CompanySettings'));
const CompanyDocuments = React.lazy(() => import('@/pages/Settings/CompanyDocuments'));
const DeviceSettings = React.lazy(() => import('@/pages/Settings/DeviceSettings'));
const EmailSettings = React.lazy(() => import('@/pages/Settings/EmailSettings'));
const SettingsLayout = React.lazy(() => import('@/pages/Settings/SettingsLayout'));
const RolesSettings = React.lazy(() => import('@/pages/Settings/RolesSettings')); 
const UsersSettings = React.lazy(() => import('@/pages/Settings/UsersSettings'));
const SubscriptionBilling = React.lazy(() => import('@/pages/Settings/SubscriptionBilling'));
const ApprovalsDashboard = React.lazy(() => import('@/pages/Approvals/ApprovalsDashboard'));
const LoanManagement = React.lazy(() => import('@/pages/Loans/LoanManagement'));
const ExpenseClaims = React.lazy(() => import('@/pages/Expenses/ExpenseClaims'));
const CandidatePipeline = React.lazy(() => import('@/pages/Recruitment/CandidatePipeline'));
const JobVacancies = React.lazy(() => import('@/pages/Recruitment/JobVacancies'));
const OnboardingChecklist = React.lazy(() => import('@/pages/Recruitment/OnboardingChecklist'));

const EmployeeDashboard = React.lazy(() => import('@/pages/ESS/EmployeeDashboard'));
const MyProfile = React.lazy(() => import('@/pages/ESS/MyProfile'));
const MyPayslips = React.lazy(() => import('@/pages/ESS/MyPayslips'));
const MyLeaves = React.lazy(() => import('@/pages/ESS/MyLeaves'));
const MyAppraisals = React.lazy(() => import('@/pages/ESS/MyAppraisals'));

const DisciplinaryTracker = React.lazy(() => import('@/pages/Performance/DisciplinaryTracker'));
const AppraisalList = React.lazy(() => import('@/pages/Performance/AppraisalList'));
const TemplateManager = React.lazy(() => import('@/pages/Performance/TemplateManager'));
const AppraisalEvaluation = React.lazy(() => import('@/pages/Performance/AppraisalEvaluation'));

const OffboardingHub = React.lazy(() => import('@/pages/Offboarding/OffboardingHub'));
const FlightTickets = React.lazy(() => import('@/pages/Offboarding/FlightTickets'));

const ReportsDashboard = React.lazy(() => import('@/pages/Reports/ReportsDashboard'));
const HeadCountReport = React.lazy(() => import('@/pages/Reports/HeadCountReport'));
const LeaveReport = React.lazy(() => import('@/pages/Reports/LeaveReport'));
const AttendanceReport = React.lazy(() => import('@/pages/Reports/AttendanceReport'));
const SalaryReport = React.lazy(() => import('@/pages/Reports/SalaryReport'));
const EmployeeReport = React.lazy(() => import('@/pages/Reports/EmployeeReport'));
const AdvancedReportBuilder = React.lazy(() => import('@/pages/Reports/AdvancedReportBuilder'));

const Login = React.lazy(() => import('@/pages/Auth/Login'));
const SuperAdminDashboard = React.lazy(() => import('@/pages/SuperAdmin/SuperAdminDashboard'));

const NoAccess = React.lazy(() => import('@/pages/NoAccess'));

const FullPageLoading = () => (
  <div className="flex h-screen items-center justify-center"><LoadingState /></div>
);

const ProtectedRoute = ({ children, requiredModule, requiredAction }: { children: JSX.Element, requiredModule?: string, requiredAction?: string }) => {
  const { user, isLoading, hasPermission } = useAuth();
  
  if (isLoading) return <FullPageLoading />;
  if (!user) return <Navigate to="/login" replace />;

  if (requiredModule && !hasPermission(requiredModule, requiredAction)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
};

const IndexRoute = () => {
  const { user } = useAuth();
  if (user?.role?.toUpperCase() === 'EMPLOYEE') {
    return <Navigate to="/ess/dashboard" replace />;
  }
  return <Dashboard />;
};

const PublicApplicationPage = React.lazy(() => import('@/pages/Recruitment/PublicApplicationPage'));
const EmployeeRegistration = React.lazy(() => import('@/pages/Employees/EmployeeRegistration'));
const Register = React.lazy(() => import('@/pages/Auth/Register'));
const ResetPassword = React.lazy(() => import('@/pages/Auth/ResetPassword'));

export const AppRoutes = () => {
  return (
    <Suspense fallback={<FullPageLoading />}>
      <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/super-admin" element={<SuperAdminDashboard />} />
      <Route path="/admin" element={<SuperAdminDashboard />} />
      <Route path="/apply/:companyId" element={<PublicApplicationPage />} />
      <Route path="/register-employee/:companyId" element={<EmployeeRegistration />} />
      
      {/* The QR code alone on a full page, without the menus */}
      <Route path="/attendance/qr/:placeId" element={
        <ProtectedRoute requiredModule="attendance" requiredAction="approve"><QrCodePage /></ProtectedRoute>
      } />
      <Route path="/qr-screen" element={<QrGateScreen />} />

      <Route path="/" element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
        <Route index element={<IndexRoute />} />
        
        <Route path="employees" element={
          <ProtectedRoute requiredModule="employees">
            <EmployeeList />
          </ProtectedRoute>
        } />
        
        <Route path="employees/:id" element={
          <ProtectedRoute requiredModule="employees">
            <EmployeeDetail />
          </ProtectedRoute>
        } />
        
        <Route path="payroll" element={
          <ProtectedRoute requiredModule="payroll">
            <MonthlyPayroll />
          </ProtectedRoute>
        } />
        
        <Route path="attendance" element={<AttendanceDashboard />} />
        
        <Route path="leaves" element={
          <ProtectedRoute requiredModule="leaves">
            <LeaveApprovals />
          </ProtectedRoute>
        } />
        
        <Route path="settlements" element={
          <ProtectedRoute requiredModule="settlements">
            <GratuityCalculator />
          </ProtectedRoute>
        } />
        
        <Route path="recruitment" element={
          <ProtectedRoute requiredModule="recruitment">
            <CandidatePipeline />
          </ProtectedRoute>
        } />
        <Route path="recruitment/vacancies" element={
          <ProtectedRoute requiredModule="recruitment">
            <JobVacancies />
          </ProtectedRoute>
        } />
        <Route path="recruitment/onboarding/:candidateId" element={
          <ProtectedRoute requiredModule="recruitment">
            <OnboardingChecklist />
          </ProtectedRoute>
        } />

        <Route path="loans" element={
          <ProtectedRoute requiredModule="loans">
            <LoanManagement />
          </ProtectedRoute>
        } />
        
        <Route path="expenses" element={
          <ProtectedRoute requiredModule="expenses">
            <ExpenseClaims />
          </ProtectedRoute>
        } />
        
        <Route path="letters" element={<LetterGenerator />} />
        
        <Route path="attendance/timesheets" element={
          <ProtectedRoute requiredModule="attendance">
            <TimesheetList />
          </ProtectedRoute>
        } />
        <Route path="attendance/scheduler" element={
          <ProtectedRoute requiredModule="attendance">
            <DutyScheduler />
          </ProtectedRoute>
        } />
        <Route path="attendance/overtime" element={
          <ProtectedRoute requiredModule="overtime">
            <OvertimeManagement />
          </ProtectedRoute>
        } />
        
        <Route path="compliance/expiry" element={
          <ProtectedRoute requiredModule="compliance">
            <ExpiryTracker />
          </ProtectedRoute>
        } />

        <Route path="ess/dashboard" element={
          <ProtectedRoute>
            <EmployeeDashboard />
          </ProtectedRoute>
        } />

        <Route path="ess/profile" element={
          <ProtectedRoute>
            <MyProfile />
          </ProtectedRoute>
        } />
        
        <Route path="ess/payslips" element={
          <ProtectedRoute>
            <MyPayslips />
          </ProtectedRoute>
        } />
        
        <Route path="ess/leaves" element={
          <ProtectedRoute>
            <MyLeaves />
          </ProtectedRoute>
        } />
        
        <Route path="ess/appraisals" element={
          <ProtectedRoute>
            <MyAppraisals />
          </ProtectedRoute>
        } />

        <Route path="performance/disciplinary" element={
          <ProtectedRoute requiredModule="performance">
            <DisciplinaryTracker />
          </ProtectedRoute>
        } />
        
        <Route path="performance/appraisals" element={
          <ProtectedRoute requiredModule="performance">
            <AppraisalList />
          </ProtectedRoute>
        } />

        <Route path="performance/templates" element={
          <ProtectedRoute requiredModule="performance">
            <TemplateManager />
          </ProtectedRoute>
        } />

        <Route path="performance/evaluate/:id" element={
          <ProtectedRoute requiredModule="performance">
            <AppraisalEvaluation />
          </ProtectedRoute>
        } />

        <Route path="offboarding/hub" element={
          <ProtectedRoute requiredModule="offboarding">
            <OffboardingHub />
          </ProtectedRoute>
        } />

        <Route path="offboarding/tickets" element={
          <ProtectedRoute requiredModule="offboarding">
            <FlightTickets />
          </ProtectedRoute>
        } />
        
        <Route path="documents" element={
          <ProtectedRoute requiredModule="documents">
            <CompanyDocuments />
          </ProtectedRoute>
        } />
        
        <Route path="settings" element={
          <ProtectedRoute requiredModule="settings">
            <SettingsLayout />
          </ProtectedRoute>
        }>
          <Route index element={<CompanySettings />} />
          <Route path="billing" element={<SubscriptionBilling />} />
          <Route path="roles" element={<RolesSettings />} />
          <Route path="users" element={<UsersSettings />} />
          <Route path="email" element={<EmailSettings />} />
          <Route path="devices" element={<DeviceSettings />} />
          <Route path="work-places" element={<WorkPlaces />} />
        </Route>
        
        <Route path="approvals" element={
          <ProtectedRoute requiredModule="approvals">
            <ApprovalsDashboard />
          </ProtectedRoute>
        } />

        {/* Reports Module Routes */}
        <Route path="reports" element={<ReportsDashboard />} />
        <Route path="reports/headcount" element={<HeadCountReport />} />
        <Route path="reports/leaves" element={<LeaveReport />} />
        <Route path="reports/attendance" element={<AttendanceReport />} />
        <Route path="reports/salary" element={<SalaryReport />} />
        <Route path="reports/employees" element={<EmployeeReport />} />
        <Route path="reports/advanced" element={<AdvancedReportBuilder />} />
      </Route>

      <Route path="/unauthorized" element={<NoAccess />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  );
};
