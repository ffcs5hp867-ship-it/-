export type PainType = "sharp" | "dull" | "cramp" | "radiating";

export type DayPeriod = "morning" | "afternoon" | "evening";

export type DailyPeriodValues = {
  pain_level: Record<DayPeriod, number>;
  mood: Record<DayPeriod, number>;
  anxiety: Record<DayPeriod, number>;
  sleep_hours: Record<DayPeriod, number>;
  bleeding_level: Record<DayPeriod, number>;
  stress: Record<DayPeriod, boolean>;
};

export type DailyLog = {
  id?: string;
  log_date: string;
  pain_level: number;
  mood: number;
  anxiety: number;
  energy: number;
  sleep_hours: number;
  sleep_start_time?: string;
  wake_time?: string;
  bleeding_level: number;
  stress: boolean;
  periods?: DailyPeriodValues;
  notes?: string;
};

export type PainMedication = {
  medication_name: string;
  dosage: string;
  onset_time_minutes: number;
  relief_score: number;
};

export type PainEventLocation = {
  id?: string;
  event_id?: string;
  location_code: string;
  pain_level: number;
};

export type PainEvent = {
  id?: string;
  start_time: string;
  trigger_time?: string;
  trigger_note?: string;
  duration_minutes: number;
  pain_type: PainType;
  locations: PainEventLocation[];
  medication?: PainMedication;
};

export type SupplementItem = {
  name: string;
  dosage: string;
  frequency: string;
  time_of_day: string;
};

export type SupplementCycle = {
  id?: string;
  start_date: string;
  end_date: string;
  supplements: SupplementItem[];
  notes?: string;
};

export type OvarianTracking = {
  id?: string;
  measurement_date: string;
  cyst_length_mm: number;
  cyst_width_mm: number;
  cyst_height_mm: number;
  cyst_volume_ml?: number;
  endometrial_thickness_mm: number;
  cycle_day: number;
  same_hospital_device: boolean;
  measurement_method: string;
  notes?: string;
};

export type AppSnapshot = {
  dailyLogs: DailyLog[];
  painEvents: PainEvent[];
  supplementCycles: SupplementCycle[];
  ovarianTracking: OvarianTracking[];
};
