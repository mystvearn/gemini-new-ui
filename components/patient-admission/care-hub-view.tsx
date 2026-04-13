"use client"

import { useState } from "react"
import {
  Phone,
  LayoutGrid,
  Calendar as CalendarIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { useWorkspace } from "./workspace-context"
import { TaskList } from "./task-list"
import { ConfirmationCallPanel } from "./confirmation-call-panel"
import { FollowUpPanel } from "./followup-panel"
import { SymptomCheckPanel } from "./symptom-check-panel"
import { AppointmentCalendar } from "./appointment-calendar"
import { BookAppointmentDialog } from "./book-appointment-dialog"
import type { Task } from "@/lib/types"

export function CareHubView() {
  const { tasks } = useWorkspace()
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [activeView, setActiveView] = useState<"tasks" | "calendar">("tasks")
  const [bookingOpen, setBookingOpen] = useState(false)

  const pendingTasks = tasks.filter((t) => t.status !== "completed")
  const confirmationTasks = pendingTasks.filter((t) => t.type === "confirmation")
  const followUpTasks = pendingTasks.filter((t) => t.type === "follow-up")
  const symptomCheckTasks = pendingTasks.filter((t) => t.type === "symptom-check")
  const completedTasks = tasks.filter((t) => t.status === "completed")

  const handleTaskSelect = (task: Task | unknown) => {
    if (task && typeof task === "object" && "type" in task) {
      setSelectedTask(task as Task)
    }
  }

  const handleClosePanel = () => {
    setSelectedTask(null)
  }

  return (
    <div className="flex h-[calc(100vh-4rem)] w-full flex-col">
      {/* Header */}
      <div className="shrink-0 border-b border-border bg-card px-6 py-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-foreground">Care Hub</h1>
            <p className="text-muted-foreground">
              Manage follow-ups, confirmations, and patient outreach
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Quick Stats */}
            <div className="mr-2 hidden items-center gap-3 xl:flex">
              <div className="text-center">
                <div className="text-lg font-bold text-primary">{confirmationTasks.length}</div>
                <div className="text-xs text-muted-foreground">Confirmations</div>
              </div>
              <div className="h-8 w-px bg-border" />
              <div className="text-center">
                <div className="text-lg font-bold text-accent">{followUpTasks.length}</div>
                <div className="text-xs text-muted-foreground">Follow-ups</div>
              </div>
              <div className="h-8 w-px bg-border" />
              <div className="text-center">
                <div className="text-lg font-bold text-warning">{symptomCheckTasks.length}</div>
                <div className="text-xs text-muted-foreground">Symptom Checks</div>
              </div>
              <div className="h-8 w-px bg-border" />
              <div className="text-center">
                <div className="text-lg font-bold text-success">{completedTasks.length}</div>
                <div className="text-xs text-muted-foreground">Completed</div>
              </div>
            </div>

            {/* View Toggle */}
            <Tabs value={activeView} onValueChange={(v) => setActiveView(v as "tasks" | "calendar")}>
              <TabsList className="h-9">
                <TabsTrigger value="tasks" className="gap-1.5 px-3">
                  <LayoutGrid className="h-4 w-4" />
                  <span className="hidden sm:inline">Tasks</span>
                </TabsTrigger>
                <TabsTrigger value="calendar" className="gap-1.5 px-3">
                  <CalendarIcon className="h-4 w-4" />
                  <span className="hidden sm:inline">Calendar</span>
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {/* Book Appointment */}
            <Button variant="outline" onClick={() => setBookingOpen(true)} className="gap-2">
              <Phone className="h-4 w-4" />
              <span className="hidden sm:inline">Book</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Main Area */}
        <div className={`flex-1 overflow-auto p-4 transition-all ${selectedTask ? "lg:mr-[400px]" : ""}`}>
          {activeView === "tasks" ? (
            <Card className="h-full">
              <CardHeader className="pb-3">
                <CardTitle>Task Queue</CardTitle>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="all">
                  <TabsList className="mb-4 flex-wrap">
                    <TabsTrigger value="all">
                      All Tasks
                      <Badge variant="secondary" className="ml-2">
                        {pendingTasks.length}
                      </Badge>
                    </TabsTrigger>
                    <TabsTrigger value="confirmation">
                      Confirmations
                      <Badge variant="secondary" className="ml-2">
                        {confirmationTasks.length}
                      </Badge>
                    </TabsTrigger>
                    <TabsTrigger value="follow-up">
                      Follow-ups
                      <Badge variant="secondary" className="ml-2">
                        {followUpTasks.length}
                      </Badge>
                    </TabsTrigger>
                    <TabsTrigger value="symptom-check">
                      Symptom Checks
                      <Badge variant="secondary" className="ml-2">
                        {symptomCheckTasks.length}
                      </Badge>
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="all">
                    <TaskList filter="all" onTaskSelect={handleTaskSelect} />
                  </TabsContent>

                  <TabsContent value="confirmation">
                    <TaskList filter="confirmation" onTaskSelect={handleTaskSelect} />
                  </TabsContent>

                  <TabsContent value="follow-up">
                    <TaskList filter="follow-up" onTaskSelect={handleTaskSelect} />
                  </TabsContent>

                  <TabsContent value="symptom-check">
                    <TaskList filter="symptom-check" onTaskSelect={handleTaskSelect} />
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          ) : (
            <AppointmentCalendar
              tasks={tasks}
              mode="tasks"
              onItemSelect={handleTaskSelect}
            />
          )}
        </div>

        {/* Task Detail Panel - Fixed position sidebar */}
        {selectedTask && (
          <div className="fixed right-0 top-16 z-40 h-[calc(100vh-4rem)] w-full border-l border-border bg-card shadow-lg lg:w-[400px]">
            {selectedTask.type === "confirmation" && (
              <ConfirmationCallPanel task={selectedTask} onClose={handleClosePanel} />
            )}
            {selectedTask.type === "follow-up" && (
              <FollowUpPanel task={selectedTask} onClose={handleClosePanel} />
            )}
            {selectedTask.type === "symptom-check" && (
              <SymptomCheckPanel task={selectedTask} onClose={handleClosePanel} />
            )}
          </div>
        )}
      </div>

      <BookAppointmentDialog
        open={bookingOpen}
        onOpenChange={setBookingOpen}
      />
    </div>
  )
}
