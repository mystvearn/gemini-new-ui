"use client"

import { WorkspaceProvider, useWorkspace } from "./workspace-context"
import { Header } from "./header"
import { FrontDeskView } from "./front-desk-view"
import { CareHubView } from "./care-hub-view"

function DashboardContent() {
  const { currentView } = useWorkspace()

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="flex-1">
        {currentView === "front-desk" ? <FrontDeskView /> : <CareHubView />}
      </main>
    </div>
  )
}

export function Dashboard() {
  return (
    <WorkspaceProvider>
      <DashboardContent />
    </WorkspaceProvider>
  )
}
