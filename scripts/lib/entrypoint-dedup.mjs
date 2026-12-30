import ts from 'typescript';

/**
 * Tokens that two entry points declare under one name on purpose: a piece of the kit keeps the names
 * of the published piece it stands beside, and an application may load both. Each is its own token,
 * so neither family finds the other's context. A pair is exact, and the gate fails on one that no
 * longer happens.
 */
export const PARALLEL_TOKENS = {
  FOR_COMBOBOX_CONTEXT: ['combobox', 'kit-combobox'],
  FOR_COMBOBOX_OPTION: ['combobox', 'kit-combobox'],
  FOR_CONTEXT_MENU_CONTEXT: ['context-menu', 'kit-context-menu'],
  FOR_HOVER_CARD_CONTEXT: ['hover-card', 'kit-hover-card'],
  FOR_MENU_CONTEXT: ['core-anchored', 'kit-menu'],
  FOR_MENU_CHECKBOX_ITEM: ['kit-menu', 'menu'],
  FOR_MENUBAR_CONTEXT: ['kit-menubar', 'menubar'],
  FOR_MENU_GROUP_CONTEXT: ['kit-menu', 'menu'],
  FOR_MENU_RADIO_GROUP_CONTEXT: ['kit-menu', 'menu'],
  FOR_MENU_RADIO_ITEM: ['kit-menu', 'menu'],
  FOR_POPOVER_CONTEXT: ['kit-popover', 'popover'],
  FOR_RADIO_GROUP_CONTEXT: ['kit-radio-group', 'radio-group'],
  FOR_RADIO: ['kit-radio-group', 'radio-group'],
  FOR_SELECT_CONTEXT: ['kit-select', 'select'],
  FOR_SELECT_OPTION: ['kit-select', 'select'],
  FOR_TABS_CONTEXT: ['kit-tabs', 'tabs'],
  FOR_TIME_PICKER_CONTEXT: ['kit-time-picker', 'time-picker'],
  FOR_TOGGLE_GROUP_CONTEXT: ['kit-toggle-group', 'toggle'],
  FOR_TOOLBAR_CONTEXT: ['kit-toolbar', 'toolbar'],
  FOR_TOOLTIP_CONTEXT: ['kit-tooltip', 'tooltip'],
  FOR_TREE_CONTEXT: ['kit-tree', 'tree'],
  FOR_TREE_ITEM_CONTEXT: ['kit-tree', 'tree'],
  FOR_TREE_NODE_DRAG_CONTEXT: ['kit-tree', 'tree'],
};

/** Whether `files`, the bundles that define `name`, are exactly the pair recorded for it. */
export function isParallelToken(name, files) {
  const pair = PARALLEL_TOKENS[name]?.map((entry) => `forty-cdk-${entry}.mjs`);
  return !!pair && [...files].sort().join() === pair.sort().join();
}

const RAW_ROOT_INJECTABLE = /@Injectable\(\s*\{[^}]*?\bprovidedIn:\s*['"]root['"]/g;

const TOKEN_DEF =
  /(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:\/\*[^*]*\*\/\s*)?new InjectionToken\b/g;

const RAW_TOKEN = /\bnew InjectionToken\b/g;

function isRootInjectable(decorator) {
  const call = decorator.expression;
  if (!ts.isCallExpression(call) || !ts.isIdentifier(call.expression)) return false;
  if (call.expression.text !== 'Injectable') return false;
  const [options] = call.arguments;
  if (!options || !ts.isObjectLiteralExpression(options)) return false;
  return options.properties.some(
    (property) =>
      ts.isPropertyAssignment(property) &&
      ts.isIdentifier(property.name) &&
      property.name.text === 'providedIn' &&
      ts.isStringLiteral(property.initializer) &&
      property.initializer.text === 'root',
  );
}

export function rootSingletonClasses(source, fileName = 'source.ts') {
  const sf = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true);
  const names = [];
  (function visit(node) {
    if (
      ts.isClassDeclaration(node) &&
      node.name &&
      (ts.getDecorators(node) ?? []).some(isRootInjectable)
    ) {
      names.push(node.name.text);
    }
    ts.forEachChild(node, visit);
  })(sf);
  return names;
}

export function rawRootInjectableCount(source) {
  return [...source.matchAll(RAW_ROOT_INJECTABLE)].length;
}

export function tokenDefinitions(bundle) {
  return [...bundle.matchAll(TOKEN_DEF)].map((match) => match[1]);
}

export function rawTokenCount(bundle) {
  return [...bundle.matchAll(RAW_TOKEN)].length;
}
