import { ForceUpdateScreen } from "@/components/states/AppStatusScreens";
import { APP_VERSION } from "@/lib/app-status";

// force update preview page
export default function ForceUpdatePreview() {
  return <ForceUpdateScreen current={APP_VERSION} required="2.0.0" />;
}
