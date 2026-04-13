export type PatientStatus = "booked" | "waiting" | "examining" | "payment" | "completed" | "no-show"

export type AppointmentType = "scheduled" | "walk-in"

export type TriageCategory = "urgent" | "standard" | "routine" | "follow-up"

export interface Patient {
  id: string
  firstName: string
  lastName: string
  dateOfBirth: string
  gender: "male" | "female" | "other"
  phone: string
  email: string
  insuranceProvider?: string
  insuranceExpiry?: string
  hasFaceData: boolean
  profileImage?: string
  outstandingBalance?: number
  lastVisit?: string
  visitCount: number
  // Additional profile fields
  idNumber?: string
  idIssueDate?: string
  address?: string
  currentMedications?: string[]
  allergies?: string[]
  lastSymptoms?: string
}

// Eye examination service packages and items
export interface ExamPackage {
  id: string
  name: string
  description: string
  price: number
  includedServices: string[]
}

export interface ExamItem {
  id: string
  name: string
  description: string
  price: number
  category: "diagnostic" | "treatment" | "consultation"
}

export interface Appointment {
  id: string
  patient: Patient
  doctor: string
  time: string
  date: string
  type: AppointmentType
  status: PatientStatus
  reason: string
  triageCategory: TriageCategory
  missingDocuments?: string[]
  notes?: string
}

export interface Doctor {
  id: string
  name: string
  specialty: string
  available: boolean
  queueLength: number
}

export interface Task {
  id: string
  type: "confirmation" | "follow-up" | "symptom-check"
  patient: Patient
  dueDate: string
  priority: "high" | "medium" | "low"
  status: "pending" | "in-progress" | "completed"
  details: {
    visitReason?: string
    visitDate?: string
    doctor?: string
    questions?: string[]
    medication?: string
  }
}

export interface FaceMatchAlert {
  id: string
  patient: Patient
  appointment: Appointment
  matchConfidence: number
  timestamp: string
}
