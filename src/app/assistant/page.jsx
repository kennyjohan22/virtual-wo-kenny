import styles from "./styles/assistant.module.css";
import { assistantRoute } from "./utils/assistantHelpers.mjs";
import DigitalisShell from "../../components/layout/DigitalisShell";

export default function AssistantPage() {
  return (
    <div className={styles.routeRoot}>
      <DigitalisShell initialView={assistantRoute.initialView} />
    </div>
  );
}
