export type ScreenId = 'intake' | 'act1' | 'act2' | 'report';

export type DistanceType =
  | 'вплотную'
  | 'близко (1 м)'
  | 'далеко (3 м)'
  | 'за углом / вне контакта';

export type GazeType =
  | 'смотрит в упор'
  | 'отводит взгляд'
  | 'смотрит в потолок/окно'
  | 'не видит фигуру';

export type TensionLevel = 'high' | 'shifting' | 'resolved';

export type FacilitatorActionType =
  | 'continue_dialogue'
  | 'spatial_intervention'
  | 'resolving_phrase'
  | 'ask_client'
  | 'finish_act';

export type TargetRole = 'both' | 'A' | 'B' | 'client';

export type RoleName = 'Цена' | 'Ценность' | 'Потенциал' | 'Реальность';

export interface DeputyResponse {
  distance_to_partner: DistanceType;
  posture_and_body: string;
  gaze: GazeType;
  metaphor_or_image: string;
  impulse: string;
  speech: string;
}

export interface FacilitatorResponse {
  tension_level: TensionLevel;
  observation: string;
  action_type: FacilitatorActionType;
  target_role: TargetRole;
  instruction: string;
}

export interface AnalystReport {
  session_breakdown: {
    core_conflict_act1: string;
    core_conflict_act2: string;
    turning_points: string[];
    resolving_phrases: string[];
    concrete_steps_15min: string[];
  };
  case_article_markdown: string;
}

export type TurnEntryType = 'deputy' | 'facilitator' | 'client';

export interface TurnEntry {
  id: string;
  act: 1 | 2;
  round: number;
  type: TurnEntryType;
  agentId?: 'A' | 'B' | 'C' | 'client';
  roleName?: RoleName | 'Расстановщик' | 'Клиент';
  deputyData?: DeputyResponse;
  facilitatorData?: FacilitatorResponse;
  clientText?: string;
  clientAssumedRole?: RoleName | null;
  timestamp: string;
}

export interface KtlSettings {
  models: {
    deputies: string;
    facilitator: string;
    analyst: string;
    transcription: string;
  };
  prompts: {
    deputyCommonRules: string;
    rolePrice: string;
    roleValue: string;
    rolePotential: string;
    roleReality: string;
    facilitator: string;
    analyst: string;
  };
}

export interface SessionState {
  screen: ScreenId;
  clientContext: string;
  act1Turns: TurnEntry[];
  act1Summary: string;
  act1Round: number;
  act1Finished: boolean;
  act2Turns: TurnEntry[];
  act2Round: number;
  act2Finished: boolean;
  report: AnalystReport | null;
}

export interface DemoPreset {
  id: string;
  title: string;
  subtitle: string;
  clientContext: string;
}
