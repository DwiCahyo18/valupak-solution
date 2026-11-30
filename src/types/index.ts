export type UserRole = 'admin' | 'advisor' | 'member';

export const USER_ROLES: UserRole[] = ['admin', 'advisor', 'member'];

export interface AuthorizedUser {
  email: string;
  name: string;
  role: UserRole;
  active: boolean;
  addedBy: string;
  createdAt: string;
  lastLoginAt?: string | null;
  title?: string;
  photoURL?: string;
}

export interface UserStamp {
  name: string;
  email: string;
  avatar?: string;
}

export type Industry =
  | 'Cosmetics and Personal Care'
  | 'Automotive and Lubricants'
  | 'Pharma and Healthcare'
  | 'Snack and Biscuits'
  | 'Beverage'
  | 'Dairy / Ice Cream';

export const INDUSTRIES: Industry[] = [
  'Cosmetics and Personal Care',
  'Automotive and Lubricants',
  'Pharma and Healthcare',
  'Snack and Biscuits',
  'Beverage',
  'Dairy / Ice Cream',
];

export type OpportunityType = 'Trading' | 'Consulting' | 'Both' | 'Prospect';

export type AccountStatus =
  | 'Prospect'
  | 'Contacted'
  | 'Meeting Scheduled'
  | 'Proposal Sent'
  | 'Negotiation'
  | 'Won'
  | 'On Hold';

export const ACCOUNT_STATUSES: AccountStatus[] = [
  'Prospect',
  'Contacted',
  'Meeting Scheduled',
  'Proposal Sent',
  'Negotiation',
  'Won',
  'On Hold',
];

export interface AccountContacts {
  management: string;
  supplyChainProcurementRnD: string;
  commercial: string;
  regulatory: string;
}

export interface ProgressNote {
  id: string;
  text: string;
  authorName: string;
  authorEmail: string;
  authorAvatar?: string;
  createdAt: string;
}

export interface TargetAccount {
  id: string;
  no: number;
  companyName: string;
  industry: Industry | string;
  affiliationGroup: string;
  officeLocation: string;
  consultantTrack: string;
  packagingTrack: string;
  opportunityType: OpportunityType;
  contacts: AccountContacts;
  packagingOpportunity: string;
  nextStep: string;
  status: AccountStatus;
  assignedPIC: string;
  progressNotes: ProgressNote[];
  updatedAt: string;
  updatedBy: UserStamp;
}

export type ProjectCategory =
  | 'PET/Rigid'
  | 'Corrugated/Carton'
  | 'Flexible Laminates'
  | 'Consulting/Audit'
  | 'Trading';

export const PROJECT_CATEGORIES: ProjectCategory[] = [
  'PET/Rigid',
  'Corrugated/Carton',
  'Flexible Laminates',
  'Consulting/Audit',
  'Trading',
];

export type ProjectStage =
  | 'Discovery'
  | 'Technical Audit'
  | 'Proposal & Costing'
  | 'Line Trial'
  | 'Implementation'
  | 'Completed'
  | 'On Hold';

export const PROJECT_STAGES: ProjectStage[] = [
  'Discovery',
  'Technical Audit',
  'Proposal & Costing',
  'Line Trial',
  'Implementation',
  'Completed',
  'On Hold',
];

export interface ProjectMilestone {
  id: string;
  title: string;
  dueDate: string;
  completed: boolean;
}

export interface ProjectAttachment {
  id: string;
  name: string;
  url: string;
  size: number;
  uploadedAt: string;
}

export interface SolutionProject {
  id: string;
  projectName: string;
  clientAccountId: string;
  clientCompanyName: string;
  category: ProjectCategory;
  objective: string;
  estimatedSavingsOrValue: string;
  stage: ProjectStage;
  owner: string;
  milestones: ProjectMilestone[];
  attachments: ProjectAttachment[];
  updatedAt: string;
  updatedBy: UserStamp;
}

export type MaterialCategory =
  | 'Company Profile'
  | 'Sales Pitch Deck'
  | 'Product Flyer'
  | 'Case Study'
  | 'Proposal Template';

export const MATERIAL_CATEGORIES: MaterialCategory[] = [
  'Company Profile',
  'Sales Pitch Deck',
  'Product Flyer',
  'Case Study',
  'Proposal Template',
];

export interface MaterialItem {
  id: string;
  title: string;
  description: string;
  category: MaterialCategory;
  fileName: string;
  fileType: 'pdf' | 'pptx' | 'docx' | 'xlsx' | 'png' | 'jpg' | 'other';
  mimeType: string;
  fileSize: number;
  downloadUrl: string;
  storagePath?: string;
  previewSlides?: string[];
  previewKind?: 'pdf' | 'image' | 'slides' | 'proposal' | 'benchmark';
  benchmarkTab?: 'unilever' | 'metalCans' | 'paperboard' | 'petPreforms' | 'flexible';
  uploadedAt: string;
  uploadedBy: UserStamp;
}

export interface ActivityLog {
  id: string;
  entityType: 'account' | 'project' | 'material' | 'user';
  entityId: string;
  entityName: string;
  action: string;
  actor: UserStamp;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface GeminiContextPayload {
  type: 'none' | 'account' | 'project';
  id?: string;
  label?: string;
  account?: TargetAccount;
  project?: SolutionProject;
}

export function deriveOpportunityType(
  consultantTrack?: string,
  packagingTrack?: string
): OpportunityType {
  const hasConsultant = Boolean(consultantTrack && consultantTrack.trim().length > 0);
  const hasPackaging = Boolean(packagingTrack && packagingTrack.trim().length > 0);
  if (hasConsultant && hasPackaging) return 'Both';
  if (hasPackaging) return 'Trading';
  if (hasConsultant) return 'Consulting';
  return 'Prospect';
}
