// =====================================================================
// Convoy domain types — kept in sync with supabase/schema.sql
// =====================================================================

export type Role =
  | "owner"
  | "admin"
  | "coordinator"
  | "driver"
  | "employee"
  | "security";

export type VehicleStatus = "active" | "maintenance" | "retired";
export type VehicleType = "hatchback" | "sedan" | "suv" | "tempo" | "bus" | "other";
export type DocType = "insurance" | "puc" | "registration" | "fitness" | "permit" | "other";
export type TripDirection = "login" | "logout";
export type TripStatus =
  | "scheduled"
  | "assigned"
  | "started"
  | "completed"
  | "cancelled"
  | "no_show";
export type BoardingStatus = "pending" | "boarded" | "no_show" | "dropped";
export type OtpPurpose = "start" | "end";
export type SosStatus = "open" | "acknowledged" | "resolved";

export interface Profile {
  id: string;
  name: string;
  phone: string | null;
  created_at: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  created_by: string | null;
  created_at: string;
}

export interface Membership {
  id: string;
  org_id: string;
  user_id: string;
  role: Role;
  created_at: string;
}

export interface Vendor {
  id: string;
  org_id: string;
  name: string;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  contract_start: string | null;
  contract_end: string | null;
  status: "active" | "inactive";
  notes: string | null;
  created_at: string;
}

export interface Vehicle {
  id: string;
  org_id: string;
  vendor_id: string | null;
  reg_number: string;
  make: string | null;
  model: string | null;
  vehicle_type: VehicleType;
  seating_capacity: number;
  odometer: number;
  status: VehicleStatus;
  created_at: string;
}

export interface VehicleDocument {
  id: string;
  org_id: string;
  vehicle_id: string;
  doc_type: DocType;
  doc_number: string | null;
  issued_on: string | null;
  expires_on: string | null;
  file_url: string | null;
  created_at: string;
}

export interface Driver {
  id: string;
  org_id: string;
  vendor_id: string | null;
  profile_id: string | null;
  name: string;
  phone: string | null;
  license_number: string | null;
  license_expiry: string | null;
  assigned_vehicle_id: string | null;
  status: "active" | "inactive";
  created_at: string;
}

export interface Employee {
  id: string;
  org_id: string;
  profile_id: string | null;
  name: string;
  phone: string | null;
  emergency_contact: string | null;
  home_address: string | null;
  zone: string | null;
  home_lat: number | null;
  home_lng: number | null;
  default_shift: string | null;
  status: "active" | "inactive";
  created_at: string;
}

export interface MaintenanceRecord {
  id: string;
  org_id: string;
  vehicle_id: string;
  service_date: string;
  service_type: string | null;
  cost: number;
  odometer: number | null;
  vendor: string | null;
  next_service_on: string | null;
  notes: string | null;
  created_at: string;
}

export interface Trip {
  id: string;
  org_id: string;
  vehicle_id: string | null;
  driver_id: string | null;
  direction: TripDirection;
  shift: string | null;
  zone: string | null;
  scheduled_at: string;
  pickup_address: string | null;
  pickup_lat: number | null;
  pickup_lng: number | null;
  drop_address: string | null;
  drop_lat: number | null;
  drop_lng: number | null;
  status: TripStatus;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface TripRider {
  id: string;
  org_id: string;
  trip_id: string;
  employee_id: string;
  seat_order: number | null;
  boarding_status: BoardingStatus;
  boarded_at: string | null;
  created_at: string;
}

export interface SosEvent {
  id: string;
  org_id: string;
  trip_id: string | null;
  raised_by: string | null;
  raised_by_role: string | null;
  lat: number | null;
  lng: number | null;
  status: SosStatus;
  acknowledged_by: string | null;
  acknowledged_at: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
  notes: string | null;
  created_at: string;
}

export interface OrgSettings {
  org_id: string;
  sos_contacts: { name: string; phone: string }[];
  otp_length: number;
  otp_ttl_seconds: number;
  reminder_lead_days: number;
  created_at: string;
}
