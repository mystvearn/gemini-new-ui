"use client"

import { useState } from "react"
import {
  Camera,
  AlertTriangle,
  User,
  CreditCard,
  Check,
  ChevronRight,
  ChevronLeft,
  ScanLine,
  Edit3,
  Package,
  Plus,
  Eye,
  Stethoscope,
  FileText,
  ScanFace,
  Clock,
  MessageSquare,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { cn } from "@/lib/utils"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useWorkspace } from "./workspace-context"
import type { Appointment, ExamPackage, ExamItem } from "@/lib/types"

// Eye examination packages
const EXAM_PACKAGES: ExamPackage[] = [
  {
    id: "basic",
    name: "Basic Eye Exam",
    description: "Standard comprehensive eye examination",
    price: 150,
    includedServices: ["Visual Acuity Test", "Refraction Check", "Doctor Consultation"],
  },
  {
    id: "advanced",
    name: "Advanced Eye Exam",
    description: "Comprehensive exam with additional diagnostics",
    price: 280,
    includedServices: [
      "Visual Acuity Test",
      "Refraction Check",
      "Doctor Consultation",
      "Intraocular Pressure Test",
      "Fundus Photography",
      "OCT Scan",
    ],
  },
  {
    id: "premium",
    name: "Premium Eye Exam",
    description: "Full diagnostic workup with specialist consultation",
    price: 450,
    includedServices: [
      "Visual Acuity Test",
      "Refraction Check",
      "Senior Doctor Consultation",
      "Intraocular Pressure Test",
      "Fundus Photography",
      "OCT Scan",
      "Visual Field Test",
      "Corneal Topography",
    ],
  },
]

// Additional individual exam items
const EXAM_ITEMS: ExamItem[] = [
  { id: "dilated", name: "Dilated Eye Exam", description: "Pupil dilation for detailed retina view", price: 50, category: "diagnostic" },
  { id: "oct", name: "OCT Scan", description: "Optical coherence tomography", price: 80, category: "diagnostic" },
  { id: "visual-field", name: "Visual Field Test", description: "Peripheral vision assessment", price: 60, category: "diagnostic" },
  { id: "topography", name: "Corneal Topography", description: "Corneal surface mapping", price: 70, category: "diagnostic" },
  { id: "pachymetry", name: "Pachymetry", description: "Corneal thickness measurement", price: 45, category: "diagnostic" },
  { id: "dry-eye", name: "Dry Eye Assessment", description: "Tear film analysis", price: 55, category: "diagnostic" },
  { id: "contact-fitting", name: "Contact Lens Fitting", description: "Custom contact lens fitting", price: 100, category: "consultation" },
  { id: "pediatric", name: "Pediatric Assessment", description: "Child-specific vision tests", price: 40, category: "consultation" },
]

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

interface CheckInDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  appointment: Appointment | null
}

type CheckInStep = "booking" | "info" | "services" | "confirm"

const STEPS: { id: CheckInStep; label: string }[] = [
  { id: "booking", label: "Booking Information" },
  { id: "info", label: "Patient Information" },
  { id: "services", label: "Services" },
  { id: "confirm", label: "Confirmation" },
]

export function CheckInDialog({ open, onOpenChange, appointment }: CheckInDialogProps) {
  const { appointments, setAppointments, patients, setPatients } = useWorkspace()
  const [currentStep, setCurrentStep] = useState<CheckInStep>("booking")
  
  // Step 1: Profile state
  const [capturePhoto, setCapturePhoto] = useState(false)
  const [isCaptured, setIsCaptured] = useState(false)
  const [capturedImage, setCapturedImage] = useState<string | null>(null)
  const [savedAvatar, setSavedAvatar] = useState<string | null>(null)
  
  // Step 2: Info state
  const [idNumber, setIdNumber] = useState("")
  const [idIssueDate, setIdIssueDate] = useState("")
  const [address, setAddress] = useState("")
  const [phone, setPhone] = useState("")
  const [currentMedications, setCurrentMedications] = useState("")
  const [allergies, setAllergies] = useState("")
  const [symptoms, setSymptoms] = useState("")
  const [symptomsChanged, setSymptomsChanged] = useState<"same" | "changed" | "new">("same")
  
  // Step 3: Services state
  const [selectedPackage, setSelectedPackage] = useState<string>("basic")
  const [selectedAddOns, setSelectedAddOns] = useState<string[]>([])
  
  if (!appointment) return null

  const patient = appointment.patient
  const isNewPatient = patient.visitCount === 0
  const isProfileIncomplete = !patient.idNumber || !patient.address
  const needsPhoto = !patient.hasFaceData
  const hasInsuranceWarning = patient.insuranceExpiry && 
    new Date(patient.insuranceExpiry) < new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)

  const currentStepIndex = STEPS.findIndex(s => s.id === currentStep)

  const resetForm = () => {
    setCurrentStep("booking")
    setCapturePhoto(false)
    setIsCaptured(false)
    setCapturedImage(null)
    setSavedAvatar(null)
    setIdNumber(patient.idNumber || "")
    setIdIssueDate(patient.idIssueDate || "")
    setAddress(patient.address || "")
    setPhone(patient.phone || "")
    setCurrentMedications(patient.currentMedications?.join(", ") || "")
    setAllergies(patient.allergies?.join(", ") || "")
    setSymptoms(patient.lastSymptoms || "")
    setSymptomsChanged("same")
    setSelectedPackage("basic")
    setSelectedAddOns([])
  }

  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      // Initialize form with patient data
      setIdNumber(patient.idNumber || "")
      setIdIssueDate(patient.idIssueDate || "")
      setAddress(patient.address || "")
      setPhone(patient.phone || "")
      setCurrentMedications(patient.currentMedications?.join(", ") || "")
      setAllergies(patient.allergies?.join(", ") || "")
      setSymptoms(patient.lastSymptoms || "")
    } else {
      resetForm()
    }
    onOpenChange(newOpen)
  }

  const goToNextStep = () => {
    const nextIndex = currentStepIndex + 1
    if (nextIndex < STEPS.length) {
      setCurrentStep(STEPS[nextIndex].id)
    }
  }

  const goToPrevStep = () => {
    const prevIndex = currentStepIndex - 1
    if (prevIndex >= 0) {
      setCurrentStep(STEPS[prevIndex].id)
    }
  }

  const handleCheckIn = () => {
    // Update appointment status to waiting
    setAppointments(
      appointments.map((apt) =>
        apt.id === appointment.id ? { ...apt, status: "waiting" } : apt
      )
    )

    // Update patient data
    setPatients(
      patients.map((p) =>
        p.id === patient.id
          ? {
              ...p,
              hasFaceData: capturePhoto ? true : p.hasFaceData,
              idNumber: idNumber || p.idNumber,
              idIssueDate: idIssueDate || p.idIssueDate,
              address: address || p.address,
              phone: phone || p.phone,
              currentMedications: currentMedications ? currentMedications.split(",").map(s => s.trim()) : p.currentMedications,
              allergies: allergies ? allergies.split(",").map(s => s.trim()) : p.allergies,
              lastSymptoms: symptomsChanged !== "same" ? symptoms : p.lastSymptoms,
            }
          : p
      )
    )

    handleOpenChange(false)
  }

  const toggleAddOn = (itemId: string) => {
    setSelectedAddOns(prev =>
      prev.includes(itemId)
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId]
    )
  }

  const calculateTotal = () => {
    const pkg = EXAM_PACKAGES.find(p => p.id === selectedPackage)
    const pkgPrice = pkg?.price || 0
    const addOnsPrice = selectedAddOns.reduce((sum, id) => {
      const item = EXAM_ITEMS.find(i => i.id === id)
      return sum + (item?.price || 0)
    }, 0)
    return pkgPrice + addOnsPrice
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="!w-[60vw] !min-w-[700px] !max-w-[1200px] max-h-[90vh] overflow-hidden flex flex-col p-0" aria-describedby={undefined}>
        {/* Visually hidden title for accessibility */}
        <DialogTitle className="sr-only">
          Patient Check-in for {patient.firstName} {patient.lastName}
        </DialogTitle>
        
        {/* Header with patient info always visible */}
        <div className="flex items-center gap-4 px-6 py-4 border-b border-border bg-muted/30">
          <Avatar className="h-14 w-14 shrink-0">
            <AvatarImage src={savedAvatar || patient.profileImage} />
            <AvatarFallback className="bg-primary/10 text-xl text-primary">
              {patient.firstName[0]}
              {patient.lastName[0]}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold text-foreground">
                {patient.firstName} {patient.lastName}
              </h2>
              {isNewPatient && (
                <Badge className="bg-accent text-accent-foreground">New Patient</Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              {patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1)}, {calculateAge(patient.dateOfBirth)} years old ({new Date(patient.dateOfBirth).toLocaleDateString("en-US", { month: "2-digit", day: "2-digit", year: "numeric" })})
            </p>
          </div>
        </div>

        {/* Main content area with sidebar */}
        <div className="flex flex-1 min-h-0">
          {/* Left sidebar - Step Navigation */}
          <div className="w-56 shrink-0 border-r border-border bg-muted/20 p-4">
            <nav className="space-y-1">
              {STEPS.map((step, index) => (
                <button
                  key={step.id}
                  onClick={() => index <= currentStepIndex && setCurrentStep(step.id)}
                  disabled={index > currentStepIndex}
                  className={cn(
                    "w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors",
                    currentStepIndex === index
                      ? "bg-primary text-primary-foreground"
                      : currentStepIndex > index
                      ? "bg-muted hover:bg-muted/80 text-foreground cursor-pointer"
                      : "text-muted-foreground cursor-not-allowed"
                  )}
                >
                  <div
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                      currentStepIndex === index
                        ? "bg-primary-foreground/20 text-primary-foreground"
                        : currentStepIndex > index
                        ? "bg-success text-success-foreground"
                        : "bg-muted-foreground/20 text-muted-foreground"
                    )}
                  >
                    {currentStepIndex > index ? <Check className="h-3.5 w-3.5" /> : index + 1}
                  </div>
                  <span className="text-sm font-medium">{step.label}</span>
                </button>
              ))}
            </nav>
          </div>

          {/* Right content area */}
          <div className="flex-1 flex flex-col min-w-0">
            {/* Step Content */}
            <div className="flex-1 overflow-y-auto p-6">
          {/* Step 1: Booking Information */}
          {currentStep === "booking" && (
            <div className="space-y-6">
              {/* Face Recognition Setup - only show if no original avatar */}
              {!patient.profileImage && (
                <div
                  className={cn(
                    "rounded-lg border-2 transition-all overflow-hidden",
                    savedAvatar
                      ? "border-success bg-success/5"
                      : capturePhoto
                      ? "border-primary bg-primary/5"
                      : "border-dashed border-border"
                  )}
                >
                  {/* Collapsed State */}
                  {!capturePhoto && (
                    <div className="p-4">
                      <div className="flex items-center gap-4">
                        <div className={cn(
                          "flex h-14 w-14 shrink-0 items-center justify-center rounded-lg",
                          savedAvatar ? "bg-success text-success-foreground" : "bg-muted text-muted-foreground"
                        )}>
                          {savedAvatar ? <Check className="h-8 w-8" /> : <ScanFace className="h-8 w-8" />}
                        </div>
                        <div className="flex-1">
                          <h4 className="font-semibold text-foreground">
                            {savedAvatar ? "Facial Recognition Successfully Setup" : "Setup Face Recognition"}
                          </h4>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setCapturePhoto(true)
                            if (savedAvatar) {
                              // If retrying after save, reset states
                              setIsCaptured(false)
                              setCapturedImage(null)
                            }
                          }}
                        >
                          {savedAvatar ? "Retry" : "Setup"}
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Expanded Camera View - polished design */}
                  {capturePhoto && (
                    <div className="p-5 pt-0">
                      <div className="flex gap-6">
                        {/* Camera View - square, half width */}
                        <div className="w-1/2">
                          <div className="relative aspect-square rounded-xl overflow-hidden bg-gradient-to-br from-slate-900 to-slate-800 shadow-lg">
                            {capturedImage ? (
                              <img 
                                src={capturedImage} 
                                alt="Captured" 
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <>
                                {/* Simulated camera feed background */}
                                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(255,255,255,0.03)_0%,_transparent_70%)]" />
                                
                                {/* Face guide oval */}
                                <div className="absolute inset-0 flex items-center justify-center">
                                  <div className="w-28 h-36 rounded-full border-2 border-white/30 bg-white/5" />
                                </div>
                                
                                {/* Corner brackets */}
                                <div className="absolute top-4 left-4 w-6 h-6 border-l-2 border-t-2 border-white/40 rounded-tl" />
                                <div className="absolute top-4 right-4 w-6 h-6 border-r-2 border-t-2 border-white/40 rounded-tr" />
                                <div className="absolute bottom-4 left-4 w-6 h-6 border-l-2 border-b-2 border-white/40 rounded-bl" />
                                <div className="absolute bottom-4 right-4 w-6 h-6 border-r-2 border-b-2 border-white/40 rounded-br" />
                                
                                {/* Center indicator */}
                                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-black/50 px-3 py-1.5 rounded-full">
                                  <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                                  <span className="text-xs text-white/80 font-medium">Live</span>
                                </div>
                              </>
                            )}
                            
                            {/* Captured overlay */}
                            {capturedImage && (
                              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-black/60 px-3 py-1.5 rounded-full">
                                <Check className="w-3 h-3 text-green-400" />
                                <span className="text-xs text-white font-medium">Photo captured</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Action Buttons - right side */}
                        <div className="w-1/2 flex flex-col justify-center gap-4">
                          <div className="space-y-1 mb-2">
                            <h4 className="font-medium text-foreground">
                              {isCaptured ? "Photo Preview" : "Position Your Face"}
                            </h4>
                            <p className="text-sm text-muted-foreground">
                              {isCaptured 
                                ? "Review the photo and save or retry" 
                                : "Center your face in the oval guide"}
                            </p>
                          </div>
                          
                          <Button
                            variant={isCaptured ? "outline" : "default"}
                            size="lg"
                            className="w-full gap-2"
                            onClick={() => {
                              if (isCaptured) {
                                setIsCaptured(false)
                                setCapturedImage(null)
                              } else {
                                setIsCaptured(true)
                                setCapturedImage("https://i.pravatar.cc/300?u=" + patient.id + Date.now())
                              }
                            }}
                          >
                            <Camera className="h-4 w-4" />
                            {isCaptured ? "Retry Capture" : "Capture Photo"}
                          </Button>
                          
                          <Button
                            size="lg"
                            className="w-full gap-2"
                            disabled={!isCaptured}
                            onClick={() => {
                              setSavedAvatar(capturedImage)
                              setCapturePhoto(false)
                              setIsCaptured(false)
                              setCapturedImage(null)
                            }}
                          >
                            <Check className="h-4 w-4" />
                            Save Avatar
                          </Button>
                          
                          <Button
                            variant="ghost"
                            size="sm"
                            className="w-full text-muted-foreground"
                            onClick={() => {
                              setCapturePhoto(false)
                              setIsCaptured(false)
                              setCapturedImage(null)
                            }}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Booking Information */}
              <div className="rounded-lg border border-border bg-card p-4">
                <h4 className="font-semibold text-foreground mb-3">Booking Information</h4>
                <div className="space-y-2">
                  <div className="flex items-center gap-3 text-sm">
                    <Clock className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="text-muted-foreground w-16">Time:</span>
                    <span className="text-foreground font-medium">{appointment.time}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <Eye className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="text-muted-foreground w-16">Reason:</span>
                    <span className="text-foreground font-medium">{appointment.reason}</span>
                  </div>
                  {appointment.notes && (
                    <div className="flex items-start gap-3 text-sm">
                      <MessageSquare className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                      <span className="text-muted-foreground w-16">Note:</span>
                      <span className="text-foreground">{appointment.notes}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-3 text-sm">
                    <User className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="text-muted-foreground w-16">Phone:</span>
                    <span className="text-foreground font-medium">{patient.phone}</span>
                  </div>
                </div>
              </div>

              {/* Warnings */}
              {(hasInsuranceWarning || (patient.outstandingBalance && patient.outstandingBalance > 0)) && (
                <div className="space-y-2">
                  {hasInsuranceWarning && (
                    <div className="flex items-center gap-2 rounded-lg bg-warning/10 p-3 text-sm">
                      <AlertTriangle className="h-4 w-4 text-warning" />
                      <span className="text-warning-foreground">
                        Insurance expires on {new Date(patient.insuranceExpiry!).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                  {patient.outstandingBalance && patient.outstandingBalance > 0 && (
                    <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm">
                      <CreditCard className="h-4 w-4 text-destructive" />
                      <span className="text-destructive">
                        Outstanding balance: ${patient.outstandingBalance.toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Step 2: Information Verification */}
          {currentStep === "info" && (
            <div className="space-y-6">
              {/* ID Information Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-foreground flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Identification
                  </h4>
                  <Button variant="outline" size="sm" className="gap-2">
                    <ScanLine className="h-4 w-4" />
                    Scan ID Card
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="idNumber">ID Number *</Label>
                    <Input
                      id="idNumber"
                      placeholder="Enter ID number"
                      value={idNumber}
                      onChange={(e) => setIdNumber(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="idIssueDate">Issue Date</Label>
                    <Input
                      id="idIssueDate"
                      type="date"
                      value={idIssueDate}
                      onChange={(e) => setIdIssueDate(e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="address">Address *</Label>
                  <Input
                    id="address"
                    placeholder="Enter full address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    placeholder="Enter phone number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              </div>

              {/* Medical Information Section */}
              <div className="space-y-4 pt-4 border-t border-border">
                <h4 className="font-semibold text-foreground flex items-center gap-2">
                  <Stethoscope className="h-4 w-4" />
                  Medical Information
                </h4>
                <div className="space-y-2">
                  <Label htmlFor="medications">Current Medications</Label>
                  <Input
                    id="medications"
                    placeholder="e.g., Aspirin, Eye drops (separate with commas)"
                    value={currentMedications}
                    onChange={(e) => setCurrentMedications(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="allergies">Allergies</Label>
                  <Input
                    id="allergies"
                    placeholder="e.g., Penicillin, Latex (separate with commas)"
                    value={allergies}
                    onChange={(e) => setAllergies(e.target.value)}
                  />
                </div>
              </div>

              {/* Symptoms Section */}
              <div className="space-y-4 pt-4 border-t border-border">
                <h4 className="font-semibold text-foreground flex items-center gap-2">
                  <Eye className="h-4 w-4" />
                  Symptoms / Reason for Visit
                </h4>
                
                {!isNewPatient && patient.lastSymptoms && (
                  <div className="rounded-lg bg-muted/50 p-3">
                    <p className="text-sm text-muted-foreground mb-2">Previous visit symptoms:</p>
                    <p className="text-sm font-medium">{patient.lastSymptoms}</p>
                  </div>
                )}

                <RadioGroup value={symptomsChanged} onValueChange={(v) => setSymptomsChanged(v as typeof symptomsChanged)}>
                  {!isNewPatient && patient.lastSymptoms && (
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="same" id="same" />
                      <Label htmlFor="same" className="cursor-pointer">Same symptoms as last visit</Label>
                    </div>
                  )}
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="changed" id="changed" />
                    <Label htmlFor="changed" className="cursor-pointer">
                      {isNewPatient ? "Describe symptoms" : "Symptoms have changed"}
                    </Label>
                  </div>
                  {!isNewPatient && (
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="new" id="new" />
                      <Label htmlFor="new" className="cursor-pointer">New/different issue</Label>
                    </div>
                  )}
                </RadioGroup>

                {(symptomsChanged !== "same" || isNewPatient) && (
                  <Textarea
                    placeholder="Describe current symptoms or reason for visit..."
                    value={symptoms}
                    onChange={(e) => setSymptoms(e.target.value)}
                    rows={3}
                  />
                )}
              </div>
            </div>
          )}

          {/* Step 3: Service Selection */}
          {currentStep === "services" && (
            <div className="space-y-6">
              {/* Examination Packages */}
              <div className="space-y-4">
                <h4 className="font-semibold text-foreground flex items-center gap-2">
                  <Package className="h-4 w-4" />
                  Select Examination Package
                </h4>
                <RadioGroup value={selectedPackage} onValueChange={setSelectedPackage} className="space-y-3">
                  {EXAM_PACKAGES.map((pkg) => (
                    <label
                      key={pkg.id}
                      className={cn(
                        "flex cursor-pointer rounded-lg border-2 p-4 transition-colors",
                        selectedPackage === pkg.id
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50"
                      )}
                    >
                      <RadioGroupItem value={pkg.id} className="mt-1" />
                      <div className="ml-3 flex-1">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-foreground">{pkg.name}</span>
                          <span className="font-semibold text-primary">${pkg.price}</span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">{pkg.description}</p>
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {pkg.includedServices.map((service) => (
                            <Badge key={service} variant="secondary" className="text-[11px]">
                              {service}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </label>
                  ))}
                </RadioGroup>
              </div>

              {/* Additional Services */}
              <div className="space-y-4 pt-4 border-t border-border">
                <h4 className="font-semibold text-foreground flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  Additional Services (Optional)
                </h4>
                <div className="grid grid-cols-2 gap-3">
                  {EXAM_ITEMS.map((item) => {
                    const isSelected = selectedAddOns.includes(item.id)
                    // Check if item is already included in selected package
                    const selectedPkg = EXAM_PACKAGES.find(p => p.id === selectedPackage)
                    const isIncluded = selectedPkg?.includedServices.some(s => 
                      s.toLowerCase().includes(item.name.toLowerCase().split(" ")[0])
                    )
                    
                    return (
                      <div
                        key={item.id}
                        onClick={() => !isIncluded && toggleAddOn(item.id)}
                        role="button"
                        tabIndex={isIncluded ? -1 : 0}
                        onKeyDown={(e) => {
                          if ((e.key === "Enter" || e.key === " ") && !isIncluded) {
                            e.preventDefault()
                            toggleAddOn(item.id)
                          }
                        }}
                        className={cn(
                          "flex items-start gap-3 rounded-lg border p-3 text-left transition-colors",
                          isIncluded
                            ? "border-muted bg-muted/30 opacity-60 cursor-not-allowed"
                            : isSelected
                            ? "border-primary bg-primary/5 cursor-pointer"
                            : "border-border hover:border-primary/50 cursor-pointer"
                        )}
                      >
                        <Checkbox 
                          checked={isSelected || isIncluded} 
                          disabled={isIncluded} 
                          className="mt-0.5 pointer-events-none" 
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium truncate">{item.name}</span>
                            <span className="text-sm font-semibold text-primary shrink-0">
                              {isIncluded ? "Included" : `$${item.price}`}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">{item.description}</p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Total */}
              <div className="rounded-lg bg-muted/50 p-4 mt-4">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-foreground">Estimated Total</span>
                  <span className="text-xl font-bold text-primary">${calculateTotal()}</span>
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Confirmation */}
          {currentStep === "confirm" && (
            <div className="space-y-6">
              {/* Patient Summary */}
              <div className="rounded-lg border border-border p-4">
                <h4 className="font-semibold text-foreground mb-3">Patient</h4>
                <div className="flex items-center gap-3">
                  <Avatar className="h-12 w-12">
                    <AvatarImage src={patient.profileImage} />
                    <AvatarFallback className="bg-primary/10 text-primary">
                      {patient.firstName[0]}{patient.lastName[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">{patient.firstName} {patient.lastName}</p>
                    <p className="text-sm text-muted-foreground">{phone || patient.phone}</p>
                  </div>
                </div>
              </div>

              {/* Appointment Info */}
              <div className="rounded-lg border border-border p-4">
                <h4 className="font-semibold text-foreground mb-3">Appointment</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Time</span>
                    <span className="font-medium">{appointment.time}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Doctor</span>
                    <span className="font-medium">{appointment.doctor}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Type</span>
                    <span className="font-medium capitalize">{appointment.type}</span>
                  </div>
                </div>
              </div>

              {/* Selected Services */}
              <div className="rounded-lg border border-border p-4">
                <h4 className="font-semibold text-foreground mb-3">Services</h4>
                <div className="space-y-2">
                  {(() => {
                    const pkg = EXAM_PACKAGES.find(p => p.id === selectedPackage)
                    return pkg ? (
                      <div className="flex justify-between text-sm">
                        <span>{pkg.name}</span>
                        <span className="font-medium">${pkg.price}</span>
                      </div>
                    ) : null
                  })()}
                  {selectedAddOns.map((id) => {
                    const item = EXAM_ITEMS.find(i => i.id === id)
                    return item ? (
                      <div key={id} className="flex justify-between text-sm">
                        <span className="text-muted-foreground">+ {item.name}</span>
                        <span>${item.price}</span>
                      </div>
                    ) : null
                  })}
                  <div className="flex justify-between text-sm font-semibold pt-2 border-t border-border">
                    <span>Total</span>
                    <span className="text-primary">${calculateTotal()}</span>
                  </div>
                </div>
              </div>

              {/* Actions Summary */}
              {capturePhoto && (
                <div className="flex items-center gap-2 rounded-lg bg-primary/10 p-3 text-sm">
                  <Camera className="h-4 w-4 text-primary" />
                  <span>Face photo will be captured for future check-ins</span>
                </div>
              )}
            </div>
          )}
            </div>

            {/* Footer Navigation */}
            <div className="flex items-center justify-between border-t border-border p-4 bg-background">
              <Button
                variant="outline"
                onClick={currentStepIndex === 0 ? () => handleOpenChange(false) : goToPrevStep}
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                {currentStepIndex === 0 ? "Cancel" : "Back"}
              </Button>

              {currentStep === "confirm" ? (
                <Button onClick={handleCheckIn} className="gap-2">
                  <Check className="h-4 w-4" />
                  Check-in Patient
                </Button>
              ) : (
                <Button onClick={goToNextStep}>
                  Next
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
