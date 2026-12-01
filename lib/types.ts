export type Role = "ADMIN" | "AE" | "MANAGEMENT" | "LEAD_AE";

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  managerId?: number | null;
  managerName?: string;
}

export interface Brand { id: number; name: string; active: boolean; color: string; logoUrl: string }
export interface PipelineStatus { id: number; name: string; slug: string; color: string; position: number; active: boolean }
export interface Campaign { id: number; name: string; source: string; active: boolean }

export interface Lead {
  id: number;
  contactId: number;
  name: string;
  whatsapp: string;
  city: string;
  brandId: number;
  brandName: string;
  brandColor: string;
  brandLogoUrl: string;
  packageInterest: string;
  budget: number | null;
  businessLocation: string;
  needs: string;
  enteredAt: string;
  source: string;
  campaignId: number | null;
  campaignName: string;
  adset: string;
  adName: string;
  landingPage: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmContent: string;
  utmTerm: string;
  clickId: string;
  assignedTo: number | null;
  assignedName: string;
  statusId: number;
  statusName: string;
  statusSlug: string;
  statusColor: string;
  potentialValue: number | null;
  dealValue: number | null;
  nextFollowup: string | null;
  lostReason: string;
  createdAt: string;
  updatedAt: string;
}

export interface Activity {
  id: number;
  leadId: number;
  type: string;
  note: string;
  occurredAt: string;
  nextFollowup: string | null;
  userName: string;
}

export interface ChatTemplate {
  id: number;
  userId: number | null;
  name: string;
  category: string;
  body: string;
  builtIn: boolean;
}

export type AuctionReason = "LOST" | "INACTIVE_AE";

export interface AuctionLead {
  id: number;
  name: string;
  city: string;
  brandId: number;
  brandName: string;
  brandColor: string;
  brandLogoUrl: string;
  packageInterest: string;
  source: string;
  potentialValue: number | null;
  previousAssigneeId: number | null;
  previousAssigneeName: string;
  statusId: number;
  statusName: string;
  statusSlug: string;
  reasons: AuctionReason[];
  enteredAt: string;
  updatedAt: string;
  lastActivityAt: string | null;
}

export interface AuctionClaim {
  id: number;
  leadId: number;
  claimedBy: number;
  previousAssignedTo: number | null;
  previousStatusId: number;
  reason: string;
  claimedAt: string;
}

export interface AuctionSummary {
  available: number;
  lost: number;
  inactiveAe: number;
  claimedToday: number;
  day: string;
}

export interface HistoryItem {
  id: number;
  leadId: number;
  fromStatus: string;
  toStatus: string;
  changedAt: string;
  userName: string;
}

export interface MetaData {
  brands: Brand[];
  statuses: PipelineStatus[];
  users: User[];
  campaigns: Campaign[];
  settings: AppSettings;
}

export interface AppSettings {
  companyName: string;
  siteName: string;
  teamName: string;
  autoAssign: boolean;
  timezone: string;
  logoUrl: string;
}

export interface DashboardData {
  total: number;
  contacted: number;
  meeting: number;
  deals: number;
  lost: number;
  overdue: number;
  followupDue: number;
  uncontacted: number;
  conversion: number;
  dealValue: number;
  funnel: Array<{ name: string; count: number; color: string }>;
  bySource: Array<{ name: string; count: number }>;
  byBrand: Array<{ name: string; count: number; deals: number; color: string; logoUrl: string }>;
  aePerformance: Array<{ id: number; name: string; leads: number; deals: number; value: number; responseMinutes: number | null; activityCount: number; followupCount: number }>;
  recentLeads: Lead[];
  dueLeads: Lead[];
}

export interface CampaignMetric {
  id: number;
  name: string;
  source: string;
  leads: number;
  deals: number;
  cost: number | null;
  cpl: number | null;
  costPerDeal: number | null;
}

export interface DailyCampaignCost {
  id: number;
  campaignId: number;
  campaignName: string;
  source: string;
  date: string;
  amount: number;
  notes: string;
  createdByName: string;
}

export interface TeamMemberProgress {
  id: number;
  name: string;
  role: Role;
  total: number;
  contacted: number;
  interested: number;
  meetings: number;
  deals: number;
  overdue: number;
  conversion: number;
}

export interface LeadInput {
  name: string;
  whatsapp: string;
  city?: string;
  brandId: number;
  packageInterest?: string;
  budget?: number | null;
  businessLocation?: string;
  needs?: string;
  source: string;
  campaignId?: number | null;
  campaignName?: string;
  adset?: string;
  adName?: string;
  landingPage?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  clickId?: string;
  assignedTo?: number | null;
  statusId?: number;
  potentialValue?: number | null;
  nextFollowup?: string | null;
}
