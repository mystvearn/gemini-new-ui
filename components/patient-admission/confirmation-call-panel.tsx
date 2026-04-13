"use client"

import { Phone, Calendar, X, Check, Clock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useState } from "react"
import { useWorkspace } from "./workspace-context"
import type { Task } from "@/lib/types"

interface ConfirmationCallPanelProps {
  task: Task
  onClose: () => void
}

export function ConfirmationCallPanel({ task, onClose }: ConfirmationCallPanelProps) {
  const { tasks, setTasks, appointments, setAppointments } = useWorkspace()
  const [notes, setNotes] = useState("")
  const [cancelReason, setCancelReason] = useState("")
  const [showCancelOptions, setShowCancelOptions] = useState(false)

  const handleConfirm = () => {
    // Update task status
    setTasks(
      tasks.map((t) =>
        t.id === task.id ? { ...t, status: "completed" } : t
      )
    )
    
    // Find and update the corresponding appointment
    const matchingAppointment = appointments.find(
      (apt) =>
        apt.patient.id === task.patient.id &&
        apt.doctor === task.details.doctor
    )
    
    if (matchingAppointment) {
      setAppointments(
        appointments.map((apt) =>
          apt.id === matchingAppointment.id
            ? { ...apt, notes: `Confirmed via call. ${notes}` }
            : apt
        )
      )
    }
    
    onClose()
  }

  const handleCancel = () => {
    if (!cancelReason) {
      setShowCancelOptions(true)
      return
    }
    
    setTasks(
      tasks.map((t) =>
        t.id === task.id ? { ...t, status: "completed" } : t
      )
    )
    
    onClose()
  }

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border p-4">
        <h2 className="text-lg font-semibold text-foreground">Confirmation Call</h2>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Patient Info */}
        <div className="border-b border-border p-4">
          <div className="flex items-center gap-4">
            <Avatar className="h-14 w-14">
              <AvatarImage src={task.patient.profileImage} />
              <AvatarFallback className="bg-primary/10 text-lg text-primary">
                {task.patient.firstName[0]}
                {task.patient.lastName[0]}
              </AvatarFallback>
            </Avatar>
            <div>
              <h3 className="font-semibold text-foreground">
                {task.patient.firstName} {task.patient.lastName}
              </h3>
              <p className="text-sm text-muted-foreground">{task.patient.phone}</p>
              <p className="text-sm text-muted-foreground">{task.patient.email}</p>
            </div>
          </div>
        </div>

        {/* Appointment Details */}
        <div className="border-b border-border p-4">
          <h4 className="mb-3 font-medium text-foreground">Appointment Details</h4>
          <div className="space-y-2 rounded-lg bg-muted/50 p-3">
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <span className="text-foreground">Tomorrow</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span className="text-foreground">with {task.details.doctor}</span>
            </div>
            <p className="text-sm text-muted-foreground">{task.details.visitReason}</p>
          </div>
        </div>

        {/* Call Script */}
        <div className="border-b border-border p-4">
          <h4 className="mb-3 font-medium text-foreground">Call Script</h4>
          <div className="space-y-3 rounded-lg border border-border bg-card p-4 text-sm">
            <p className="text-foreground">
              &quot;Hello, this is [Your Name] calling from MedClinic.&quot;
            </p>
            <p className="text-foreground">
              &quot;I&apos;m calling to confirm your appointment tomorrow with{" "}
              {task.details.doctor} for {task.details.visitReason?.toLowerCase()}.&quot;
            </p>
            <p className="text-foreground">
              &quot;Will you be able to make it?&quot;
            </p>
            <p className="text-muted-foreground italic">
              If yes: &quot;Great! Please arrive 10 minutes early.&quot;
            </p>
            <p className="text-muted-foreground italic">
              If no: &quot;I understand. Would you like to reschedule?&quot;
            </p>
          </div>
        </div>

        {/* Notes */}
        <div className="p-4">
          <div className="space-y-2">
            <Label>Call Notes</Label>
            <Textarea
              placeholder="Add any notes from the call..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>

          {showCancelOptions && (
            <div className="mt-4 space-y-2">
              <Label>Cancellation Reason</Label>
              <Select value={cancelReason} onValueChange={setCancelReason}>
                <SelectTrigger>
                  <SelectValue placeholder="Select reason" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="patient-request">Patient requested</SelectItem>
                  <SelectItem value="schedule-conflict">Schedule conflict</SelectItem>
                  <SelectItem value="no-answer">No answer</SelectItem>
                  <SelectItem value="reschedule">Wants to reschedule</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="border-t border-border p-4">
        <div className="flex gap-3">
          <Button
            variant="outline"
            className="flex-1"
            onClick={handleCancel}
          >
            <X className="mr-2 h-4 w-4" />
            {showCancelOptions ? "Confirm Cancel" : "Cancel/Reschedule"}
          </Button>
          <Button className="flex-1" onClick={handleConfirm}>
            <Check className="mr-2 h-4 w-4" />
            Confirm Visit
          </Button>
        </div>
        <Button variant="ghost" className="mt-2 w-full" onClick={() => {}}>
          <Phone className="mr-2 h-4 w-4" />
          Click to Call: {task.patient.phone}
        </Button>
      </div>
    </div>
  )
}
