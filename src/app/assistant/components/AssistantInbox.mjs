import { getDigitalisContext } from "../../../lib/digitalis/core.mjs";
import { renderReactView } from "../../../lib/digitalis/reactRoot.mjs";
import { AssistantPage } from "./AssistantPage.jsx";

function renderAssistant() {
  renderReactView(AssistantPage, { context: getDigitalisContext() });
}

export { renderAssistant };
