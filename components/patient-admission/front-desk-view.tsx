"use client"

import { useState, useEffect } from "react"
import { Plus, Search, LayoutGrid, Calendar as CalendarIcon, Phone } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useWorkspace } from "./workspace-context"
import { PatientSearch } from "./patient-search"
import { NewWalkInDialog } from "./new-walkin-dialog"
import { FaceMatchAlert } from "./face-match-alert"
import { PatientFlowBoard } from "./patient-flow-board"
import { AppointmentCalendar } from "./appointment-calendar"
import { CheckInDialog } from "./checkin-dialog"
import { BookAppointmentDialog } from "./book-appointment-dialog"
import type { Patient, Appointment } from "@/lib/types"

export function FrontDeskView() {
  const { appointments } = useWorkspace()
  const [searchOpen, setSearchOpen] = useState(false)
  const [walkInOpen, setWalkInOpen] = useState(false)
  const [bookingOpen, setBookingOpen] = useState(false)
  const [checkInOpen, setCheckInOpen] = useState(false)
  const [selectedPatientForWalkIn, setSelectedPatientForWalkIn] = useState<Patient | null>(null)
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null)
  const [quickSearchQuery, setQuickSearchQuery] = useState("")
  const [activeView, setActiveView] = useState<"flow" | "calendar">("flow")
  const [currentTime, setCurrentTime] = useState<Date | null>(null)

  // Update time every second - only after mount to avoid hydration mismatch
  useEffect(() => {
    setCurrentTime(new Date())
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  // Filter today's appointments for stats
  const today = new Date().toISOString().split("T")[0]
  const todaysAppointments = appointments.filter((apt) => apt.date === today)

  const stats = {
    booked: todaysAppointments.filter((a) => a.status === "booked").length,
    waiting: todaysAppointments.filter((a) => a.status === "waiting").length,
    examining: todaysAppointments.filter((a) => a.status === "examining").length,
    payment: todaysAppointments.filter((a) => a.status === "payment").length,
    completed: todaysAppointments.filter((a) => a.status === "completed").length,
  }

  const handlePatientSelect = (patient: Patient | null) => {
    setSelectedPatientForWalkIn(patient)
    setWalkInOpen(true)
  }

  const handleNewWalkIn = () => {
    setSearchOpen(true)
  }

  const handleAppointmentSelect = (appointment: Appointment | unknown) => {
    if (appointment && typeof appointment === "object" && "patient" in appointment) {
      setSelectedAppointment(appointment as Appointment)
      setCheckInOpen(true)
    }
  }

  return (
    <div className="flex h-[calc(100vh-4rem)] w-full flex-col">
      <FaceMatchAlert />

      {/* Header with actions - 4 groups with clear separation */}
      <div className="shrink-0 border-b border-border bg-background px-6 py-3">
        <div className="flex items-center justify-between">
          {/* Group 1: Title */}
          <div className="shrink-0">
            <h1 className="text-[20px] font-semibold tracking-[-0.015em] text-foreground">Front Desk</h1>
          </div>

          {/* Group 2: Current Date & Time - same line */}
          {/* ↓↓↓ gap-12 sets the distance between Day/Date and Time. Change to gap-8, gap-16, gap-20, etc. as needed ↓↓↓ */}
          <div className="flex shrink-0 items-center gap-32 border-l border-border pl-6 ml-6">
            {/* Day on top, date below - left aligned */}
            <div className="text-left">
              <p className="text-[13px] font-medium text-muted-foreground">
                {currentTime?.toLocaleDateString("en-US", { weekday: "long" }) ?? "—"}
              </p>
              <p className="text-[15px] font-semibold text-foreground tabular-nums">
                {currentTime
                  ? `${currentTime.getDate().toString().padStart(2, "0")}/${(currentTime.getMonth() + 1).toString().padStart(2, "0")}/${currentTime.getFullYear()}`
                  : "—/—/—"}
              </p>
            </div>
            {/* Time - updates with system clock */}
            <div className="text-[22px] font-semibold tracking-tight text-foreground tabular-nums">
              {currentTime?.toLocaleTimeString("en-US", {
                hour: "numeric",
                minute: "2-digit",
                second: "2-digit",
                hour12: true,
              }) ?? "—:—:— —"}
            </div>
          </div>

          {/* Group 3: Statistics */}
          <div className="hidden items-center gap-4 border-l border-border pl-6 ml-6 lg:flex">
            <div className="text-center">
              <div className="text-[18px] font-semibold tracking-[-0.01em] text-primary">{stats.booked}</div>
              <div className="text-[11px] font-medium text-muted-foreground">Booked</div>
            </div>
            <div className="text-center">
              <div className="text-[18px] font-semibold tracking-[-0.01em] text-warning-foreground">{stats.waiting}</div>
              <div className="text-[11px] font-medium text-muted-foreground">Waiting</div>
            </div>
            <div className="text-center">
              <div className="text-[18px] font-semibold tracking-[-0.01em] text-accent">{stats.examining}</div>
              <div className="text-[11px] font-medium text-muted-foreground">Examining</div>
            </div>
            <div className="text-center">
              <div className="text-[18px] font-semibold tracking-[-0.01em] text-chart-4">{stats.payment}</div>
              <div className="text-[11px] font-medium text-muted-foreground">Payment</div>
            </div>
            <div className="text-center">
              <div className="text-[18px] font-semibold tracking-[-0.01em] text-success">{stats.completed}</div>
              <div className="text-[11px] font-medium text-muted-foreground">Done</div>
            </div>
          </div>

          {/* Group 4: Functions */}
          <div className="flex items-center gap-2 border-l border-border pl-6 ml-6">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Quick search..."
                className="h-8 w-40 pl-8 text-[13px]"
                value={quickSearchQuery}
                onChange={(e) => setQuickSearchQuery(e.target.value)}
                onFocus={() => setSearchOpen(true)}
              />
            </div>

            {/* View Toggle */}
            <Tabs value={activeView} onValueChange={(v) => setActiveView(v as "flow" | "calendar")}>
              <TabsList className="h-8">
                <TabsTrigger value="flow" className="gap-1.5 px-3 text-[13px]">
                  <LayoutGrid className="h-3.5 w-3.5" />
                  Flow
                </TabsTrigger>
                <TabsTrigger value="calendar" className="gap-1.5 px-3 text-[13px]">
                  <CalendarIcon className="h-3.5 w-3.5" />
                  Calendar
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {/* Book Appointment */}
            <Button variant="outline" onClick={() => setBookingOpen(true)} className="h-8 gap-1.5 px-3 text-[13px]">
              <Phone className="h-3.5 w-3.5" />
              Book
            </Button>

            {/* New Walk-In */}
            <Button onClick={handleNewWalkIn} className="h-8 gap-1.5 px-3 text-[13px]">
              <Plus className="h-3.5 w-3.5" />
              Walk-In
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content - Full width */}
      <div className="flex-1 overflow-auto p-5">
        {activeView === "flow" ? (
          <PatientFlowBoard onPatientSelect={handleAppointmentSelect} />
        ) : (
          <AppointmentCalendar
            appointments={appointments}
            mode="appointments"
            onItemSelect={handleAppointmentSelect}
          />
        )}
      </div>

      {/* Dialogs */}
      <PatientSearch
        open={searchOpen}
        onOpenChange={setSearchOpen}
        onPatientSelect={handlePatientSelect}
        title="New Walk-In - Search or Create Patient"
      />

      <NewWalkInDialog
        open={walkInOpen}
        onOpenChange={setWalkInOpen}
        existingPatient={selectedPatientForWalkIn}
      />

      <CheckInDialog
        open={checkInOpen}
        onOpenChange={setCheckInOpen}
        appointment={selectedAppointment}
      />

      <BookAppointmentDialog
        open={bookingOpen}
        onOpenChange={setBookingOpen}
      />
    </div>
  )
}
