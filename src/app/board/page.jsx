import styles from "./styles/board.module.css";
import { boardRoute } from "./utils/boardHelpers.mjs";
import DigitalisShell from "../../components/layout/DigitalisShell";

export default function BoardPage() {
  return (
    <div className={styles.routeRoot}>
      <DigitalisShell initialView={boardRoute.initialView} />
    </div>
  );
}
