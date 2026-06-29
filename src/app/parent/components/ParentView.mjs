import { getDigitalisContext } from "../../../lib/digitalis/core.mjs";
import { renderReactView } from "../../../lib/digitalis/reactRoot.mjs";
import { ParentPage } from "./ParentPage.jsx";

function renderParentView() {
  renderReactView(ParentPage, { context: getDigitalisContext() });
}

export { renderParentView };
