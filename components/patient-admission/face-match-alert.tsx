"use client"

import { ScanFace, X, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useWorkspace } from "./workspace-context"

export function FaceMatchAlert() {
  const { faceMatchAlert, setFaceMatchAlert, appointments, setAppointments } = useWorkspace()

  if (!faceMatchAlert) return null

  const handleConfirm = () => {
    setAppointments(
      appointments.map((apt) =>
        apt.id === faceMatchAlert.appointment.id
          ? { ...apt, status: "waiting" }
          : apt
      )
    )
    setFaceMatchAlert(null)
  }

  const handleDismiss = () => {
    setFaceMatchAlert(null)
  }

  return (
    <div className="fixed right-6 top-20 z-50 w-80 animate-in slide-in-from-right">
      <div className="overflow-hidden rounded-lg border border-accent/50 bg-card shadow-lg">
        <div className="flex items-center gap-2 bg-accent/10 px-4 py-2">
          <ScanFace className="h-4 w-4 text-accent" />
          <span className="text-sm font-medium text-accent">Face Match Detected</span>
          <span className="ml-auto text-xs text-muted-foreground">
            {faceMatchAlert.matchConfidence.toFixed(1)}% match
          </span>
        </div>
        
        <div className="p-4">
          <div className="flex items-center gap-3">
            <Avatar className="h-12 w-12">
              <AvatarImage src={faceMatchAlert.patient.profileImage} />
              <AvatarFallback className="bg-primary/10 text-primary">
                {faceMatchAlert.patient.firstName[0]}
                {faceMatchAlert.patient.lastName[0]}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium text-foreground">
                {faceMatchAlert.patient.firstName} {faceMatchAlert.patient.lastName}
              </p>
              <p className="text-sm text-muted-foreground">
                Appointment at {faceMatchAlert.appointment.time}
              </p>
            </div>
          </div>

          <div className="mt-4 flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={handleDismiss}
            >
              <X className="mr-1 h-4 w-4" />
              Dismiss
            </Button>
            <Button size="sm" className="flex-1" onClick={handleConfirm}>
              <Check className="mr-1 h-4 w-4" />
              Confirm Check-in
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
