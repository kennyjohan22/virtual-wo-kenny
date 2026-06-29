import styles from "./styles/guests.module.css";
import { guestsRoute } from "./utils/guestHelpers.mjs";
import DigitalisShell from "../../components/layout/DigitalisShell";

export default function GuestsPage() {
  return (
    <div className={styles.routeRoot}>
      <DigitalisShell initialView={guestsRoute.initialView} />
    </div>
  );
}
