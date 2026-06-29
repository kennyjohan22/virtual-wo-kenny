import { getDigitalisContext } from "../../../lib/digitalis/core.mjs";
import { renderReactView } from "../../../lib/digitalis/reactRoot.mjs";
import { SectionsPage } from "./SectionsPage.jsx";

function renderSections() {
  renderReactView(SectionsPage, { context: getDigitalisContext() });
}

export { renderSections };
