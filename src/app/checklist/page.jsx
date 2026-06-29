import styles from "./styles/checklist.module.css";
import { checklistRoute } from "./utils/checklistHelpers.mjs";
import DigitalisShell from "../../components/layout/DigitalisShell";

export default function ChecklistPage() {
  return (
    <div className={styles.routeRoot}>
      <DigitalisShell initialView={checklistRoute.initialView} />
    </div>
  );
}
