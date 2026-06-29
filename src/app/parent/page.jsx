import styles from "./styles/parent.module.css";
import { parentRoute } from "./utils/parentHelpers.mjs";
import DigitalisShell from "../../components/layout/DigitalisShell";

export default function ParentPage() {
  return (
    <div className={styles.routeRoot}>
      <DigitalisShell initialView={parentRoute.initialView} />
    </div>
  );
}
