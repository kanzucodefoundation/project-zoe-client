/**
 * Permissions that apply at a location (or any group) and everything below it.
 *
 * Mirrors PERMISSIONS in the server's authorization.constants.ts, which rejects
 * any key it does not know. These are separate from `appPermissions`, which
 * control the menus and pages a user can open.
 */
export interface LocationPermission {
  key: string;
  label: string;
  description: string;
  group: string;
}

export const locationPermissions: LocationPermission[] = [
  {
    key: 'VIEW_GROUP',
    label: 'View Group',
    description: 'View a specific group',
    group: 'Group structure',
  },
  {
    key: 'VIEW_CHILD_GROUPS',
    label: 'View Child Groups',
    description: 'View groups directly under a parent group',
    group: 'Group structure',
  },
  {
    key: 'MANAGE_GROUP',
    label: 'Manage Group',
    description: 'Create, edit, or delete groups',
    group: 'Group structure',
  },
  {
    key: 'MANAGE_MEMBERS',
    label: 'Manage Members',
    description: 'Add or remove group members',
    group: 'Group structure',
  },
  {
    key: 'RECORD_SERVICE_ATTENDANCE',
    label: 'Record Service Attendance',
    description: 'Record service attendance',
    group: 'Attendance',
  },
  {
    key: 'VIEW_SERVICE_ATTENDANCE',
    label: 'View Service Attendance',
    description: 'View service attendance records',
    group: 'Attendance',
  },
  {
    key: 'RECORD_FELLOWSHIP_ATTENDANCE',
    label: 'Record Fellowship Attendance',
    description: 'Record fellowship/MC attendance',
    group: 'Attendance',
  },
  {
    key: 'VIEW_FELLOWSHIP_ATTENDANCE',
    label: 'View Fellowship Attendance',
    description: 'View fellowship attendance records',
    group: 'Attendance',
  },
  {
    key: 'SUBMIT_FELLOWSHIP_REPORT',
    label: 'Submit Fellowship Report',
    description: 'Submit MC/fellowship reports',
    group: 'Reports',
  },
  {
    key: 'VIEW_FELLOWSHIP_REPORTS',
    label: 'View Fellowship Reports',
    description: 'View fellowship report submissions',
    group: 'Reports',
  },
  {
    key: 'SUBMIT_LOCATION_REPORT',
    label: 'Submit Location Report',
    description: 'Submit location-level reports',
    group: 'Reports',
  },
  {
    key: 'VIEW_LOCATION_REPORTS',
    label: 'View Location Reports',
    description: 'View location report submissions',
    group: 'Reports',
  },
  {
    key: 'VIEW_FINANCE_REPORTS',
    label: 'View Finance Reports',
    description: 'View finance summaries and reports',
    group: 'Reports',
  },
  {
    key: 'VIEW_FINANCE',
    label: 'View Finance',
    description: 'Access the finance section and overview dashboard',
    group: 'Finance',
  },
  {
    key: 'VIEW_BUDGET',
    label: 'View Budget',
    description: 'View budget records',
    group: 'Finance',
  },
  {
    key: 'CREATE_BUDGET',
    label: 'Create Budget',
    description: 'Create new budget drafts',
    group: 'Finance',
  },
  {
    key: 'EDIT_BUDGET',
    label: 'Edit Budget',
    description: 'Edit existing draft budgets',
    group: 'Finance',
  },
  {
    key: 'SUBMIT_BUDGET',
    label: 'Submit Budget',
    description: 'Submit a budget for approval',
    group: 'Finance',
  },
  {
    key: 'REVIEW_BUDGET',
    label: 'Review Budget',
    description: 'Review a submitted budget',
    group: 'Finance',
  },
  {
    key: 'APPROVE_BUDGET',
    label: 'Approve Budget',
    description: 'Approve a reviewed budget',
    group: 'Finance',
  },
  {
    key: 'CREATE_REQUISITION',
    label: 'Create Requisition',
    description: 'Create fund requisitions',
    group: 'Finance',
  },
  {
    key: 'REVIEW_REQUISITION',
    label: 'Review Requisition',
    description: 'Review fund requisitions',
    group: 'Finance',
  },
  {
    key: 'APPROVE_REQUISITION',
    label: 'Approve Requisition',
    description: 'Approve fund requisitions',
    group: 'Finance',
  },
  {
    key: 'SUBMIT_ACCOUNTABILITY',
    label: 'Submit Accountability',
    description: 'Submit accountability reports',
    group: 'Finance',
  },
  {
    key: 'REVIEW_ACCOUNTABILITY',
    label: 'Review Accountability',
    description: 'Review accountability submissions',
    group: 'Finance',
  },
  {
    key: 'APPROVE_ACCOUNTABILITY',
    label: 'Approve Accountability',
    description: 'Approve accountability submissions',
    group: 'Finance',
  },
  {
    key: 'MANAGE_ROLES',
    label: 'Manage Roles',
    description: 'Create, edit, and delete roles',
    group: 'Administration',
  },
  {
    key: 'MANAGE_ROLE_ASSIGNMENTS',
    label: 'Manage Role Assignments',
    description: 'Assign and revoke role assignments',
    group: 'Administration',
  },
  {
    key: 'MANAGE_CHART_OF_ACCOUNTS',
    label: 'Manage Chart of Accounts',
    description: 'Manage the chart of accounts',
    group: 'Administration',
  },
];

export const financePermissionKeys = locationPermissions
  .filter((permission) => permission.group === 'Finance')
  .map((permission) => permission.key);

const labels = new Map(
  locationPermissions.map((permission) => [permission.key, permission.label]),
);

export const locationPermissionLabel = (key: string) => labels.get(key) ?? key;
