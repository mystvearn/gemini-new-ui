"use client"

import { useState } from "react"
import { Phone, Calendar, X, Star } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { useWorkspace } from "./workspace-context"
import type { Task } from "@/lib/types"

interface FollowUpPanelProps {
  task: Task
  onClose: () => void
}

export function FollowUpPanel({ task, onClose }: FollowUpPanelProps) {
  const { tasks, setTasks } = useWorkspace()
  const [checkinRating, setCheckinRating] = useState(0)
  const [feedback, setFeedback] = useState("")
  const [hoverRating, setHoverRating] = useState(0)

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
        <h2 className="text-lg font-semibold text-foreground">Post-Visit Follow-up</h2>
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

        {/* Visit Summary */}
        <div className="border-b border-border p-4">
          <h4 className="mb-3 font-medium text-foreground">Visit Summary</h4>
          <div className="space-y-2 rounded-lg bg-muted/50 p-3">
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <span className="text-foreground">
                {task.details.visitDate
                  ? new Date(task.details.visitDate).toLocaleDateString()
                  : "Yesterday"}
              </span>
            </div>
            <p className="text-sm text-foreground">
              Visited {task.details.doctor} for {task.details.visitReason?.toLowerCase()}
            </p>
          </div>
        </div>

        {/* Call Script */}
        <div className="border-b border-border p-4">
          <h4 className="mb-3 font-medium text-foreground">Call Script</h4>
          <div className="space-y-3 rounded-lg border border-border bg-card p-4 text-sm">
            <p className="text-foreground">
              &quot;Hello {task.patient.firstName}, this is [Your Name] from MedClinic.&quot;
            </p>
            <p className="text-foreground">
              &quot;I&apos;m calling to follow up on your visit yesterday with{" "}
              {task.details.doctor}.&quot;
            </p>
            <p className="text-foreground">
              &quot;How are you feeling today?&quot;
            </p>
            <p className="text-foreground">
              &quot;Do you have any questions about your visit or treatment?&quot;
            </p>
          </div>
        </div>

        {/* Experience Survey */}
        <div className="p-4">
          <h4 className="mb-3 font-medium text-foreground">Experience Survey</h4>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Rate your check-in experience (1-5)</Label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((rating) => (
                  <button
                    key={rating}
                    onClick={() => setCheckinRating(rating)}
                    onMouseEnter={() => setHoverRating(rating)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="rounded p-1 transition-colors hover:bg-muted"
                  >
                    <Star
                      className={`h-8 w-8 transition-colors ${
                        rating <= (hoverRating || checkinRating)
                          ? "fill-warning text-warning"
                          : "text-muted-foreground"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label>General Feedback</Label>
              <Textarea
                placeholder="Record any feedback from the patient..."
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                rows={4}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="border-t border-border p-4">
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          <Button className="flex-1" onClick={handleComplete}>
            Complete &amp; Save to Profile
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
