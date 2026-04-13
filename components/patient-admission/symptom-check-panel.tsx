"use client"

import { useState } from "react"
import { Phone, AlertTriangle, X, Flag, Pill, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { useWorkspace } from "./workspace-context"
import type { Task } from "@/lib/types"

interface SymptomCheckPanelProps {
  task: Task
  onClose: () => void
}

export function SymptomCheckPanel({ task, onClose }: SymptomCheckPanelProps) {
  const { tasks, setTasks } = useWorkspace()
  const [responses, setResponses] = useState<Record<number, boolean | null>>({})
  const [notes, setNotes] = useState("")
  const [showEscalation, setShowEscalation] = useState(false)

  const questions = task.details.questions || []
  const criticalQuestions = [1] // Index of questions that trigger escalation (e.g., "dizziness")

  const handleResponseChange = (index: number, value: boolean) => {
    setResponses({ ...responses, [index]: value })
    
    // Check if this is a critical question with a "Yes" answer
    if (criticalQuestions.includes(index) && value) {
      setShowEscalation(true)
    }
  }

  const handleFlagForDoctor = () => {
    setTasks(
      tasks.map((t) =>
        t.id === task.id
          ? { ...t, status: "completed", priority: "high" }
          : t
      )
    )
    // In a real app, this would send an alert to the doctor
    onClose()
  }

  const handleComplete = () => {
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
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold text-foreground">Symptom Check</h2>
          {task.priority === "high" && (
            <AlertTriangle className="h-5 w-5 text-destructive" />
          )}
        </div>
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
            </div>
          </div>
        </div>

        {/* Medication Info */}
        <div className="border-b border-border p-4">
          <h4 className="mb-3 font-medium text-foreground">Medication Details</h4>
          <div className="flex items-center gap-3 rounded-lg bg-primary/5 p-3">
            <Pill className="h-5 w-5 text-primary" />
            <div>
              <p className="font-medium text-foreground">{task.details.medication}</p>
              <p className="text-sm text-muted-foreground">
                Started {task.details.visitDate
                  ? new Date(task.details.visitDate).toLocaleDateString()
                  : "3 days ago"
                }
              </p>
            </div>
          </div>
        </div>

        {/* Questions */}
        <div className="border-b border-border p-4">
          <h4 className="mb-3 font-medium text-foreground">Symptom Questions</h4>
          <div className="space-y-4">
            {questions.map((question, index) => (
              <div
                key={index}
                className={`rounded-lg border p-4 ${
                  criticalQuestions.includes(index) && responses[index]
                    ? "border-destructive bg-destructive/5"
                    : "border-border"
                }`}
              >
                <p className="mb-3 text-sm text-foreground">{question}</p>
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => handleResponseChange(index, true)}
                    className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                      responses[index] === true
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground hover:bg-muted/80"
                    }`}
                  >
                    <Check className="h-4 w-4" />
                    Yes
                  </button>
                  <button
                    onClick={() => handleResponseChange(index, false)}
                    className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                      responses[index] === false
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground hover:bg-muted/80"
                    }`}
                  >
                    <X className="h-4 w-4" />
                    No
                  </button>
                </div>
                {criticalQuestions.includes(index) && responses[index] && (
                  <p className="mt-2 text-sm text-destructive">
                    This response may require doctor review
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Notes */}
        <div className="p-4">
          <div className="space-y-2">
            <Label>Additional Notes</Label>
            <Textarea
              placeholder="Record any additional observations or patient comments..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>
        </div>

        {/* Escalation Warning */}
        {showEscalation && (
          <div className="mx-4 mb-4 rounded-lg border border-destructive bg-destructive/5 p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 text-destructive" />
              <div className="flex-1">
                <p className="font-medium text-destructive">Critical Symptom Detected</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  The patient reported symptoms that may require immediate doctor review.
                  Would you like to flag this for {task.details.doctor}?
                </p>
                <Button
                  variant="destructive"
                  size="sm"
                  className="mt-3"
                  onClick={handleFlagForDoctor}
                >
                  <Flag className="mr-2 h-4 w-4" />
                  Flag &amp; Route to Doctor
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="border-t border-border p-4">
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          <Button className="flex-1" onClick={handleComplete}>
            Complete Check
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
