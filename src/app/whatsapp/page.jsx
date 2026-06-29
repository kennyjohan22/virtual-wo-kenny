import styles from "./styles/whatsapp.module.css";
import { whatsappRoute } from "./utils/whatsappHelpers.mjs";
import DigitalisShell from "../../components/layout/DigitalisShell";

export default function WhatsAppPage() {
  return (
    <div className={styles.routeRoot}>
      <DigitalisShell initialView={whatsappRoute.initialView} />
    </div>
  );
}
