"use client"

import { useState } from "react"
import {
  Phone,
  X,
  Calendar,
  Clock,
  User,
  Search,
  Stethoscope,
  CheckCircle2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"
import { useWorkspace } from "./workspace-context"
import { mockDoctors } from "@/lib/mock-data"
import type { Patient, Appointment } from "@/lib/types"

interface BookAppointmentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const TIME_SLOTS = [
  "9:00 AM", "9:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM",
  "12:00 PM", "12:30 PM", "1:00 PM", "1:30 PM", "2:00 PM", "2:30 PM",
  "3:00 PM", "3:30 PM", "4:00 PM", "4:30 PM", "5:00 PM"
]

export function BookAppointmentDialog({
  open,
  onOpenChange,
}: BookAppointmentDialogProps) {
  const { patients, appointments, setAppointments } = useWorkspace()
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null)
  const [selectedDoctor, setSelectedDoctor] = useState("")
  const [selectedDate, setSelectedDate] = useState("")
  const [selectedTime, setSelectedTime] = useState("")
  const [reason, setReason] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [step, setStep] = useState<"search" | "form">("search")

  const filteredPatients = searchQuery.length >= 2
    ? patients.filter(
        (p) =>
          p.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.phone.includes(searchQuery) ||
          p.email.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : []

  const availableDoctors = mockDoctors.filter((d) => d.available)

  const getBookedSlots = (doctor: string, date: string) => {
    return appointments
      .filter((apt) => apt.doctor === doctor && apt.date === date)
      .map((apt) => apt.time)
  }

  const bookedSlots = selectedDoctor && selectedDate
    ? getBookedSlots(selectedDoctor, selectedDate)
    : []

  const handleSelectPatient = (patient: Patient) => {
    setSelectedPatient(patient)
    setStep("form")
  }

  const handleBack = () => {
    setStep("search")
    setSearchQuery("")
  }

  const handleSubmit = async () => {
    if (!selectedPatient || !selectedDoctor || !selectedDate || !selectedTime || !reason) {
      return
    }

    setIsSubmitting(true)
    
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 800))

    const newAppointment: Appointment = {
      id: `a${Date.now()}`,
      patient: selectedPatient,
      doctor: selectedDoctor,
      date: selectedDate,
      time: selectedTime,
      type: "scheduled",
      status: "booked",
      reason,
      triageCategory: "routine",
    }

    setAppointments((prev) => [...prev, newAppointment])
    setIsSubmitting(false)
    setSuccess(true)

    // Reset after showing success
    setTimeout(() => {
      setSuccess(false)
      setSelectedPatient(null)
      setSelectedDoctor("")
      setSelectedDate("")
      setSelectedTime("")
      setReason("")
      setStep("search")
      onOpenChange(false)
    }, 1500)
  }

  const resetForm = () => {
    setSearchQuery("")
    setSelectedPatient(null)
    setSelectedDoctor("")
    setSelectedDate("")
    setSelectedTime("")
    setReason("")
    setStep("search")
    setSuccess(false)
  }

  // Get tomorrow's date as minimum
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const minDate = tomorrow.toISOString().split("T")[0]

  return (
    <Sheet open={open} onOpenChange={(isOpen) => {
      if (!isOpen) resetForm()
      onOpenChange(isOpen)
    }}>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Phone className="h-5 w-5" />
            Book Appointment
          </SheetTitle>
          <SheetDescription>
            Search for a patient and schedule their appointment
          </SheetDescription>
        </SheetHeader>

        {/* Success State */}
        {success && (
          <div className="flex flex-col items-center justify-center gap-3 py-12">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-success/20">
              <CheckCircle2 className="h-8 w-8 text-success" />
            </div>
            <div className="text-center">
              <h3 className="font-semibold text-foreground">Appointment Booked!</h3>
              <p className="text-sm text-muted-foreground">
                {selectedPatient?.firstName} {selectedPatient?.lastName}
              </p>
              <p className="text-sm text-muted-foreground">
                {selectedDate} at {selectedTime}
              </p>
            </div>
          </div>
        )}

        {/* Content */}
        {!success && (
          <div className="mt-6 space-y-4">
            {step === "search" ? (
              <div className="space-y-4">
                <div>
                  <Label className="mb-2 block text-sm font-medium text-foreground">
                    Search Patient
                  </Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder="Name, phone, or email..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9"
                      autoFocus
                    />
                  </div>
                </div>

                {searchQuery.length >= 2 && (
                  <ScrollArea className="h-[400px]">
                    {filteredPatients.length > 0 ? (
                      <div className="space-y-2">
                        {filteredPatients.map((patient) => (
                          <button
                            key={patient.id}
                            onClick={() => handleSelectPatient(patient)}
                            className="flex w-full items-center gap-3 rounded-lg border border-border p-3 text-left transition-colors hover:bg-muted"
                          >
                            <Avatar className="h-10 w-10">
                              <AvatarImage src={patient.profileImage} />
                              <AvatarFallback className="bg-primary/10 text-primary">
                                {patient.firstName[0]}
                                {patient.lastName[0]}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-foreground">
                                {patient.firstName} {patient.lastName}
                              </p>
                              <p className="text-sm text-muted-foreground truncate">
                                {patient.phone}
                              </p>
                            </div>
                            {patient.visitCount > 0 && (
                              <Badge variant="secondary" className="shrink-0">
                                {patient.visitCount} visits
                              </Badge>
                            )}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-8 text-center">
                        <User className="mb-2 h-8 w-8 text-muted-foreground" />
                        <p className="text-sm text-muted-foreground">
                          No patients found
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Try a different search term
                        </p>
                      </div>
                    )}
                  </ScrollArea>
                )}

                {searchQuery.length < 2 && (
                  <div className="flex flex-col items-center justify-center py-16 text-center">
                    <Phone className="mb-2 h-8 w-8 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      Enter patient name or phone to search
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {/* Selected Patient */}
                <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/30 p-3">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={selectedPatient?.profileImage} />
                    <AvatarFallback className="bg-primary/10 text-primary">
                      {selectedPatient?.firstName[0]}
                      {selectedPatient?.lastName[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="font-medium text-foreground">
                      {selectedPatient?.firstName} {selectedPatient?.lastName}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {selectedPatient?.phone}
                    </p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={handleBack}>
                    Change
                  </Button>
                </div>

                {/* Doctor Selection */}
                <div>
                  <Label className="mb-2 block text-sm font-medium text-foreground">
                    <Stethoscope className="mr-1 inline-block h-4 w-4" />
                    Select Doctor
                  </Label>
                  <Select value={selectedDoctor} onValueChange={setSelectedDoctor}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a doctor" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableDoctors.map((doctor) => (
                        <SelectItem key={doctor.id} value={doctor.name}>
                          <div className="flex items-center gap-2">
                            <span>{doctor.name}</span>
                            <span className="text-xs text-muted-foreground">
                              ({doctor.specialty})
                            </span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Date Selection */}
                <div>
                  <Label className="mb-2 block text-sm font-medium text-foreground">
                    <Calendar className="mr-1 inline-block h-4 w-4" />
                    Select Date
                  </Label>
                  <Input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    min={minDate}
                  />
                </div>

                {/* Time Selection */}
                {selectedDoctor && selectedDate && (
                  <div>
                    <Label className="mb-2 block text-sm font-medium text-foreground">
                      <Clock className="mr-1 inline-block h-4 w-4" />
                      Select Time
                    </Label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {TIME_SLOTS.map((time) => {
                        const isBooked = bookedSlots.includes(time)
                        return (
                          <button
                            key={time}
                            disabled={isBooked}
                            onClick={() => setSelectedTime(time)}
                            className={cn(
                              "rounded-md px-2 py-2 text-xs font-medium transition-colors",
                              selectedTime === time
                                ? "bg-primary text-primary-foreground"
                                : isBooked
                                ? "bg-muted text-muted-foreground cursor-not-allowed line-through"
                                : "bg-muted hover:bg-muted/80 text-foreground"
                            )}
                          >
                            {time.replace(":00 ", "").replace(":30 ", ":30 ")}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Reason */}
                <div>
                  <Label className="mb-2 block text-sm font-medium text-foreground">
                    Reason for Visit
                  </Label>
                  <Textarea
                    placeholder="Brief description of the visit reason..."
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={3}
                  />
                </div>

                {/* Submit */}
                <Button
                  onClick={handleSubmit}
                  disabled={!selectedDoctor || !selectedDate || !selectedTime || !reason || isSubmitting}
                  className="w-full"
                  size="lg"
                >
                  {isSubmitting ? "Booking..." : "Book Appointment"}
                </Button>
              </div>
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
