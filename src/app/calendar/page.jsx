import styles from "./styles/calendar.module.css";
import { calendarRoute } from "./utils/calendarHelpers.mjs";
import DigitalisShell from "../../components/layout/DigitalisShell";

export default function CalendarPage() {
  return (
    <div className={styles.routeRoot}>
      <DigitalisShell initialView={calendarRoute.initialView} />
    </div>
  );
}
