import styles from "./styles/vendors.module.css";
import { vendorsRoute } from "./utils/vendorHelpers.mjs";
import DigitalisShell from "../../components/layout/DigitalisShell";

export default function VendorsPage() {
  return (
    <div className={styles.routeRoot}>
      <DigitalisShell initialView={vendorsRoute.initialView} />
    </div>
  );
}
