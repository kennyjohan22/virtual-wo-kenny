import { getDigitalisContext } from "../../../lib/digitalis/core.mjs";
import { renderReactView } from "../../../lib/digitalis/reactRoot.mjs";
import { BudgetPage } from "./BudgetPage.jsx";

function renderBudget() {
  renderReactView(BudgetPage, { context: getDigitalisContext() });
}

export { renderBudget };
