"use client"

import { useState } from "react"
import { Clock, AlertCircle, CheckCircle2, User, MoreVertical, ScanFace } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import { useWorkspace } from "./workspace-context"
import { CheckInDialog } from "./checkin-dialog"
import type { Appointment, PatientStatus } from "@/lib/types"

const statusConfig: Record<PatientStatus, { label: string; color: string; icon: React.ReactNode }> = {
  booked: { label: "Booked", color: "bg-primary/20 text-primary", icon: <Clock className="h-3 w-3" /> },
  waiting: { label: "Waiting", color: "bg-warning/20 text-warning-foreground", icon: <User className="h-3 w-3" /> },
  examining: { label: "Examining", color: "bg-accent/20 text-accent", icon: <User className="h-3 w-3" /> },
  payment: { label: "Payment", color: "bg-chart-3/20 text-chart-3", icon: <User className="h-3 w-3" /> },
  completed: { label: "Completed", color: "bg-success/20 text-success", icon: <CheckCircle2 className="h-3 w-3" /> },
  "no-show": { label: "No Show", color: "bg-destructive/20 text-destructive", icon: <AlertCircle className="h-3 w-3" /> },
}

const triageBadgeColors = {
  urgent: "bg-destructive/20 text-destructive border-destructive/30",
  standard: "bg-primary/20 text-primary border-primary/30",
  routine: "bg-muted text-muted-foreground border-border",
  "follow-up": "bg-accent/20 text-accent border-accent/30",
}

export function AppointmentsList() {
  const { appointments, setAppointments } = useWorkspace()
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null)
  const [checkInOpen, setCheckInOpen] = useState(false)

  const bookedAppointments = appointments.filter((a) => a.status === "booked")
  const waitingAppointments = appointments.filter((a) => a.status === "waiting")
  const examiningAppointments = appointments.filter((a) => a.status === "examining")

  const handleCheckIn = (appointment: Appointment) => {
    setSelectedAppointment(appointment)
    setCheckInOpen(true)
  }

  const handleStatusChange = (appointmentId: string, newStatus: PatientStatus) => {
    setAppointments(
      appointments.map((apt) =>
        apt.id === appointmentId ? { ...apt, status: newStatus } : apt
      )
    )
  }

  const AppointmentCard = ({ appointment }: { appointment: Appointment }) => {
    const status = statusConfig[appointment.status]
    
    return (
      <div className="flex items-center gap-4 rounded-lg border border-border bg-card p-4 transition-colors hover:bg-muted/50">
        <Avatar className="h-12 w-12">
          <AvatarImage src={appointment.patient.profileImage} />
          <AvatarFallback className="bg-primary/10 text-primary">
            {appointment.patient.firstName[0]}
            {appointment.patient.lastName[0]}
          </AvatarFallback>
        </Avatar>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium text-foreground">
              {appointment.patient.firstName} {appointment.patient.lastName}
            </span>
            {appointment.patient.hasFaceData && (
              <ScanFace className="h-4 w-4 text-accent" />
            )}
            {appointment.type === "walk-in" && (
              <Badge variant="outline" className="text-xs">Walk-in</Badge>
            )}
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>{appointment.time}</span>
            <span>•</span>
            <span>{appointment.doctor}</span>
          </div>
          <p className="mt-1 truncate text-sm text-muted-foreground">
            {appointment.reason}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="outline" className={triageBadgeColors[appointment.triageCategory]}>
            {appointment.triageCategory}
          </Badge>
          <div className={`flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium ${status.color}`}>
            {status.icon}
            {status.label}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {appointment.status === "booked" && (
            <Button size="sm" onClick={() => handleCheckIn(appointment)}>
              Check-in
            </Button>
          )}
          {appointment.status === "waiting" && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleStatusChange(appointment.id, "examining")}
            >
              Start Visit
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleCheckIn(appointment)}>
                View Details
              </DropdownMenuItem>
              {appointment.status !== "completed" && (
                <DropdownMenuItem onClick={() => handleStatusChange(appointment.id, "completed")}>
                  Mark Complete
                </DropdownMenuItem>
              )}
              {appointment.status === "booked" && (
                <DropdownMenuItem 
                  className="text-destructive"
                  onClick={() => handleStatusChange(appointment.id, "no-show")}
                >
                  Mark as No Show
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    )
  }

  return (
    <>
      <Tabs defaultValue="all" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="all">
            All Today
            <Badge variant="secondary" className="ml-2">
              {appointments.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="booked">
            Booked
            <Badge variant="secondary" className="ml-2">
              {bookedAppointments.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="waiting">
            Waiting Room
            <Badge variant="secondary" className="ml-2">
              {waitingAppointments.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="examining">
            Examining
            <Badge variant="secondary" className="ml-2">
              {examiningAppointments.length}
            </Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-3">
          {appointments.map((appointment) => (
            <AppointmentCard key={appointment.id} appointment={appointment} />
          ))}
        </TabsContent>

        <TabsContent value="booked" className="space-y-3">
          {bookedAppointments.length > 0 ? (
            bookedAppointments.map((appointment) => (
              <AppointmentCard key={appointment.id} appointment={appointment} />
            ))
          ) : (
            <div className="py-12 text-center text-muted-foreground">
              No booked appointments
            </div>
          )}
        </TabsContent>

        <TabsContent value="waiting" className="space-y-3">
          {waitingAppointments.length > 0 ? (
            waitingAppointments.map((appointment) => (
              <AppointmentCard key={appointment.id} appointment={appointment} />
            ))
          ) : (
            <div className="py-12 text-center text-muted-foreground">
              No patients in waiting room
            </div>
          )}
        </TabsContent>

        <TabsContent value="examining" className="space-y-3">
          {examiningAppointments.length > 0 ? (
            examiningAppointments.map((appointment) => (
              <AppointmentCard key={appointment.id} appointment={appointment} />
            ))
          ) : (
            <div className="py-12 text-center text-muted-foreground">
              No patients being examined
            </div>
          )}
        </TabsContent>
      </Tabs>

      <CheckInDialog
        open={checkInOpen}
        onOpenChange={setCheckInOpen}
        appointment={selectedAppointment}
      />
    </>
  )
}
