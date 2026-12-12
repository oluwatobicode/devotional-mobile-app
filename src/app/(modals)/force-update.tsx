import { ForceUpdateScreen } from "@/components/states/AppStatusScreens";
import { APP_VERSION } from "@/lib/app-status";

// Figma 11.20 · Force update. In real use the root layout shows this screen by itself when
// `GET /app-status` says the app is too old (see src/lib/app-status.ts). This route is for
// previewing it: router.push("/force-update").
export default function ForceUpdatePreview() {
  return <ForceUpdateScreen current={APP_VERSION} required="2.0.0" />;
}
