"use client"

import { Phone, CalendarCheck, Stethoscope, AlertCircle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useWorkspace } from "./workspace-context"
import type { Task } from "@/lib/types"

const taskTypeConfig = {
  confirmation: {
    label: "Confirmation Call",
    icon: CalendarCheck,
    color: "text-primary",
    bgColor: "bg-primary/10",
  },
  "follow-up": {
    label: "Follow-up Call",
    icon: Phone,
    color: "text-accent",
    bgColor: "bg-accent/10",
  },
  "symptom-check": {
    label: "Symptom Check",
    icon: Stethoscope,
    color: "text-warning",
    bgColor: "bg-warning/10",
  },
}

const priorityColors = {
  high: "bg-destructive/20 text-destructive border-destructive/30",
  medium: "bg-warning/20 text-warning-foreground border-warning/30",
  low: "bg-muted text-muted-foreground border-border",
}

interface TaskListProps {
  filter?: "all" | "confirmation" | "follow-up" | "symptom-check"
  onTaskSelect: (task: Task) => void
}

export function TaskList({ filter = "all", onTaskSelect }: TaskListProps) {
  const { tasks } = useWorkspace()

  const filteredTasks = tasks
    .filter((task) => task.status !== "completed")
    .filter((task) => filter === "all" || task.type === filter)
    .sort((a, b) => {
      const priorityOrder = { high: 0, medium: 1, low: 2 }
      return priorityOrder[a.priority] - priorityOrder[b.priority]
    })

  if (filteredTasks.length === 0) {
    return (
      <div className="py-12 text-center text-muted-foreground">
        No pending tasks
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {filteredTasks.map((task) => {
        const config = taskTypeConfig[task.type]
        const Icon = config.icon

        return (
          <button
            key={task.id}
            onClick={() => onTaskSelect(task)}
            className="flex w-full items-center gap-4 rounded-lg border border-border bg-card p-4 text-left transition-colors hover:bg-muted/50"
          >
            <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${config.bgColor}`}>
              <Icon className={`h-5 w-5 ${config.color}`} />
            </div>

            <Avatar className="h-10 w-10">
              <AvatarImage src={task.patient.profileImage} />
              <AvatarFallback className="bg-primary/10 text-primary">
                {task.patient.firstName[0]}
                {task.patient.lastName[0]}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-medium text-foreground">
                  {task.patient.firstName} {task.patient.lastName}
                </span>
                <Badge variant="outline" className={priorityColors[task.priority]}>
                  {task.priority}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">{config.label}</p>
              {task.details.visitReason && (
                <p className="truncate text-sm text-muted-foreground">
                  {task.details.visitReason}
                </p>
              )}
            </div>

            <div className="text-right">
              <p className="text-sm text-muted-foreground">Due</p>
              <p className="text-sm font-medium text-foreground">
                {new Date(task.dueDate).toLocaleDateString()}
              </p>
            </div>

            {task.type === "symptom-check" && task.priority === "high" && (
              <AlertCircle className="h-5 w-5 text-destructive" />
            )}
          </button>
        )
      })}
    </div>
  )
}
