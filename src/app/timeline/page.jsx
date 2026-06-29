import styles from "./styles/timeline.module.css";
import { timelineRoute } from "./utils/timelineHelpers.mjs";
import DigitalisShell from "../../components/layout/DigitalisShell";

export default function TimelinePage() {
  return (
    <div className={styles.routeRoot}>
      <DigitalisShell initialView={timelineRoute.initialView} />
    </div>
  );
}
