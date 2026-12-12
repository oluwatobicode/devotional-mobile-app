import { MaintenanceScreen } from "@/components/states/AppStatusScreens";

// Figma 11.21 · Maintenance. In real use the root layout shows this screen by itself when
// `GET /app-status` says `maintenance: true` (see src/lib/app-status.ts). This route is for
// previewing it: router.push("/maintenance").
export default function MaintenancePreview() {
  return <MaintenanceScreen message="Scheduled maintenance until 2:00 AM WAT." />;
}
