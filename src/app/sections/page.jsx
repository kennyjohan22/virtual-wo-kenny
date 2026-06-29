import styles from "./styles/sections.module.css";
import { sectionsRoute } from "./utils/sectionHelpers.mjs";
import DigitalisShell from "../../components/layout/DigitalisShell";

export default function SectionsRoutePage() {
  return (
    <div className={styles.routeRoot}>
      <DigitalisShell initialView={sectionsRoute.initialView} />
    </div>
  );
}
