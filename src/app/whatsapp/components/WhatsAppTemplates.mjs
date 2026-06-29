import { getDigitalisContext } from "../../../lib/digitalis/core.mjs";
import { renderReactView } from "../../../lib/digitalis/reactRoot.mjs";
import { WhatsAppPage } from "./WhatsAppPage.jsx";

function renderWhatsApp() {
  renderReactView(WhatsAppPage, { context: getDigitalisContext() });
}

export { renderWhatsApp };
