"use client"

import { useState, useMemo, useEffect } from "react"
import {
  ChevronLeft,
  ChevronRight,
  Clock,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"
import type { Appointment, Task } from "@/lib/types"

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

// Format gender for display
function formatGender(gender: string | undefined): string {
  if (!gender) return "U"
  const g = gender.toLowerCase()
  return g === "male" ? "Male" : g === "female" ? "Female" : "Other"
}

// Format time range (e.g., "9:00 - 9:30")
function formatTimeRange(startTime: string, durationMinutes: number = 60): string {
  const { hours, minutes } = parseTime(startTime)
  const startStr = `${hours > 12 ? hours - 12 : hours}:${minutes.toString().padStart(2, "0")}`
  
  const endTotalMinutes = hours * 60 + minutes + durationMinutes
  const endHours = Math.floor(endTotalMinutes / 60)
  const endMinutes = endTotalMinutes % 60
  const endStr = `${endHours > 12 ? endHours - 12 : endHours}:${endMinutes.toString().padStart(2, "0")}`
  
  return `${startStr} - ${endStr}`
}

type CalendarView = "day" | "week" | "month"

interface AppointmentCalendarProps {
  appointments?: Appointment[]
  tasks?: Task[]
  mode: "appointments" | "tasks"
  onDateSelect?: (date: Date) => void
  onItemSelect?: (item: Appointment | Task) => void
}

// 30-minute time slots from 8 AM to 7 PM (24 slots)
const TIME_SLOTS = Array.from({ length: 24 }, (_, i) => {
  const hour = Math.floor(i / 2) + 8
  const minutes = (i % 2) * 30
  return { hour, minutes, label: `${hour > 12 ? hour - 12 : hour}:${minutes.toString().padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}` }
})

const HOURS = Array.from({ length: 12 }, (_, i) => i + 8) // 8 AM to 7 PM for labels
const DAYS_SHORT = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
]

const ROW_HEIGHT = 48 // Height of each 30-minute slot

// Color schemes for different appointment types
const APPOINTMENT_COLORS = [
  { border: "border-l-[#1DA871]", bg: "bg-[#1DA871]/10" }, // Green - Consultation
  { border: "border-l-[#FFD971]", bg: "bg-[#FFD971]/20" }, // Yellow - Operation
  { border: "border-l-[#A855F7]", bg: "bg-[#A855F7]/10" }, // Purple - Lab Analysis
  { border: "border-l-[#155DFC]", bg: "bg-[#155DFC]/10" }, // Blue - Routine
  { border: "border-l-[#FC6D3B]", bg: "bg-[#FC6D3B]/10" }, // Orange - Urgent
]

function getAppointmentColor(index: number, triageCategory?: string) {
  if (triageCategory === "urgent") return APPOINTMENT_COLORS[4]
  if (triageCategory === "routine") return APPOINTMENT_COLORS[3]
  if (triageCategory === "follow-up") return APPOINTMENT_COLORS[2]
  return APPOINTMENT_COLORS[index % APPOINTMENT_COLORS.length]
}

function getTaskColor(type: string) {
  switch (type) {
    case "confirmation": return APPOINTMENT_COLORS[0]
    case "follow-up": return APPOINTMENT_COLORS[2]
    case "symptom-check": return APPOINTMENT_COLORS[4]
    default: return APPOINTMENT_COLORS[3]
  }
}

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

function formatDate(date: Date): string {
  return date.toISOString().split("T")[0]
}

function isSameDay(date1: Date, date2: Date): boolean {
  return formatDate(date1) === formatDate(date2)
}

function getWeekDates(date: Date): Date[] {
  const day = date.getDay()
  const diff = date.getDate() - day
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(date)
    d.setDate(diff + i)
    return d
  })
}

function getMonthDates(date: Date): Date[] {
  const year = date.getFullYear()
  const month = date.getMonth()
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const startPadding = firstDay.getDay()
  const dates: Date[] = []
  
  for (let i = startPadding - 1; i >= 0; i--) {
    const d = new Date(year, month, -i)
    dates.push(d)
  }
  
  for (let i = 1; i <= lastDay.getDate(); i++) {
    dates.push(new Date(year, month, i))
  }
  
  const remaining = 42 - dates.length
  for (let i = 1; i <= remaining; i++) {
    dates.push(new Date(year, month + 1, i))
  }
  
  return dates
}

// Calculate top position and height for an appointment based on time
function getAppointmentPosition(time: string, durationMinutes: number = 60) {
  const { hours, minutes } = parseTime(time)
  // Calculate minutes from 8 AM
  const startMinutes = (hours - 8) * 60 + minutes
  // Each 30-minute slot is ROW_HEIGHT pixels
  const top = (startMinutes / 30) * ROW_HEIGHT
  const height = (durationMinutes / 30) * ROW_HEIGHT
  return { top, height: Math.max(height, ROW_HEIGHT - 4) }
}

// Group overlapping appointments for side-by-side display
function groupOverlappingAppointments(appointments: Appointment[]): { appointment: Appointment; column: number; totalColumns: number }[] {
  if (appointments.length === 0) return []
  
  // Sort by start time
  const sorted = [...appointments].sort((a, b) => {
    const timeA = parseTime(a.time)
    const timeB = parseTime(b.time)
    return (timeA.hours * 60 + timeA.minutes) - (timeB.hours * 60 + timeB.minutes)
  })
  
  const result: { appointment: Appointment; column: number; totalColumns: number }[] = []
  const groups: Appointment[][] = []
  
  sorted.forEach((apt) => {
    const aptStart = parseTime(apt.time)
    const aptStartMinutes = aptStart.hours * 60 + aptStart.minutes
    const aptEndMinutes = aptStartMinutes + 60 // Assume 1 hour duration
    
    // Find a group this appointment overlaps with
    let addedToGroup = false
    for (const group of groups) {
      const lastInGroup = group[group.length - 1]
      const lastStart = parseTime(lastInGroup.time)
      const lastStartMinutes = lastStart.hours * 60 + lastStart.minutes
      const lastEndMinutes = lastStartMinutes + 60
      
      // Check if overlaps
      if (aptStartMinutes < lastEndMinutes && aptEndMinutes > lastStartMinutes) {
        group.push(apt)
        addedToGroup = true
        break
      }
    }
    
    if (!addedToGroup) {
      groups.push([apt])
    }
  })
  
  // Assign columns within each group
  groups.forEach((group) => {
    group.forEach((apt, idx) => {
      result.push({
        appointment: apt,
        column: idx,
        totalColumns: group.length,
      })
    })
  })
  
  return result
}

export function AppointmentCalendar({
  appointments = [],
  tasks = [],
  mode,
  onDateSelect,
  onItemSelect,
}: AppointmentCalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [view, setView] = useState<CalendarView>("week")
  const [currentTime, setCurrentTime] = useState(new Date())

  // Update current time every minute
  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 60000)
    return () => clearInterval(interval)
  }, [])

  const weekDates = useMemo(() => getWeekDates(currentDate), [currentDate])
  const monthDates = useMemo(() => getMonthDates(currentDate), [currentDate])

  const navigatePrev = () => {
    const newDate = new Date(currentDate)
    if (view === "day") newDate.setDate(newDate.getDate() - 1)
    else if (view === "week") newDate.setDate(newDate.getDate() - 7)
    else newDate.setMonth(newDate.getMonth() - 1)
    setCurrentDate(newDate)
  }

  const navigateNext = () => {
    const newDate = new Date(currentDate)
    if (view === "day") newDate.setDate(newDate.getDate() + 1)
    else if (view === "week") newDate.setDate(newDate.getDate() + 7)
    else newDate.setMonth(newDate.getMonth() + 1)
    setCurrentDate(newDate)
  }

  const goToToday = () => {
    setCurrentDate(new Date())
    setSelectedDate(new Date())
  }

  const handleDateClick = (date: Date) => {
    setSelectedDate(date)
    onDateSelect?.(date)
    if (view === "month") {
      setCurrentDate(date)
      setView("week")
    }
  }

  const getAppointmentsForDate = (date: Date) => {
    return appointments.filter((apt) => apt.date === formatDate(date))
  }

  const getTasksForDate = (date: Date) => {
    return tasks.filter((task) => task.dueDate === formatDate(date))
  }

  // Current time indicator position
  const currentTimePosition = useMemo(() => {
    const hours = currentTime.getHours()
    const minutes = currentTime.getMinutes()
    if (hours < 8 || hours >= 20) return null
    const fromEight = (hours - 8) * 60 + minutes
    return (fromEight / 30) * ROW_HEIGHT
  }, [currentTime])

  const currentTimeString = currentTime.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })

  // Appointment Card Component for Day view (bigger avatar, more space)
  const DayAppointmentCard = ({
    appointment,
    index,
    style,
    widthPercent = 100,
    leftPercent = 0,
    totalColumns = 1,
  }: {
    appointment: Appointment
    index: number
    style: { top: number; height: number }
    widthPercent?: number
    leftPercent?: number
    totalColumns?: number
  }) => {
    const colors = getAppointmentColor(index, appointment.triageCategory)
    const patientName = `${appointment.patient.firstName} ${appointment.patient.lastName}`
    const age = calculateAge(appointment.patient.dateOfBirth)
    const gender = formatGender(appointment.patient.gender)
    const timeRange = formatTimeRange(appointment.time, 60)

    return (
      <button
        onClick={() => onItemSelect?.(appointment)}
        style={{
          top: style.top,
          height: style.height,
          width: `calc(${widthPercent}% - 8px)`,
          left: `calc(${leftPercent}% + 4px)`,
        }}
        className={cn(
          "absolute rounded-xl border-l-4 px-3 py-2.5 text-left transition-all hover:shadow-lg",
          "border border-border/50 shadow-sm",
          colors.border,
          colors.bg
        )}
      >
        <div className="flex items-start gap-4">
          {/* Extra Large Avatar for Day view */}
          <Avatar className="h-16 w-16 shrink-0 border-2 border-background shadow-md">
            <AvatarImage src={appointment.patient.profileImage} />
            <AvatarFallback className="bg-primary text-primary-foreground text-lg font-semibold">
              {appointment.patient.firstName[0]}{appointment.patient.lastName[0]}
            </AvatarFallback>
          </Avatar>
          
          <div className="flex-1 min-w-0">
            {/* Patient name with Gender, Age */}
            <p className="text-[15px] font-semibold text-foreground leading-tight">
              {patientName} <span className="font-normal text-muted-foreground">({gender}, {age})</span>
            </p>
            
            {/* Time range */}
            <p className="text-[13px] font-medium text-primary mt-1">
              {timeRange}
            </p>
            
            {/* Reason for visit */}
            <p className="text-[13px] text-foreground/80 mt-1.5 line-clamp-2">
              {appointment.reason}
            </p>
          </div>
        </div>
        
        {/* Hidden doctor info for future use */}
        <span className="hidden">{appointment.doctor}</span>
      </button>
    )
  }

  // Appointment Card Component for Week view (responsive based on overlap count)
  const WeekAppointmentCard = ({
    appointment,
    index,
    style,
    widthPercent = 100,
    leftPercent = 0,
    totalColumns = 1,
  }: {
    appointment: Appointment
    index: number
    style: { top: number; height: number }
    widthPercent?: number
    leftPercent?: number
    totalColumns?: number
  }) => {
    const colors = getAppointmentColor(index, appointment.triageCategory)
    const patientName = `${appointment.patient.firstName} ${appointment.patient.lastName}`
    const age = calculateAge(appointment.patient.dateOfBirth)
    const gender = formatGender(appointment.patient.gender)
    const timeRange = formatTimeRange(appointment.time, 60)
    
    // Responsive layout based on number of overlapping appointments
    const isVeryCompact = totalColumns > 2 // More than 2 overlapping: show only name + avatar
    const isCompact = totalColumns === 2 // 2 overlapping: hide reason, stack vertically

    return (
      <button
        onClick={() => onItemSelect?.(appointment)}
        style={{
          top: style.top,
          height: style.height,
          width: `calc(${widthPercent}% - 6px)`,
          left: `calc(${leftPercent}% + 3px)`,
        }}
        className={cn(
          "absolute rounded-lg border-l-4 p-2 text-left transition-all hover:shadow-lg",
          "border border-border/60 shadow-sm",
          colors.border,
          colors.bg
        )}
      >
        {isVeryCompact ? (
          // Very compact: avatar + name only (more than 2 overlapping)
          <div className="flex flex-col items-center gap-1.5 h-full justify-center">
            <Avatar className="h-10 w-10 shrink-0 border-2 border-background shadow-sm">
              <AvatarImage src={appointment.patient.profileImage} />
              <AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
                {appointment.patient.firstName[0]}{appointment.patient.lastName[0]}
              </AvatarFallback>
            </Avatar>
            <p className="text-[11px] font-semibold text-foreground text-center leading-tight line-clamp-2">
              {appointment.patient.firstName}
            </p>
          </div>
        ) : isCompact ? (
          // Compact: avatar on left, info stacked vertically, no reason (2 overlapping)
          <div className="flex items-start gap-2">
            <Avatar className="h-10 w-10 shrink-0 border-2 border-background shadow-sm">
              <AvatarImage src={appointment.patient.profileImage} />
              <AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
                {appointment.patient.firstName[0]}{appointment.patient.lastName[0]}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0 overflow-hidden">
              <p className="text-[12px] font-semibold text-foreground truncate leading-tight">
                {patientName}
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {gender}, {age}
              </p>
              <p className="text-[11px] font-medium text-primary mt-0.5">
                {timeRange}
              </p>
            </div>
          </div>
        ) : (
          // Full layout: single appointment in slot
          <div className="flex items-start gap-2.5">
            <Avatar className="h-11 w-11 shrink-0 border-2 border-background shadow-sm">
              <AvatarImage src={appointment.patient.profileImage} />
              <AvatarFallback className="bg-primary text-primary-foreground text-sm font-semibold">
                {appointment.patient.firstName[0]}{appointment.patient.lastName[0]}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0 overflow-hidden">
              <p className="text-[13px] font-semibold text-foreground truncate leading-tight">
                {patientName} <span className="font-normal text-muted-foreground text-[11px]">({gender}, {age})</span>
              </p>
              <p className="text-[11px] font-medium text-primary mt-0.5">
                {timeRange}
              </p>
              <p className="text-[11px] text-foreground/80 mt-0.5 truncate">
                {appointment.reason}
              </p>
            </div>
          </div>
        )}
        
        {/* Hidden doctor info for future use */}
        <span className="hidden">{appointment.doctor}</span>
      </button>
    )
  }

  // Task Card Component
  const TaskCard = ({
    task,
    style,
    widthPercent = 100,
    leftPercent = 0,
  }: {
    task: Task
    style: { top: number; height: number }
    widthPercent?: number
    leftPercent?: number
  }) => {
    const colors = getTaskColor(task.type)
    const age = calculateAge(task.patient.dateOfBirth)
    const gender = formatGender(task.patient.gender)
    const patientName = `${task.patient.firstName} ${task.patient.lastName}`

    return (
      <button
        onClick={() => onItemSelect?.(task)}
        style={{
          top: style.top,
          height: style.height,
          width: `calc(${widthPercent}% - 6px)`,
          left: `calc(${leftPercent}% + 3px)`,
        }}
        className={cn(
          "absolute rounded-lg border-l-4 p-2 text-left transition-all hover:shadow-lg",
          "border border-border/60 shadow-sm",
          colors.border,
          colors.bg
        )}
      >
        <div className="flex items-start gap-2.5">
          <Avatar className="h-11 w-11 shrink-0 border-2 border-background shadow-sm">
            <AvatarImage src={task.patient.profileImage} />
            <AvatarFallback className="bg-primary text-primary-foreground text-sm font-semibold">
              {task.patient.firstName[0]}{task.patient.lastName[0]}
            </AvatarFallback>
          </Avatar>
          
          <div className="flex-1 min-w-0 overflow-hidden">
            <p className="text-[13px] font-semibold text-foreground truncate leading-tight">
              {patientName} <span className="font-normal text-muted-foreground text-[11px]">({gender}, {age})</span>
            </p>
            <p className="text-[11px] font-medium text-foreground/80 mt-0.5 truncate capitalize">
              {task.type.replace("-", " ")}
            </p>
          </div>
        </div>
      </button>
    )
  }

  // Render time grid rows (shared between day and week views)
  const renderTimeRows = () => (
    <>
      {TIME_SLOTS.map((slot, idx) => (
        <div
          key={idx}
          className="border-b border-border/30"
          style={{ height: ROW_HEIGHT }}
        />
      ))}
    </>
  )

  // Render time labels column
  const renderTimeLabels = (showFullFormat: boolean = false) => (
    <div className="w-16 shrink-0 border-r border-border bg-card">
      {HOURS.map((hour, idx) => (
        <div
          key={hour}
          className="relative flex items-center justify-end pr-3"
          style={{ height: ROW_HEIGHT * 2 }} // 2 slots per hour
        >
          <span className="text-[12px] font-medium text-muted-foreground">
            {showFullFormat
              ? `${hour > 12 ? hour - 12 : hour}:00 ${hour >= 12 ? "PM" : "AM"}`
              : `${hour > 12 ? hour - 12 : hour}:00`
            }
          </span>
        </div>
      ))}
    </div>
  )

  const renderWeekView = () => {
    // Calculate dynamic column widths based on booking counts
    const bookingCounts = weekDates.map((date) => {
      const dayAppointments = mode === "appointments" ? getAppointmentsForDate(date) : []
      const dayTasks = mode === "tasks" ? getTasksForDate(date) : []
      return dayAppointments.length + dayTasks.length
    })
    
    // Calculate flex values: min 1 for empty days, more for days with bookings
    const maxBookings = Math.max(...bookingCounts, 1)
    const flexValues = bookingCounts.map((count) => {
      if (count === 0) return 1 // Minimum width for empty days
      // Scale from 1.5 to 3 based on relative booking count
      return 1.5 + (count / maxBookings) * 1.5
    })
    
    return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-card" style={{ height: "calc(100vh - 220px)" }}>
      {/* Week header */}
      <div className="flex shrink-0 border-b border-border">
        <div className="flex w-16 shrink-0 items-center justify-center border-r border-border py-3">
          <Clock className="h-4 w-4 text-muted-foreground" />
        </div>
        {weekDates.map((date, dateIndex) => {
          const isToday = isSameDay(date, new Date())
          const bookingCount = bookingCounts[dateIndex]
          return (
            <button
              key={date.toISOString()}
              onClick={() => handleDateClick(date)}
              style={{ flex: flexValues[dateIndex] }}
              className={cn(
                "border-r border-border py-3 text-center transition-colors hover:bg-muted/50 last:border-r-0",
                isSameDay(date, selectedDate) && "bg-muted/30"
              )}
            >
              <div className={cn(
                "text-[22px] font-semibold tracking-[-0.01em]",
                isToday ? "text-primary" : "text-foreground"
              )}>
                {date.getDate()}
              </div>
              <div className={cn(
                "text-[12px]",
                isToday ? "text-primary font-medium" : "text-muted-foreground"
              )}>
                {DAYS_SHORT[date.getDay()]}
              </div>
              {/* Booking count indicator */}
              {bookingCount > 0 && (
                <div className="mt-1 text-[10px] font-medium text-muted-foreground">
                  {bookingCount} {bookingCount === 1 ? "appt" : "appts"}
                </div>
              )}
            </button>
          )
        })}
      </div>

      {/* Time grid */}
      <div className="flex-1 overflow-y-auto">
        <div className="relative flex" style={{ height: TIME_SLOTS.length * ROW_HEIGHT }}>
          {/* Time labels column */}
          {renderTimeLabels(false)}

          {/* Days columns */}
          {weekDates.map((date, dateIndex) => {
            const dayAppointments = mode === "appointments" 
              ? getAppointmentsForDate(date) 
              : []
            const dayTasks = mode === "tasks" 
              ? getTasksForDate(date) 
              : []
            const isToday = isSameDay(date, new Date())
            const groupedAppointments = groupOverlappingAppointments(dayAppointments)

            return (
              <div
                key={date.toISOString()}
                style={{ flex: flexValues[dateIndex] }}
                className="relative border-r border-border/50 last:border-r-0"
              >
                {/* Hour grid lines */}
                {renderTimeRows()}

                {/* Current time indicator */}
                {isToday && currentTimePosition !== null && (
                  <div
                    className="absolute left-0 right-0 z-20 flex items-center"
                    style={{ top: currentTimePosition }}
                  >
                    <div className="h-2.5 w-2.5 -ml-1 rounded-full bg-primary" />
                    <div className="h-0.5 flex-1 bg-primary" />
                  </div>
                )}

                {/* Appointments */}
                {groupedAppointments.map(({ appointment, column, totalColumns }, i) => {
                  const style = getAppointmentPosition(appointment.time, 60)
                  const widthPercent = 100 / totalColumns
                  const leftPercent = column * widthPercent
                  return (
                    <WeekAppointmentCard
                      key={appointment.id}
                      appointment={appointment}
                      index={i}
                      style={style}
                      widthPercent={widthPercent}
                      leftPercent={leftPercent}
                      totalColumns={totalColumns}
                    />
                  )
                })}

                {/* Tasks */}
                {dayTasks.map((task, i) => {
                  const style = getAppointmentPosition("9:00 AM", 60)
                  return (
                    <TaskCard
                      key={task.id}
                      task={task}
                      style={style}
                      widthPercent={100}
                      leftPercent={0}
                    />
                  )
                })}
              </div>
            )
          })}

          {/* Current time label */}
          {isSameDay(currentDate, new Date()) && currentTimePosition !== null && (
            <div
              className="absolute left-1 z-30 rounded bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground"
              style={{ top: currentTimePosition - 10 }}
            >
              {currentTimeString}
            </div>
          )}
        </div>
      </div>
    </div>
  )}

  const renderDayView = () => {
    const dayAppointments = mode === "appointments" 
      ? getAppointmentsForDate(currentDate) 
      : []
    const dayTasks = mode === "tasks" 
      ? getTasksForDate(currentDate) 
      : []
    const isToday = isSameDay(currentDate, new Date())
    const groupedAppointments = groupOverlappingAppointments(dayAppointments)

    return (
      <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-card" style={{ height: "calc(100vh - 220px)" }}>
        {/* Day header */}
        <div className="flex shrink-0 items-center justify-center border-b border-border py-4">
          <div className="text-center">
            <div className={cn(
              "text-[28px] font-semibold tracking-[-0.02em]",
              isToday ? "text-primary" : "text-foreground"
            )}>
              {currentDate.getDate()}
            </div>
            <div className={cn(
              "text-[13px]",
              isToday ? "text-primary font-medium" : "text-muted-foreground"
            )}>
              {currentDate.toLocaleDateString("en-US", { weekday: "long", month: "long" })}
            </div>
          </div>
        </div>

        {/* Time grid */}
        <div className="flex-1 overflow-y-auto">
          <div className="relative flex" style={{ height: TIME_SLOTS.length * ROW_HEIGHT }}>
            {/* Time labels */}
            {renderTimeLabels(true)}

            {/* Day column */}
            <div className="relative flex-1">
              {renderTimeRows()}

              {/* Current time indicator */}
              {isToday && currentTimePosition !== null && (
                <>
                  <div
                    className="absolute left-0 right-0 z-20 flex items-center"
                    style={{ top: currentTimePosition }}
                  >
                    <div className="h-2.5 w-2.5 -ml-1 rounded-full bg-primary" />
                    <div className="h-0.5 flex-1 bg-primary" />
                  </div>
                  <div
                    className="absolute left-1 z-30 rounded bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground"
                    style={{ top: currentTimePosition - 10 }}
                  >
                    {currentTimeString}
                  </div>
                </>
              )}

              {/* Appointments */}
              {groupedAppointments.map(({ appointment, column, totalColumns }, i) => {
                const style = getAppointmentPosition(appointment.time, 60)
                const widthPercent = 100 / totalColumns
                const leftPercent = column * widthPercent
                return (
                  <DayAppointmentCard
                    key={appointment.id}
                    appointment={appointment}
                    index={i}
                    style={style}
                    widthPercent={widthPercent}
                    leftPercent={leftPercent}
                    totalColumns={totalColumns}
                  />
                )
              })}

              {/* Tasks */}
              {dayTasks.map((task, i) => {
                const style = getAppointmentPosition("9:00 AM", 60)
                return <TaskCard key={task.id} task={task} style={style} />
              })}
            </div>
          </div>
        </div>
      </div>
    )
  }

  const renderMonthView = () => (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card">
      {/* Days header */}
      <div className="grid shrink-0 grid-cols-7 border-b border-border">
        {DAYS_SHORT.map((day) => (
          <div key={day} className="py-2.5 text-center text-[12px] font-medium text-muted-foreground">
            {day.slice(0, 3)}
          </div>
        ))}
      </div>
      
      {/* Calendar grid */}
      <div className="grid flex-1 grid-cols-7 grid-rows-6">
        {monthDates.map((date, i) => {
          const isCurrentMonth = date.getMonth() === currentDate.getMonth()
          const dayAppointments = mode === "appointments"
            ? getAppointmentsForDate(date)
            : getTasksForDate(date)
          const isToday = isSameDay(date, new Date())
          
          return (
            <button
              key={i}
              onClick={() => handleDateClick(date)}
              className={cn(
                "min-h-[80px] border-b border-r border-border/50 p-1.5 text-left transition-colors hover:bg-muted/50",
                !isCurrentMonth && "bg-muted/20",
                isSameDay(date, selectedDate) && "ring-2 ring-inset ring-primary/50"
              )}
            >
              <div className={cn(
                "mb-1 flex h-6 w-6 items-center justify-center rounded-full text-[13px] font-medium",
                isToday ? "bg-primary text-primary-foreground" : "",
                isCurrentMonth ? "text-foreground" : "text-muted-foreground"
              )}>
                {date.getDate()}
              </div>
              <div className="space-y-0.5">
                {dayAppointments.slice(0, 2).map((item, idx) => {
                  const colors = mode === "appointments"
                    ? getAppointmentColor(idx, (item as Appointment).triageCategory)
                    : getTaskColor((item as Task).type)
                  return (
                    <div
                      key={item.id}
                      className={cn(
                        "truncate rounded border-l-2 px-1 py-0.5 text-[10px]",
                        colors.border,
                        colors.bg
                      )}
                    >
                      {mode === "appointments"
                        ? `${(item as Appointment).time.replace(/\s*(AM|PM)/i, "")} ${(item as Appointment).patient.firstName}`
                        : (item as Task).patient.firstName
                      }
                    </div>
                  )
                })}
                {dayAppointments.length > 2 && (
                  <div className="text-[10px] text-muted-foreground pl-1">
                    +{dayAppointments.length - 2} more
                  </div>
                )}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )

  return (
    <div className="flex h-full w-full flex-col">
      {/* Calendar header */}
      <div className="mb-4 flex shrink-0 items-center justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={goToToday}
            className="h-8 text-[13px] font-medium"
          >
            Today
          </Button>
          <div className="flex items-center">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={navigatePrev}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={navigateNext}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-foreground">
            {view === "month"
              ? `${MONTHS[currentDate.getMonth()]} ${currentDate.getFullYear()}`
              : currentDate.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
          </h2>
        </div>
        
        <div className="flex items-center rounded-lg bg-muted p-0.5">
          <button
            onClick={() => setView("day")}
            className={cn(
              "rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors",
              view === "day"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Day
          </button>
          <button
            onClick={() => setView("week")}
            className={cn(
              "rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors",
              view === "week"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Week
          </button>
          <button
            onClick={() => setView("month")}
            className={cn(
              "rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors",
              view === "month"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Month
          </button>
        </div>
      </div>

      {/* Calendar content */}
      <div className="flex-1 overflow-hidden">
        {view === "day" && renderDayView()}
        {view === "week" && renderWeekView()}
        {view === "month" && renderMonthView()}
      </div>
    </div>
  )
}
