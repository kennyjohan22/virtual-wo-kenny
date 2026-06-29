import styles from "./styles/budget.module.css";
import { budgetRoute } from "./utils/budgetHelpers.mjs";
import DigitalisShell from "../../components/layout/DigitalisShell";

export default function BudgetPage() {
  return (
    <div className={styles.routeRoot}>
      <DigitalisShell initialView={budgetRoute.initialView} />
    </div>
  );
}
