export const AUTH_TOKEN_KEY = '__demo__eva__token';
export const AUTH_USER_KEY = '__demo__eva__user';

export const appRoles = {
  RoleAdmin: 'RoleAdmin',
}
export const appPermissions = {
  roleDashboard: 'DASHBOARD',
  roleCrmView: 'CRM_VIEW',
  roleCrmEdit: 'CRM_EDIT',

  roleUserView: 'USER_VIEW',
  roleUserEdit: 'USER_EDIT',

  roleEdit: 'ROLE_EDIT',

  roleTagView: 'TAG_VIEW',
  roleTagEdit: 'TAG_EDIT',

  roleGroupView: 'GROUP_VIEW',
  roleGroupEdit: 'GROUP_EDIT',

  roleSmallGroupView: 'MC_VIEW',

  roleEventView: 'EVENT_VIEW',
  roleEventEdit: 'EVENT_EDIT',

  roleReportView: 'REPORT_VIEW',
  roleReportViewSubmissions: 'REPORT_VIEW_SUBMISSIONS',

  manageHelp: 'MANAGE_HELP',

  roleIntegrationsView: 'INTEGRATIONS_VIEW',
  roleIntegrationsEdit: 'INTEGRATIONS_EDIT',

  roleFinanceView: 'FINANCE_VIEW',
  roleFinanceEdit: 'FINANCE_EDIT',

  roleBudgetView: 'BUDGET_VIEW',
  roleBudgetEdit: 'BUDGET_EDIT',

  roleTaskView: 'TASK_VIEW',
  roleTaskEdit: 'TASK_EDIT',

  roleAttendanceView: 'ATTENDANCE_VIEW',
  roleAttendanceEdit: 'ATTENDANCE_EDIT',
};

export const permissionsList = Object.values(appPermissions);

export const eventsCategories = {
  garage: 'garage',
  evangelism: 'evangelism',
  wedding: 'wedding',
  baptism: 'baptism',
  mc: 'mc',
};

export const redux = {
  doLogin: 'DO_LOGIN',
  doLogout: 'DO_LOGOUT',
  doSearch: 'DO_SEARCH',
};

export const localRoutes = {
  dashboard: '/dashboard',
  contacts: '/people/contacts',
  profile: '/people/contacts/me',
  contactsDetails: '/people/contacts/:contactId',
  groups: '/people/groups',
  groupsDetails: '/people/groups/:groupId',

  groupsReports: '/groups',

  events: '/events',
  eventsDetails: '/events/:eventId',
  // eventActivities: '/events/:activitiesId',

  reports: '/reports',
  reportsDetails: '/reports/:reportId',
  reportSubmit: '/reports/:reportId/submit',
  reportSubmissions: '/reports/:reportId/submissions',
  reportSubmissionDetails: '/reports/:reportId/submissions/:reportSubmissionId',

  users: '/admin/users',
  usersGroups: '/admin/user-groups',
  tags: '/admin/tags',
  settings: '/admin/settings',
  test: '/test',

  updatePassword: '/update-password',
  resetPassword: '/reset-password/:token',
  forgotPassword: '/forgot-password',
  help: '/help',
  login: '/login',
  register: '/register',
  home: '/',
  manageHelp: '/admin/manageHelp',
  chat: '/chat/email',

  calendar: '/calendar',
  reportCategories: '/admin/report-categories',
  reportConfiguration: '/admin/report-configuration',
  groupsCategories: '/admin/group-categories',
  eventCategories: '/admin/event-categories',

  // Financial Management
  financialAccounts: '/admin/financial-management/accounts',
  financialImport: '/admin/financial-management/import',
  financialReconciliation: '/admin/financial-management/reconciliation',
  financialDistributions: '/admin/financial-management/distributions',
  financialCategoryRules: '/admin/financial-management/category-rules',
  financialReports: '/admin/financial-management/reports',
  chartOfAccounts: '/admin/financial-management/chart-of-accounts',

  // Budgeting
  budgets: '/finance/budgets',
  budgetNew: '/finance/budgets/new',
  budgetDetail: '/finance/budgets/:id',
  makerCheckerConfig: '/admin/maker-checker-config',

  // Requisitions
  requisitions: '/finance/requisitions',
  requisitionNew: '/finance/requisitions/new',
  requisitionDetail: '/finance/requisitions/:id',

  // Accountabilities
  accountabilities: '/finance/accountabilities',
  accountabilityDetail: '/finance/accountabilities/:id',

  // Finance Overview
  financeOverviewEntry: '/finance/overview',
  financeOverview: '/finance/overview/:groupId',

  // Notifications
  notifications: '/admin/notifications',
  notificationMessages: '/notifications',

  // Tasks
  tasks: '/tasks',
  tasksMine: '/tasks/mine',
  tasksAssign: '/tasks/assign',
  retentionReport: '/reports/retention',

  // Attendance
  attendance: '/attendance',
  attendanceSchedules: '/attendance/schedules',
  attendanceHistory: '/attendance/history',

  // Integrations
  integrations: '/integrations',
};

export const apiBaseUrl =
  import.meta.env.VITE_API_URL ||
  'https://app.projectzoe.org';

export const remoteRoutes = {
  authServer: apiBaseUrl,

  login: `${apiBaseUrl}/api/auth/login`,
  signup: `${apiBaseUrl}/api/register`,
  dashboardSummary: `${apiBaseUrl}/api/dashboard/summary`,
  dashboardBirthdays: `${apiBaseUrl}/api/dashboard/birthdays-this-week`,
  register: `${apiBaseUrl}/api/register`,
  forgotPassword: `${apiBaseUrl}/api/auth/forgot-password`,
  resetPassword: `${apiBaseUrl}/api/auth/reset-password`,
  contacts: `${apiBaseUrl}/api/crm/contacts`,
  contactSearch: `${apiBaseUrl}/api/crm/contact/search`,
  contactById: `${apiBaseUrl}/api/crm/contacts/id`,
  contactsPeople: `${apiBaseUrl}/api/crm/people`,
  contactsPeopleCombo: `${apiBaseUrl}/api/crm/people/combo`,

  contactsPeopleSample: `${apiBaseUrl}/api/crm/import`,
  contactsPeopleUpload: `${apiBaseUrl}/api/crm/import`,
  contactsChc: `${apiBaseUrl}/api/crm/person/chc`,
  contactsEmail: `${apiBaseUrl}/api/crm/emails`,
  tags: `${apiBaseUrl}/api/tags`,
  users: `${apiBaseUrl}/api/users`,
  userGroups: `${apiBaseUrl}/api/user-groups`,
  usersByLocation: `${apiBaseUrl}/api/users/by-location`,
  contactLocationGroup: `${apiBaseUrl}/api/groups/contact-location`,
  roles: `${apiBaseUrl}/api/user-roles`,
  locationRoles: `${apiBaseUrl}/api/roles`,
  roleAssignments: `${apiBaseUrl}/api/role-assignments`,
  contactsPhone: `${apiBaseUrl}/api/crm/phones`,
  contactsAddress: `${apiBaseUrl}/api/crm/addresses`,
  contactsIdentification: `${apiBaseUrl}/api/crm/identifications`,
  contactsRequests: `${apiBaseUrl}/api/crm/requests`,

  groups: `${apiBaseUrl}/api/groups`,
  group: `${apiBaseUrl}/api/groups/group`,
  groupsCombo: `${apiBaseUrl}/api/groups/combo`,
  groupsCategories: `${apiBaseUrl}/api/groups/categories`,
  groupsMembership: `${apiBaseUrl}/api/groups/member`,
  groupsRequest: `${apiBaseUrl}/api/groups/request`,
  groupReports: `${apiBaseUrl}/api/groups/groupreports`,
  groupReportFrequency: `${apiBaseUrl}/api/groups/reportfrequency`,
  groupCategoriesCombo: `${apiBaseUrl}/api/groups/groupscombo`,
  groupsMyGroups: `${apiBaseUrl}/api/groups/me`,
  groupsBulkImport: `${apiBaseUrl}/api/groups/import/bulk`,

  events: `${apiBaseUrl}/api/events/event`,
  eventsMetricsRaw: `${apiBaseUrl}/api/events/metrics/raw`,
  eventsCategories: `${apiBaseUrl}/api/events/category`,
  eventsAttendance: `${apiBaseUrl}/api/events/attendance`,
  eventsField: `${apiBaseUrl}/api/events/fields`,
  eventsActivity: `${apiBaseUrl}/api/events/activities`,
  memberEventActivities: `${apiBaseUrl}/api/events/member`,
  dayOff: `${apiBaseUrl}/api/events/dayoff`,

  reports: `${apiBaseUrl}/api/reports`,
  reportsCategories: `${apiBaseUrl}/api/reports/category`,

  contactsCompany: `${apiBaseUrl}/api/crm/contact/company`,
  contactsAvatar: `${apiBaseUrl}/api/crm/contact/avatar`,
  chat: `${apiBaseUrl}/api/chat/email`,
  eventsRegistration: `${apiBaseUrl}/api/events/registration`,
  help: `${apiBaseUrl}/api/help`,

  // Financial Management
  financialAccounts: `${apiBaseUrl}/api/finance/accounts`,
  financialTransactions: `${apiBaseUrl}/api/finance/transactions`,
  financialReconciliation: `${apiBaseUrl}/api/finance/reconciliation`,
  financialReports: `${apiBaseUrl}/api/finance/reports`,
  financialDistributions: `${apiBaseUrl}/api/finance/distributions`,
  financialCategoryRules: `${apiBaseUrl}/api/finance/category-rules`,
  financialGivingCategories: `${apiBaseUrl}/api/finance/giving-categories`,
  financialAccountingBatch: `${apiBaseUrl}/api/finance/accounting`,
  chartOfAccounts: `${apiBaseUrl}/api/finance/chart-of-accounts`,

  // Budgeting
  budgets: `${apiBaseUrl}/api/budgeting/budgets`,
  budgetGaps: `${apiBaseUrl}/api/budgeting/budgets/gaps`,
  budgetParseSheet: `${apiBaseUrl}/api/budgeting/budgets/parse-sheet`,
  budgetSheetTemplate: `${apiBaseUrl}/api/budgeting/budgets/sheet-template`,
  makerCheckerConfig: `${apiBaseUrl}/api/maker-checker/config`,

  // Requisitions
  requisitions: `${apiBaseUrl}/api/budgeting/requisitions`,

  // Accountabilities
  accountabilities: `${apiBaseUrl}/api/budgeting/accountabilities`,

  // Finance Overview
  financeOverview: `${apiBaseUrl}/api/finance/overview`,
  pendingMyAction: `${apiBaseUrl}/api/finance/pending-my-action`,
  myGroups: `${apiBaseUrl}/api/users/me/groups`,

  // Notifications
  notificationSettings: `${apiBaseUrl}/api/notifications/settings`,
  notificationMessages: `${apiBaseUrl}/api/notifications`,

  // Tasks
  tasks: `${apiBaseUrl}/api/tasks`,

  // Attendance
  services: `${apiBaseUrl}/api/services`,
  fellowships: `${apiBaseUrl}/api/fellowships`,

  // Integrations — QuickBooks
  quickbooksConnect: `${apiBaseUrl}/api/integrations/quickbooks/connect`,
  quickbooksConnection: `${apiBaseUrl}/api/integrations/quickbooks/connection`,
  quickbooksCompanyInfo: `${apiBaseUrl}/api/integrations/quickbooks/company-info`,
  quickbooksUserInfo: `${apiBaseUrl}/api/integrations/quickbooks/userinfo`,
  quickbooksCharges: `${apiBaseUrl}/api/integrations/quickbooks/charges`,
  externalMappings: `${apiBaseUrl}/api/integrations/mappings`,

  // Finance — Accounting (QuickBooks posting)
  financialAccounting: (txnId: number) =>
    `${apiBaseUrl}/api/finance/transactions/${txnId}/accounting`,
};
