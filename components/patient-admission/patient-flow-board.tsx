"use client"

import { useState } from "react"
import {
  CalendarClock,
  Clock,
  Stethoscope,
  CreditCard,
  CheckCircle2,
  ChevronRight,
  User,
  MoreVertical,
  Eye,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { useWorkspace } from "./workspace-context"
import type { Appointment, PatientStatus } from "@/lib/types"

// Calculate age from date of birth
function calculateAge(dateOfBirth: string): number {
  const today = new Date()
  const birthDate = new Date(dateOfBirth)
  let age = today.getFullYear() - birthDate.getFullYear()
  const monthDiff = today.getMonth() - birthDate.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--
  }
  return age
}

// Format date of birth for display
function formatDOB(dateOfBirth: string): string {
  return new Date(dateOfBirth).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

// Format gender for display
function formatGender(gender: string | undefined): string {
  if (!gender) return "U"
  const g = gender.toLowerCase()
  return g === "male" ? "Male" : g === "female" ? "Female" : "Other"
}

// Parse time string to hours and minutes
function parseTime(timeStr: string): { hours: number; minutes: number } {
  const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i)
  if (!match) return { hours: 8, minutes: 0 }
  let hours = parseInt(match[1])
  const minutes = parseInt(match[2])
  const isPM = match[3].toUpperCase() === "PM"
  if (isPM && hours !== 12) hours += 12
  if (!isPM && hours === 12) hours = 0
  return { hours, minutes }
}



// Time slot constants for the booked column calendar view
const TIME_SLOTS = Array.from({ length: 24 }, (_, i) => {
  const hour = Math.floor(i / 2) + 8
  const minutes = (i % 2) * 30
  return { hour, minutes }
})

const ROW_HEIGHT_EMPTY = 16 // Height for empty time slots (minimal)
const ROW_HEIGHT_BOOKING = 72 // Height per booking card (same for all)

// Calculate slot height based on booking count
function getSlotHeight(count: number): number {
  if (count === 0) return ROW_HEIGHT_EMPTY
  return ROW_HEIGHT_BOOKING * count
}

// Group appointments by same time slot and calculate slot counts for expanded rows
function groupAppointmentsBySlot(appointments: Appointment[]): { 
  grouped: { appointment: Appointment; column: number; totalColumns: number }[]
  slotCounts: Map<number, number>
} {
  if (appointments.length === 0) return { grouped: [], slotCounts: new Map() }
  
  // Group by exact time slot
  const slotMap = new Map<number, Appointment[]>()
  
  appointments.forEach((apt) => {
    const { hours, minutes } = parseTime(apt.time)
    const slotIndex = (hours - 8) * 2 + Math.floor(minutes / 30)
    
    if (!slotMap.has(slotIndex)) {
      slotMap.set(slotIndex, [])
    }
    slotMap.get(slotIndex)!.push(apt)
  })
  
  const grouped: { appointment: Appointment; column: number; totalColumns: number }[] = []
  const slotCounts = new Map<number, number>()
  
  slotMap.forEach((apts, slotIndex) => {
    slotCounts.set(slotIndex, apts.length)
    apts.forEach((apt, idx) => {
      grouped.push({
        appointment: apt,
        column: idx,
        totalColumns: apts.length,
      })
    })
  })
  
  return { grouped, slotCounts }
}

// Color schemes for appointments
const APPOINTMENT_COLORS = [
  { border: "border-l-[#1DA871]", bg: "bg-[#1DA871]/10" },
  { border: "border-l-[#FFD971]", bg: "bg-[#FFD971]/20" },
  { border: "border-l-[#A855F7]", bg: "bg-[#A855F7]/10" },
  { border: "border-l-[#155DFC]", bg: "bg-[#155DFC]/10" },
  { border: "border-l-[#FC6D3B]", bg: "bg-[#FC6D3B]/10" },
]

function getAppointmentColor(index: number, triageCategory?: string) {
  if (triageCategory === "urgent") return APPOINTMENT_COLORS[4]
  if (triageCategory === "routine") return APPOINTMENT_COLORS[3]
  if (triageCategory === "follow-up") return APPOINTMENT_COLORS[2]
  return APPOINTMENT_COLORS[index % APPOINTMENT_COLORS.length]
}

interface FlowColumn {
  id: PatientStatus
  title: string
  icon: React.ReactNode
  color: string
  bgColor: string
}

const FLOW_COLUMNS: FlowColumn[] = [
  {
    id: "booked",
    title: "Booked",
    icon: <CalendarClock className="h-3.5 w-3.5" />,
    color: "text-primary",
    bgColor: "bg-primary/10",
  },
  {
    id: "waiting",
    title: "Waiting Room",
    icon: <Clock className="h-3.5 w-3.5" />,
    color: "text-warning-foreground",
    bgColor: "bg-warning/20",
  },
  {
    id: "examining",
    title: "Under Examination",
    icon: <Stethoscope className="h-3.5 w-3.5" />,
    color: "text-accent",
    bgColor: "bg-accent/10",
  },
  {
    id: "payment",
    title: "Waiting for Payment",
    icon: <CreditCard className="h-3.5 w-3.5" />,
    color: "text-chart-4",
    bgColor: "bg-chart-4/10",
  },
]

interface PatientFlowBoardProps {
  onPatientSelect?: (appointment: Appointment) => void
}

export function PatientFlowBoard({ onPatientSelect }: PatientFlowBoardProps) {
  const { appointments, setAppointments } = useWorkspace()
  
  // Filter only today's appointments
  const today = new Date().toISOString().split("T")[0]
  const todaysAppointments = appointments.filter((apt) => apt.date === today)

  const getColumnAppointments = (status: PatientStatus) => {
    return todaysAppointments.filter((apt) => apt.status === status)
  }

  const moveToNextStatus = (appointment: Appointment) => {
    const statusFlow: PatientStatus[] = ["booked", "waiting", "examining", "payment", "completed"]
    const currentIndex = statusFlow.indexOf(appointment.status)
    if (currentIndex < statusFlow.length - 1) {
      const nextStatus = statusFlow[currentIndex + 1]
      setAppointments((prev) =>
        prev.map((apt) =>
          apt.id === appointment.id ? { ...apt, status: nextStatus } : apt
        )
      )
    }
  }

  const moveToStatus = (appointment: Appointment, status: PatientStatus) => {
    setAppointments((prev) =>
      prev.map((apt) =>
        apt.id === appointment.id ? { ...apt, status } : apt
      )
    )
  }

  const completedCount = todaysAppointments.filter((apt) => apt.status === "completed").length

  return (
    <div className="flex h-full w-full flex-col">
      <div className="mb-3 flex shrink-0 items-center justify-between">
        <h2 className="flex items-center gap-2 text-[17px] font-semibold tracking-[-0.01em] text-foreground">
          <User className="h-4 w-4 text-primary" />
          Patient Flow
        </h2>
        <Badge variant="secondary" className="gap-1 text-[11px] font-medium">
          <CheckCircle2 className="h-3 w-3 text-success" />
          {completedCount} Completed Today
        </Badge>
      </div>
      <div className="grid flex-1 grid-cols-4 gap-3 min-h-0">
          {FLOW_COLUMNS.map((column) => {
            const columnAppointments = getColumnAppointments(column.id)
            
            // Booked column uses calendar-style time grid
            if (column.id === "booked") {
              const { grouped: groupedAppointments, slotCounts } = groupAppointmentsBySlot(columnAppointments)
              
              // Calculate cumulative offset for rows with variable heights
              const getSlotTop = (slotIndex: number) => {
                let top = 0
                for (let i = 0; i < slotIndex; i++) {
                  const count = slotCounts.get(i) || 0
                  top += getSlotHeight(count)
                }
                return top
              }
              
              // Calculate total height with variable slot heights
              let totalHeight = 0
              for (let i = 0; i < TIME_SLOTS.length; i++) {
                const count = slotCounts.get(i) || 0
                totalHeight += getSlotHeight(count)
              }
              
              return (
                <div
                  key={column.id}
                  className="flex min-h-0 min-w-0 flex-col rounded-xl border border-border bg-muted/30 overflow-hidden"
                >
                  {/* Column header */}
                  <div className={cn("flex items-center gap-2 rounded-t-xl px-3 py-2.5 shrink-0", column.bgColor)}>
                    <span className={column.color}>{column.icon}</span>
                    <h3 className="flex-1 text-[13px] font-semibold tracking-[-0.005em] text-foreground">
                      {column.title}
                    </h3>
                    <Badge variant="secondary" className="text-[11px] font-semibold">
                      {columnAppointments.length}
                    </Badge>
                  </div>
                  
                  {/* Calendar-style time grid - independently scrollable */}
                  <div className="flex-1 overflow-y-auto min-h-0">
                    <div className="relative flex" style={{ height: totalHeight }}>
                      {/* Time labels - every 30 minutes */}
                      <div className="w-14 shrink-0 border-r border-border/50 bg-card/50">
                        {TIME_SLOTS.map((slot, idx) => {
                          const count = slotCounts.get(idx) || 0
                          const slotHeight = getSlotHeight(count)
                          const hasBooking = count > 0
                          const displayHour = slot.hour > 12 ? slot.hour - 12 : slot.hour
                          const timeLabel = `${displayHour}:${slot.minutes.toString().padStart(2, "0")}`
                          
                          return (
                            <div
                              key={idx}
                              className="relative flex items-start justify-end pr-2 pt-1"
                              style={{ height: slotHeight }}
                            >
                              <span className={cn(
                                "text-[10px]",
                                hasBooking 
                                  ? "font-bold text-foreground" 
                                  : "font-medium text-muted-foreground"
                              )}>
                                {timeLabel}
                              </span>
                            </div>
                          )
                        })}
                      </div>
                      
                      {/* Appointment area with time slots */}
                      <div className="relative flex-1">
                        {/* Time slot grid lines - striped for empty slots */}
                        {TIME_SLOTS.map((_, idx) => {
                          const count = slotCounts.get(idx) || 0
                          const hasAppointment = count > 0
                          const slotHeight = getSlotHeight(count)
                          return (
                            <div
                              key={idx}
                              className={cn(
                                "border-b border-border/30",
                                !hasAppointment && "bg-[repeating-linear-gradient(45deg,transparent,transparent_4px,rgba(0,0,0,0.03)_4px,rgba(0,0,0,0.03)_8px)]"
                              )}
                              style={{ height: slotHeight }}
                            />
                          )
                        })}
                        
                        {/* Appointments positioned absolutely */}
                        {groupedAppointments.map(({ appointment, column: col, totalColumns }, i) => {
                          const { hours, minutes } = parseTime(appointment.time)
                          const slotIndex = (hours - 8) * 2 + Math.floor(minutes / 30)
                          const slotTop = getSlotTop(slotIndex)
                          
                          // Calculate card height and position - same height for all cards
                          const cardHeight = ROW_HEIGHT_BOOKING - 4
                          const cardTop = slotTop + (col * ROW_HEIGHT_BOOKING) + 2
                          
                          const colors = getAppointmentColor(i, appointment.triageCategory)
                          const age = calculateAge(appointment.patient.dateOfBirth)
                          const gender = formatGender(appointment.patient.gender)
                          const patientName = `${appointment.patient.firstName} ${appointment.patient.lastName}`
                          
                          return (
                            <button
                              key={appointment.id}
                              onClick={() => onPatientSelect?.(appointment)}
                              style={{
                                top: cardTop,
                                height: cardHeight,
                                width: `calc(100% - 6px)`,
                                left: 3,
                              }}
                              className={cn(
                                "absolute rounded-lg border-l-4 p-2 text-left transition-all hover:shadow-lg",
                                "border border-border/60 shadow-sm",
                                colors.border,
                                colors.bg
                              )}
                            >
                              <div className="flex items-center h-full gap-3">
                                <Avatar className="h-12 w-12 shrink-0 border-2 border-background shadow-md">
                                  <AvatarImage src={appointment.patient.profileImage} />
                                  <AvatarFallback className="bg-primary text-primary-foreground font-semibold text-sm">
                                    {appointment.patient.firstName[0]}{appointment.patient.lastName[0]}
                                  </AvatarFallback>
                                </Avatar>
                                
                                <div className="flex-1 min-w-0 overflow-hidden">
                                  <p className="text-[13px] font-semibold text-foreground truncate leading-tight">
                                    {patientName}
                                  </p>
                                  <p className="text-[11px] text-muted-foreground">
                                    {gender}, {age} yrs
                                  </p>
                                </div>
                                
                                {/* Time aligned to right - same font size as header */}
                                <div className="shrink-0 text-right">
                                  <p className="text-[13px] font-semibold text-foreground">
                                    {appointment.time}
                                  </p>
                                </div>
                              </div>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )
            }
            
            // Other columns use compact card-based layout
            return (
              <div
                key={column.id}
                className="flex min-h-0 min-w-0 flex-col rounded-xl border border-border bg-muted/30 overflow-hidden"
              >
                {/* Column header */}
                <div className={cn("flex items-center gap-2 rounded-t-xl px-3 py-2.5 shrink-0", column.bgColor)}>
                  <span className={column.color}>{column.icon}</span>
                  <h3 className="flex-1 text-[13px] font-semibold tracking-[-0.005em] text-foreground">
                    {column.title}
                  </h3>
                  <Badge variant="secondary" className="text-[11px] font-semibold">
                    {columnAppointments.length}
                  </Badge>
                </div>
                
                {/* Column content - independently scrollable */}
                <div className="flex-1 overflow-y-auto min-h-0 p-2">
                  <div className="space-y-2">
                    {columnAppointments.map((appointment) => {
                      const age = calculateAge(appointment.patient.dateOfBirth)
                      const gender = formatGender(appointment.patient.gender)
                      const isUrgent = appointment.triageCategory === "urgent"
                      
                      return (
                        <div
                          key={appointment.id}
                          className={cn(
                            "rounded-lg border bg-card shadow-sm transition-all hover:shadow-md p-2.5",
                            isUrgent ? "border-destructive/50 bg-destructive/5" : "border-border"
                          )}
                        >
                          {/* Compact patient info */}
                          <div className="flex items-center gap-2.5">
                            <Avatar className="h-10 w-10 shrink-0 border-2 border-background shadow-sm">
                              <AvatarImage src={appointment.patient.profileImage} />
                              <AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
                                {appointment.patient.firstName[0]}
                                {appointment.patient.lastName[0]}
                              </AvatarFallback>
                            </Avatar>
                            
                            <div className="flex-1 min-w-0">
                              <h4 className="text-[13px] font-semibold text-foreground truncate">
                                {appointment.patient.firstName} {appointment.patient.lastName}
                              </h4>
                              <p className="text-[11px] text-muted-foreground">
                                {gender}, {age} yrs
                              </p>
                            </div>
                            
                            {/* Action buttons */}
                            <div className="flex items-center gap-1 shrink-0">
                              {/* View details icon button */}
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                                onClick={() => onPatientSelect?.(appointment)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              
                              {/* Checkout button only for payment column */}
                              {column.id === "payment" && (
                                <Button
                                  size="sm"
                                  className="h-7 px-2.5 text-[11px] font-medium bg-success text-success-foreground hover:bg-success/90"
                                  onClick={() => moveToStatus(appointment, "completed")}
                                >
                                  Checkout
                                </Button>
                              )}
                            </div>
                          </div>
                          
                          
                        </div>
                      )
                    })}
                    
                    {columnAppointments.length === 0 && (
                      <div className="flex flex-col items-center justify-center py-8 text-center">
                        <div className="rounded-full bg-muted p-3">
                          <User className="h-5 w-5 text-muted-foreground" />
                        </div>
                        <p className="mt-2 text-[13px] font-medium text-muted-foreground">
                          No patients
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
    </div>
  )
}
