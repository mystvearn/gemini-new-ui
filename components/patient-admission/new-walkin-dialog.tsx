"use client"

import { useState } from "react"
import { Camera, ScanLine, UserPlus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { mockDoctors } from "@/lib/mock-data"
import { useWorkspace } from "./workspace-context"
import type { Patient, TriageCategory } from "@/lib/types"

interface NewWalkInDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  existingPatient: Patient | null
}

export function NewWalkInDialog({ open, onOpenChange, existingPatient }: NewWalkInDialogProps) {
  const { appointments, setAppointments, patients, setPatients } = useWorkspace()
  const [isScanning, setIsScanning] = useState(false)
  const [enableFaceId, setEnableFaceId] = useState(false)
  
  const [formData, setFormData] = useState({
    firstName: existingPatient?.firstName || "",
    lastName: existingPatient?.lastName || "",
    dateOfBirth: existingPatient?.dateOfBirth || "",
    phone: existingPatient?.phone || "",
    email: existingPatient?.email || "",
    insuranceProvider: existingPatient?.insuranceProvider || "",
    visitReason: "",
    doctor: "",
    triageCategory: "standard" as TriageCategory,
  })

  const handleScanId = () => {
    setIsScanning(true)
    // Simulate OCR scanning
    setTimeout(() => {
      setFormData((prev) => ({
        ...prev,
        firstName: "New",
        lastName: "Patient",
        dateOfBirth: "1990-01-15",
      }))
      setIsScanning(false)
    }, 1500)
  }

  const handleSubmit = () => {
    const newPatientId = `p${Date.now()}`
    const newAppointmentId = `a${Date.now()}`
    
    if (!existingPatient) {
      const newPatient: Patient = {
        id: newPatientId,
        firstName: formData.firstName,
        lastName: formData.lastName,
        dateOfBirth: formData.dateOfBirth,
        phone: formData.phone,
        email: formData.email,
        insuranceProvider: formData.insuranceProvider,
        hasFaceData: enableFaceId,
        visitCount: 1,
      }
      setPatients([...patients, newPatient])
    }

    const patient = existingPatient || {
      id: newPatientId,
      firstName: formData.firstName,
      lastName: formData.lastName,
      dateOfBirth: formData.dateOfBirth,
      phone: formData.phone,
      email: formData.email,
      insuranceProvider: formData.insuranceProvider,
      hasFaceData: enableFaceId,
      visitCount: existingPatient ? existingPatient.visitCount + 1 : 1,
    }

    setAppointments([
      ...appointments,
      {
        id: newAppointmentId,
        patient,
        doctor: formData.doctor,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        date: new Date().toISOString().split("T")[0],
        type: "walk-in",
        status: "waiting",
        reason: formData.visitReason,
        triageCategory: formData.triageCategory,
      },
    ])

    onOpenChange(false)
    setFormData({
      firstName: "",
      lastName: "",
      dateOfBirth: "",
      phone: "",
      email: "",
      insuranceProvider: "",
      visitReason: "",
      doctor: "",
      triageCategory: "standard",
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5" />
            {existingPatient ? "Create Walk-in Visit" : "New Walk-In Patient"}
          </DialogTitle>
          <DialogDescription>
            {existingPatient
              ? "Create a new walk-in visit for this returning patient."
              : "Register a new patient and queue them for care."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {!existingPatient && (
            <>
              <div className="flex justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleScanId}
                  disabled={isScanning}
                >
                  <ScanLine className="mr-2 h-4 w-4" />
                  {isScanning ? "Scanning..." : "Scan ID/Insurance"}
                </Button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="firstName">First Name</Label>
                  <Input
                    id="firstName"
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input
                    id="lastName"
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dob">Date of Birth</Label>
                  <Input
                    id="dob"
                    type="date"
                    value={formData.dateOfBirth}
                    onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="insurance">Insurance Provider</Label>
                  <Input
                    id="insurance"
                    value={formData.insuranceProvider}
                    onChange={(e) => setFormData({ ...formData, insuranceProvider: e.target.value })}
                  />
                </div>
              </div>
            </>
          )}

          {existingPatient && (
            <div className="rounded-lg border border-border bg-muted/50 p-4">
              <p className="font-medium text-foreground">
                {existingPatient.firstName} {existingPatient.lastName}
              </p>
              <p className="text-sm text-muted-foreground">
                {existingPatient.phone} • {existingPatient.visitCount} previous visits
              </p>
              {existingPatient.outstandingBalance && existingPatient.outstandingBalance > 0 && (
                <p className="mt-2 text-sm text-warning">
                  Outstanding balance: ${existingPatient.outstandingBalance.toFixed(2)}
                </p>
              )}
            </div>
          )}

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="reason">Reason for Visit</Label>
              <Textarea
                id="reason"
                placeholder="Describe the patient's symptoms or reason for visit..."
                value={formData.visitReason}
                onChange={(e) => setFormData({ ...formData, visitReason: e.target.value })}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Triage Category</Label>
                <Select
                  value={formData.triageCategory}
                  onValueChange={(value: TriageCategory) =>
                    setFormData({ ...formData, triageCategory: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="urgent">Urgent</SelectItem>
                    <SelectItem value="standard">Standard</SelectItem>
                    <SelectItem value="routine">Routine</SelectItem>
                    <SelectItem value="follow-up">Follow-up</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Assign Doctor</Label>
                <Select
                  value={formData.doctor}
                  onValueChange={(value) => setFormData({ ...formData, doctor: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select doctor" />
                  </SelectTrigger>
                  <SelectContent>
                    {mockDoctors
                      .filter((d) => d.available)
                      .map((doctor) => (
                        <SelectItem key={doctor.id} value={doctor.name}>
                          {doctor.name} ({doctor.queueLength} in queue)
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {!existingPatient && (
            <div className="flex items-center space-x-2 rounded-lg border border-border bg-muted/50 p-4">
              <Checkbox
                id="faceId"
                checked={enableFaceId}
                onCheckedChange={(checked) => setEnableFaceId(checked as boolean)}
              />
              <div className="flex-1">
                <Label htmlFor="faceId" className="cursor-pointer font-medium">
                  Enable Face ID for faster check-ins
                </Label>
                <p className="text-sm text-muted-foreground">
                  We&apos;ll capture a photo to recognize the patient on future visits
                </p>
              </div>
              <Camera className="h-5 w-5 text-muted-foreground" />
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit}>Check-in &amp; Queue</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
