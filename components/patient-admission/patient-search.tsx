"use client"

import { useState } from "react"
import { Search, X } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useWorkspace } from "./workspace-context"
import type { Patient } from "@/lib/types"

interface PatientSearchProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onPatientSelect: (patient: Patient | null) => void
  title?: string
}

export function PatientSearch({ open, onOpenChange, onPatientSelect, title = "Search Patient" }: PatientSearchProps) {
  const { patients } = useWorkspace()
  const [query, setQuery] = useState("")

  const filteredPatients = patients.filter((patient) => {
    const searchTerm = query.toLowerCase()
    return (
      patient.firstName.toLowerCase().includes(searchTerm) ||
      patient.lastName.toLowerCase().includes(searchTerm) ||
      patient.phone.includes(searchTerm) ||
      patient.email.toLowerCase().includes(searchTerm)
    )
  })

  const handleSelect = (patient: Patient) => {
    onPatientSelect(patient)
    setQuery("")
    onOpenChange(false)
  }

  const handleNewPatient = () => {
    onPatientSelect(null)
    setQuery("")
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Search by name, phone, or email to find an existing patient or create a new record.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by name, phone, or email..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
              autoFocus
            />
            {query && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 h-7 w-7 -translate-y-1/2"
                onClick={() => setQuery("")}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>

          <div className="max-h-64 space-y-2 overflow-y-auto">
            {filteredPatients.length > 0 ? (
              filteredPatients.map((patient) => (
                <button
                  key={patient.id}
                  onClick={() => handleSelect(patient)}
                  className="flex w-full items-center gap-3 rounded-lg border border-border p-3 text-left transition-colors hover:bg-muted"
                >
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={patient.profileImage} />
                    <AvatarFallback className="bg-primary/10 text-primary">
                      {patient.firstName[0]}
                      {patient.lastName[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground">
                        {patient.firstName} {patient.lastName}
                      </span>
                      {patient.hasFaceData && (
                        <Badge variant="secondary" className="text-xs">
                          Face ID
                        </Badge>
                      )}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {patient.phone} • {patient.visitCount} visits
                    </div>
                  </div>
                  {patient.outstandingBalance && patient.outstandingBalance > 0 && (
                    <Badge variant="outline" className="text-warning border-warning">
                      ${patient.outstandingBalance.toFixed(2)}
                    </Badge>
                  )}
                </button>
              ))
            ) : query ? (
              <div className="py-8 text-center">
                <p className="text-sm text-muted-foreground">No patients found</p>
                <Button variant="link" className="mt-2" onClick={handleNewPatient}>
                  Create new patient record
                </Button>
              </div>
            ) : (
              <div className="py-8 text-center text-sm text-muted-foreground">
                Start typing to search patients
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
