import type { Deal } from "@/lib/types";

/** Rolling window: open opportunities expected to close within this many days. */
export const NEAR_CLOSE_DAYS = 30;

/** Opportunity type shown by default; renewals and other types are opt-in. */
export const DEFAULT_OPEN_OPP_TYPE = "New Business";

/**
 * One open, near-close Salesforce opportunity. Kept separate from Deal so it
 * can never enter closed-won Cap1 totals, attach rates, rollups or exports.
 */
export interface OpenOpportunity {
  opportunityId: string;
  opportunityName: string | null;
  accountId: string;
  accountName: string | null;
  region: string;
  stageName: string;
  opportunityType: string | null;
  /** Target close date, YYYY-MM-DD. */
  closeDate: string | null;
  owner: string | null;
  leadSe: string | null;
  district: string | null;
  rvp: string | null;
  seManager: string | null;
  /** Customer use cases recorded on the opportunity, when filled in. */
  useCases: string | null;
}

export interface RawOpenOpportunity {
  OPPORTUNITY_ID: string;
  OPPORTUNITY_NAME?: string | null;
  ACCOUNT_ID: string;
  ACCOUNT_NAME?: string | null;
  REGION: string;
  STAGE_NAME: string;
  OPPORTUNITY_TYPE?: string | null;
  CLOSE_DATE?: string | null;
  OWNER?: string | null;
  LEAD_SE?: string | null;
  DISTRICT?: string | null;
  RVP?: string | null;
  SE_MANAGER?: string | null;
  USE_CASES?: string | null;
}

export const OPEN_OPPORTUNITIES_SQL = `
SELECT OPPORTUNITY_ID, OPPORTUNITY_NAME, ACCOUNT_ID, ACCOUNT_NAME, REGION, STAGE_NAME,
       OPPORTUNITY_TYPE, CLOSE_DATE, OWNER, LEAD_SE, DISTRICT, RVP, SE_MANAGER, USE_CASES
FROM ACCOUNT_ENGINEERING.PIPELINE.V_WINGMAN_OPEN_OPPORTUNITIES
ORDER BY CLOSE_DATE, ACCOUNT_NAME
`;

const text = (v: string | null | undefined) => (v && v.trim() && v.trim().toLowerCase() !== "none" ? v.trim() : null);

/** One row per opportunity: the view is already unique, this guards against a join fan-out. */
export function mapOpenOpportunities(rows: RawOpenOpportunity[]): OpenOpportunity[] {
  const seen = new Set<string>();
  const out: OpenOpportunity[] = [];
  for (const r of rows) {
    if (!r.OPPORTUNITY_ID || seen.has(r.OPPORTUNITY_ID)) continue;
    seen.add(r.OPPORTUNITY_ID);
    out.push({
      opportunityId: r.OPPORTUNITY_ID,
      opportunityName: text(r.OPPORTUNITY_NAME),
      accountId: r.ACCOUNT_ID,
      accountName: text(r.ACCOUNT_NAME),
      region: r.REGION,
      stageName: r.STAGE_NAME,
      opportunityType: text(r.OPPORTUNITY_TYPE),
      closeDate: text(r.CLOSE_DATE),
      owner: text(r.OWNER),
      leadSe: text(r.LEAD_SE),
      district: text(r.DISTRICT),
      rvp: text(r.RVP),
      seManager: text(r.SE_MANAGER),
      useCases: text(r.USE_CASES),
    });
  }
  return out;
}

/** YYYY-MM-DD for `today` plus `days`, in UTC. */
export function windowCutoff(today: Date, days: number = NEAR_CLOSE_DAYS): string {
  const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + days));
  return d.toISOString().slice(0, 10);
}

/**
 * Near-close filter: expected close on or before the rolling cutoff (overdue
 * open opportunities stay visible), and either the default type or any type.
 */
export function nearCloseOpportunities(
  opps: OpenOpportunity[],
  today: Date,
  includeAllTypes = false,
): OpenOpportunity[] {
  const cutoff = windowCutoff(today);
  return opps.filter(
    (o) =>
      o.closeDate !== null &&
      o.closeDate <= cutoff &&
      (includeAllTypes || o.opportunityType === DEFAULT_OPEN_OPP_TYPE),
  );
}

/**
 * Shape an open opportunity as a table row so it sits with the account's other
 * rows. Flagged isOpenOpportunity so totals and exports can leave it out.
 */
export function openOpportunityAsDeal(o: OpenOpportunity, accountHasAse: boolean): Deal {
  return {
    opportunityId: o.opportunityId,
    accountId: o.accountId,
    accountName: o.accountName,
    region: o.region,
    fiscalPeriod: "",
    fqNum: 0,
    fiscalQuarter: "",
    isOpenQuarter: false,
    closeDate: o.closeDate,
    cap1Acv: 0,
    hasTmr: false,
    hasActivationTag: false,
    hasUcTeamAse: false,
    hasAccountTeamAse: false,
    hasAnyAse: accountHasAse,
    hasAseByClose: false,
    coverageStatus: accountHasAse ? "ASE assigned" : "No ASE",
    district: o.district,
    rvp: o.rvp,
    owner: o.owner,
    seManager: o.seManager,
    leadSe: o.leadSe,
    assignedAse: null,
    assignedAseEmail: null,
    ytdConsumption: 0,
    consumptionStage: "Not Started",
    isNewToSnowflake: false,
    recommendedTopicId: null,
    topicConfidence: "inferred",
    isSiInvolved: false,
    siPartnerName: null,
    isPartnerInvolved: false,
    partnerName: null,
    isPsInvolved: false,
    psEngagement: null,
    isPartnerAccount: false,
    isOdFlip: false,
    isOpenOpportunity: true,
    openStage: o.stageName,
  };
}
