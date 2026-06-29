import styles from "./styles/dashboard.module.css";
import { dashboardRoute } from "./utils/dashboardHelpers.mjs";
import DigitalisShell from "../../components/layout/DigitalisShell";

export default function DashboardPage() {
  return (
    <div className={styles.routeRoot}>
      <DigitalisShell initialView={dashboardRoute.initialView} />
    </div>
  );
}
