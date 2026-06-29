import { getDigitalisContext } from "../../../lib/digitalis/core.mjs";
import { renderReactView } from "../../../lib/digitalis/reactRoot.mjs";
import { DashboardPage } from "./DashboardPage.jsx";

function renderDashboard() {
  renderReactView(DashboardPage, { context: getDigitalisContext() });
}

export { renderDashboard };
