"use client"

import { createContext, useContext, useState, type ReactNode } from "react"
import type { Appointment, Patient, Task, FaceMatchAlert } from "@/lib/types"
import { mockAppointments, mockPatients, mockTasks, mockFaceMatchAlert } from "@/lib/mock-data"

type WorkspaceView = "front-desk" | "care-hub"

interface WorkspaceContextType {
  currentView: WorkspaceView
  setCurrentView: (view: WorkspaceView) => void
  appointments: Appointment[]
  setAppointments: React.Dispatch<React.SetStateAction<Appointment[]>>
  patients: Patient[]
  setPatients: React.Dispatch<React.SetStateAction<Patient[]>>
  tasks: Task[]
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>
  faceMatchAlert: FaceMatchAlert | null
  setFaceMatchAlert: React.Dispatch<React.SetStateAction<FaceMatchAlert | null>>
  selectedPatient: Patient | null
  setSelectedPatient: React.Dispatch<React.SetStateAction<Patient | null>>
  selectedAppointment: Appointment | null
  setSelectedAppointment: React.Dispatch<React.SetStateAction<Appointment | null>>
  selectedTask: Task | null
  setSelectedTask: React.Dispatch<React.SetStateAction<Task | null>>
}

const WorkspaceContext = createContext<WorkspaceContextType | null>(null)

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [currentView, setCurrentView] = useState<WorkspaceView>("front-desk")
  const [appointments, setAppointments] = useState<Appointment[]>(mockAppointments)
  const [patients, setPatients] = useState<Patient[]>(mockPatients)
  const [tasks, setTasks] = useState<Task[]>(mockTasks)
  const [faceMatchAlert, setFaceMatchAlert] = useState<FaceMatchAlert | null>(mockFaceMatchAlert)
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null)
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null)
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)

  return (
    <WorkspaceContext.Provider
      value={{
        currentView,
        setCurrentView,
        appointments,
        setAppointments,
        patients,
        setPatients,
        tasks,
        setTasks,
        faceMatchAlert,
        setFaceMatchAlert,
        selectedPatient,
        setSelectedPatient,
        selectedAppointment,
        setSelectedAppointment,
        selectedTask,
        setSelectedTask,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  )
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext)
  if (!context) {
    throw new Error("useWorkspace must be used within a WorkspaceProvider")
  }
  return context
}
