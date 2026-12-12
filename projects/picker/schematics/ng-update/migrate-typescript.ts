import * as ts from 'typescript';
import {
    ADAPTER_MODULES,
    DATE_TIME_MODULE,
    DATE_TIME_MODULE_EXPORTS,
    isErrorKey,
    MULTI_YEAR_VIEW,
    OPTIONS_PROVIDERS,
    OPTIONS_TOKEN,
    OPTIONS_TOKENS,
    PACKAGE,
    PICKER_TYPE,
    PICKER_TYPES,
    PROVIDE_OPTIONS,
    REMOVED_SYMBOLS,
    RENAMED_MEMBERS,
    RENAMED_PROPERTIES,
    renamedSymbol,
    renameTokens,
    STRICT_FORMAT,
    TODO,
    toNgx,
} from './data';
import { applyEdits, TextEdit } from './edits';
import { AngularCompiler, migrateTemplate } from './migrate-template';

/** The changes of the elements of an array literal, of the arguments of a call or of the properties of an object */
interface ListPlan {
    list: ts.NodeArray<ts.Node>;
    remove: Set<number>;
    replace: Map<number, string>;
    after: Map<number, string[]>;
    append: string[];
}

/** An import of the library in the file */
interface ImportedName {
    imported: string;
    aliased: boolean;
    /** The usages that still name it after the migration */
    remaining: number;
}

export interface TypeScriptResult {
    text: string;
    todos: number;
}

/** Migrates the imports of the library, the code that uses them, its strings and the inline templates */
export function migrateTypeScript(
    fileName: string,
    text: string,
    ng: AngularCompiler,
): TypeScriptResult {
    const newline = text.includes('\r\n') ? '\r\n' : '\n';
    const source = ts.createSourceFile(
        fileName,
        text,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TS,
    );
    const edits: TextEdit[] = [];
    const todos = new Map<number, string[]>();
    const plans = new Map<ts.NodeArray<ts.Node>, ListPlan>();
    const newProviders = new Map<ts.PropertyAssignment, string[]>();
    const added = new Set<string>();
    const names = new Map<string, ImportedName>();
    const namespaces = new Set<string>();
    const skipped = new Set<ts.Node>();

    for (const statement of source.statements) {
        if (!ts.isImportDeclaration(statement) || !isPackage(statement.moduleSpecifier)) continue;
        const bindings = statement.importClause?.namedBindings;
        if (bindings && ts.isNamespaceImport(bindings)) namespaces.add(bindings.name.text);
        if (bindings && ts.isNamedImports(bindings)) {
            for (const element of bindings.elements) {
                const imported = (element.propertyName ?? element.name).text;
                names.set(element.name.text, {
                    imported,
                    aliased: !!element.propertyName,
                    remaining: 0,
                });
            }
        }
    }

    const edit = (node: ts.Node, replacement: string) =>
        edits.push({ start: node.getStart(), end: node.getEnd(), text: replacement });

    const todo = (node: ts.Node, message: string) => {
        const messages = todos.get(node.getStart()) ?? [];
        if (!messages.includes(message)) messages.push(message);
        todos.set(node.getStart(), messages);
    };

    const planOf = (list: ts.NodeArray<ts.Node>) => {
        let plan = plans.get(list);
        if (!plan) {
            plan = { list, remove: new Set(), replace: new Map(), after: new Map(), append: [] };
            plans.set(list, plan);
        }
        return plan;
    };

    /** The array literal that has the node as an element, a spread element too */
    const elementOf = (
        node: ts.Node,
    ): { list: ts.NodeArray<ts.Expression>; index: number } | null => {
        const element = node.parent && ts.isSpreadElement(node.parent) ? node.parent : node;
        if (!element.parent || !ts.isArrayLiteralExpression(element.parent)) return null;
        return {
            list: element.parent.elements,
            index: element.parent.elements.indexOf(element as ts.Expression),
        };
    };

    /** `importProvidersFrom(...)` that has the node as an argument */
    const importProvidersCall = (node: ts.Node): ts.CallExpression | null => {
        const call = node.parent;
        return call &&
            ts.isCallExpression(call) &&
            call.arguments.includes(node as ts.Expression) &&
            ts.isIdentifier(call.expression) &&
            call.expression.text === 'importProvidersFrom'
            ? call
            : null;
    };

    const callProviders = new Map<ts.CallExpression, string[]>();

    const removeElement = (node: ts.Node): boolean => {
        const element = elementOf(node);
        if (!element) return false;
        planOf(element.list).remove.add(element.index);
        return true;
    };

    /**
     * A module in `importProvidersFrom()`: the call goes away when it has only the modules of the library,
     * the providers of the adapters take its place
     */
    const migrateModuleArgument = (
        node: ts.Identifier,
        call: ts.CallExpression,
        provider: string | null,
    ): boolean => {
        const element = elementOf(call);
        const onlyModules = call.arguments.every(argument => {
            const imported = ts.isIdentifier(argument)
                ? names.get(argument.text)?.imported
                : undefined;
            return (
                imported === DATE_TIME_MODULE ||
                (!!imported && Object.hasOwn(ADAPTER_MODULES, imported))
            );
        });
        if (onlyModules) {
            if (!element && !(call.arguments.length === 1 && provider)) return false;
            callProviders.set(call, [
                ...(callProviders.get(call) ?? []),
                ...(provider ? [provider] : []),
            ]);
            return true;
        }
        if (provider && !element) return false;
        planOf(call.arguments).remove.add(call.arguments.indexOf(node));
        if (provider && element) {
            const after = planOf(element.list).after;
            after.set(element.index, [...(after.get(element.index) ?? []), provider]);
        }
        return true;
    };

    const migrateDateTimeModule = (node: ts.Identifier): boolean => {
        const call = importProvidersCall(node);
        if (call) return migrateModuleArgument(node, call, null);
        const element = elementOf(node);
        if (!element || element.list[element.index] !== node) return false;
        planOf(element.list).replace.set(element.index, DATE_TIME_MODULE_EXPORTS.join(', '));
        DATE_TIME_MODULE_EXPORTS.forEach(name => added.add(name));
        return true;
    };

    const migrateAdapterModule = (node: ts.Identifier, provide: string): boolean => {
        const provider = `${provide}()`;
        const call = importProvidersCall(node);
        if (call) {
            if (!migrateModuleArgument(node, call, provider)) return false;
            added.add(provide);
            return true;
        }
        // `imports: [OwlNativeDateTimeModule]` of a decorator or of TestBed: the provider goes to `providers`
        const element = elementOf(node);
        const importsProperty = node.parent?.parent;
        if (
            !element ||
            !node.parent ||
            !ts.isArrayLiteralExpression(node.parent) ||
            !importsProperty ||
            !ts.isPropertyAssignment(importsProperty) ||
            propertyName(importsProperty) !== 'imports' ||
            !ts.isObjectLiteralExpression(importsProperty.parent)
        ) {
            return false;
        }
        const providers = importsProperty.parent.properties.find(
            property => propertyName(property) === 'providers',
        );
        if (
            providers &&
            !(
                ts.isPropertyAssignment(providers) &&
                ts.isArrayLiteralExpression(providers.initializer)
            )
        ) {
            return false;
        }
        planOf(element.list).remove.add(element.index);
        if (providers)
            planOf((providers.initializer as ts.ArrayLiteralExpression).elements).append.push(
                provider,
            );
        else
            newProviders.set(importsProperty, [
                ...(newProviders.get(importsProperty) ?? []),
                provider,
            ]);
        added.add(provide);
        return true;
    };

    /** Migrates a usage of an import of the library. Returns whether the usage is taken away: the file names it no more */
    const migrateUsage = (node: ts.Identifier, name: ImportedName): boolean => {
        const { imported } = name;
        if (imported === DATE_TIME_MODULE) {
            if (migrateDateTimeModule(node)) return true;
            todo(
                node,
                `${DATE_TIME_MODULE} is removed: import ${DATE_TIME_MODULE_EXPORTS.join(', ')} where they are used.`,
            );
            return false;
        }
        if (Object.hasOwn(ADAPTER_MODULES, imported)) {
            if (migrateAdapterModule(node, ADAPTER_MODULES[imported])) return true;
            todo(
                node,
                `${imported} is removed: add ${ADAPTER_MODULES[imported]}() to the providers.`,
            );
            return false;
        }
        const call =
            node.parent && ts.isCallExpression(node.parent) && node.parent.expression === node
                ? node.parent
                : null;
        if (Object.hasOwn(REMOVED_SYMBOLS, imported)) {
            if (removeElement(call ?? node)) return true;
            todo(call ?? node, REMOVED_SYMBOLS[imported]);
            return false;
        }
        if (imported === PROVIDE_OPTIONS && call && call.arguments.length === 0) {
            if (removeElement(call)) return true;
            todo(
                call,
                `${PROVIDE_OPTIONS}() without options is removed, the picker needs a date adapter only.`,
            );
        }
        const [options] = call && OPTIONS_PROVIDERS.includes(imported) ? call.arguments : [];
        if (options && ts.isObjectLiteralExpression(options)) {
            const index = options.properties.findIndex(
                property => propertyName(property) === STRICT_FORMAT,
            );
            // Without other options the call adds nothing: it goes away from its array
            if (index >= 0 && options.properties.length === 1 && removeElement(options.parent))
                return true;
            if (index >= 0) planOf(options.properties).remove.add(index);
        }
        if (imported === OPTIONS_TOKENS) {
            const access = node.parent;
            if (access && ts.isPropertyAccessExpression(access) && access.expression === node) {
                const token = access.name.text;
                if (token === 'all' || token === 'multiYear') {
                    edit(access, OPTIONS_TOKEN);
                    added.add(OPTIONS_TOKEN);
                    if (token === 'multiYear')
                        todo(
                            access,
                            `the options of the multi-year view are in .multiYear of ${OPTIONS_TOKEN}.`,
                        );
                    return true;
                }
            }
            todo(node, `${OPTIONS_TOKENS} is removed: use ${OPTIONS_TOKEN}.`);
            return false;
        }
        const renamed = renamedSymbol(imported);
        if (renamed && !name.aliased) edit(node, renamed);
        const access = node.parent;
        const member =
            access && ts.isPropertyAccessExpression(access) && access.expression === node
                ? RENAMED_MEMBERS[imported]?.[access.name.text]
                : undefined;
        if (member) edit((access as ts.PropertyAccessExpression).name, member);
        return false;
    };

    const visit = (node: ts.Node): void => {
        if (ts.isImportDeclaration(node) || skipped.has(node)) return;
        if (
            ts.isExportDeclaration(node) &&
            node.moduleSpecifier &&
            isPackage(node.moduleSpecifier)
        ) {
            migrateReExport(node);
            return;
        }
        if (ts.isDecorator(node)) migrateDecorator(node);
        if (ts.isIdentifier(node)) {
            const name = names.get(node.text);
            if (name && isUsage(node)) {
                if (!migrateUsage(node, name)) name.remaining++;
            } else if (isErrorKey(node.text)) {
                edit(node, toNgx(node.text));
            } else if (Object.hasOwn(RENAMED_PROPERTIES, node.text)) {
                edit(node, RENAMED_PROPERTIES[node.text]);
            }
        }
        if (
            ts.isPropertyAccessExpression(node) &&
            ts.isIdentifier(node.expression) &&
            namespaces.has(node.expression.text) &&
            ts.isIdentifier(node.name)
        ) {
            migrateNamespaceMember(node.name);
        }
        if (
            ts.isQualifiedName(node) &&
            ts.isIdentifier(node.left) &&
            namespaces.has(node.left.text)
        ) {
            migrateNamespaceMember(node.right);
        }
        if (
            ts.isStringLiteral(node) ||
            ts.isNoSubstitutionTemplateLiteral(node) ||
            ts.isTemplateHead(node) ||
            ts.isTemplateMiddle(node) ||
            ts.isTemplateTail(node)
        ) {
            const raw = node.getText();
            // A view of the calendar: startView = 'multi-years'
            const renamed =
                node.text === MULTI_YEAR_VIEW[0]
                    ? raw.replace(...MULTI_YEAR_VIEW)
                    : Object.hasOwn(PICKER_TYPES, node.text) && isPickerType(node)
                      ? raw.replace(node.text, PICKER_TYPES[node.text])
                      : renameTokens(raw);
            if (renamed !== raw) edit(node, renamed);
        }
        ts.forEachChild(node, visit);
    };

    const removed = (name: string) => `${name} is removed, see the migration guide of ${PACKAGE}.`;

    const migrateNamespaceMember = (member: ts.Identifier) => {
        if (isTakenAway(member.text)) {
            todo(member.parent, removed(member.text));
            return;
        }
        const renamed = renamedSymbol(member.text);
        if (renamed) edit(member, renamed);
        skipped.add(member);
    };

    const migrateReExport = (node: ts.ExportDeclaration) => {
        if (!node.exportClause || !ts.isNamedExports(node.exportClause)) return;
        for (const element of node.exportClause.elements) {
            const exported = element.propertyName ?? element.name;
            if (!ts.isIdentifier(exported)) continue;
            const renamed = renamedSymbol(exported.text);
            if (isTakenAway(exported.text)) {
                todo(element, removed(exported.text));
            } else if (renamed) {
                edit(exported, renamed);
            }
        }
    };

    /** The inline template of a component: its strings are migrated as a template */
    const migrateDecorator = (decorator: ts.Decorator) => {
        const call = decorator.expression;
        if (
            !ts.isCallExpression(call) ||
            !ts.isIdentifier(call.expression) ||
            call.expression.text !== 'Component'
        )
            return;
        const [metadata] = call.arguments;
        if (!metadata || !ts.isObjectLiteralExpression(metadata)) return;
        for (const property of metadata.properties) {
            if (!ts.isPropertyAssignment(property) || propertyName(property) !== 'template')
                continue;
            const template = property.initializer;
            if (!ts.isStringLiteral(template) && !ts.isNoSubstitutionTemplateLiteral(template))
                continue;
            const raw = template.getText();
            const migrated = migrateTemplate(raw.slice(1, -1), ng);
            if (migrated !== raw.slice(1, -1)) edit(template, raw[0] + migrated + raw[0]);
            skipped.add(template);
        }
    };

    ts.forEachChild(source, visit);

    for (const [call, providers] of callProviders) {
        const element = elementOf(call);
        if (!element) edit(call, providers[0]);
        else if (providers.length)
            planOf(element.list).replace.set(element.index, providers.join(', '));
        else planOf(element.list).remove.add(element.index);
    }
    for (const plan of plans.values()) edits.push(...listEdits(plan));
    for (const [property, providers] of newProviders) {
        const lineStart = text.lastIndexOf('\n', property.getStart()) + 1;
        const indent = text.slice(lineStart, property.getStart());
        const separator = /^\s*$/.test(indent) ? `,${newline}${indent}` : ', ';
        edits.push({
            start: property.getEnd(),
            end: property.getEnd(),
            text: `${separator}providers: [${providers.join(', ')}]`,
        });
    }
    edits.push(...importEdits(source, names, added, newline));
    for (const [position, messages] of todos) {
        edits.push({
            start: position,
            end: position,
            text: messages.map(message => `/* ${TODO}: ${message} */ `).join(''),
        });
    }

    return {
        text: applyEdits(text, edits),
        todos: [...todos.values()].reduce((count, messages) => count + messages.length, 0),
    };
}

/** The type of the values of pickerType, before and after the migration */
const PICKER_TYPE_TYPE = /\b(Ngx)?PickerType\b/;

/**
 * Whether a string is a value of pickerType: the one of a pickerType property or of setInput('pickerType', …),
 * a value compared with pickerType or switched on it, a value of the type PickerType
 */
function isPickerType(node: ts.Node): boolean {
    const parent = node.parent;
    const namesPickerType = (expression: ts.Node) =>
        /\bpickerType(\(\))?$/.test(expression.getText());
    if (ts.isPropertyAssignment(parent))
        return parent.initializer === node && propertyName(parent) === PICKER_TYPE;
    if (ts.isBinaryExpression(parent)) {
        const other = parent.left === node ? parent.right : parent.left;
        return /^[!=]==?$/.test(parent.operatorToken.getText()) && namesPickerType(other);
    }
    if (ts.isCaseClause(parent)) return namesPickerType(parent.parent.parent.expression);
    if (ts.isCallExpression(parent)) {
        const [name, value] = parent.arguments;
        return (
            (value === node && ts.isStringLiteral(name) && name.text === PICKER_TYPE) ||
            (parent.typeArguments?.some(type => PICKER_TYPE_TYPE.test(type.getText())) ?? false)
        );
    }
    if (ts.isAsExpression(parent) || ts.isSatisfiesExpression(parent))
        return PICKER_TYPE_TYPE.test(parent.type.getText());
    if (ts.isConditionalExpression(parent) || ts.isParenthesizedExpression(parent))
        return isPickerType(parent);
    if (
        ts.isVariableDeclaration(parent) ||
        ts.isPropertyDeclaration(parent) ||
        ts.isParameter(parent)
    ) {
        return (
            parent.initializer === node &&
            !!parent.type &&
            PICKER_TYPE_TYPE.test(parent.type.getText())
        );
    }
    return false;
}

/** An export that the migration takes away from the code, it is not renamed */
function isTakenAway(name: string): boolean {
    return (
        name === DATE_TIME_MODULE ||
        name === OPTIONS_TOKENS ||
        Object.hasOwn(ADAPTER_MODULES, name) ||
        Object.hasOwn(REMOVED_SYMBOLS, name)
    );
}

function isPackage(specifier: ts.Expression): boolean {
    return ts.isStringLiteral(specifier) && specifier.text === PACKAGE;
}

function propertyName(property: ts.ObjectLiteralElementLike): string | null {
    const name = property.name;
    return name && (ts.isIdentifier(name) || ts.isStringLiteral(name)) ? name.text : null;
}

/** An identifier that names an import: not the name of a property or of a declaration */
function isUsage(node: ts.Identifier): boolean {
    const parent = node.parent;
    if (!parent) return false;
    if (ts.isPropertyAccessExpression(parent) || ts.isQualifiedName(parent)) {
        return ts.isPropertyAccessExpression(parent)
            ? parent.expression === node
            : parent.left === node;
    }
    if (
        ts.isImportSpecifier(parent) ||
        ts.isExportSpecifier(parent) ||
        ts.isImportClause(parent) ||
        ts.isNamespaceImport(parent) ||
        ts.isPropertyAssignment(parent) ||
        ts.isPropertySignature(parent) ||
        ts.isPropertyDeclaration(parent) ||
        ts.isMethodDeclaration(parent) ||
        ts.isMethodSignature(parent) ||
        ts.isGetAccessorDeclaration(parent) ||
        ts.isSetAccessorDeclaration(parent) ||
        ts.isEnumMember(parent)
    ) {
        return false;
    }
    return !(
        (ts.isVariableDeclaration(parent) ||
            ts.isParameter(parent) ||
            ts.isBindingElement(parent)) &&
        parent.name === node
    );
}

/** The edits of an array literal or of the arguments of a call: the removed elements go with their commas */
function listEdits(plan: ListPlan): TextEdit[] {
    const { list, remove, replace, after, append } = plan;
    const edits: TextEdit[] = [];
    const kept = list.map((_, index) => index).filter(index => !remove.has(index));
    const lastKept = kept.length ? kept[kept.length - 1] : -1;

    for (const index of kept) {
        const element = list[index];
        const suffix = [...(after.get(index) ?? []), ...(index === lastKept ? append : [])];
        const tail = suffix.map(item => `, ${item}`).join('');
        if (replace.has(index))
            edits.push({
                start: element.getStart(),
                end: element.getEnd(),
                text: replace.get(index)! + tail,
            });
        else if (tail) edits.push({ start: element.getEnd(), end: element.getEnd(), text: tail });
    }
    for (const index of remove) {
        if (index < lastKept)
            edits.push({
                start: list[index].getStart(),
                end: list[index + 1].getStart(),
                text: '',
            });
    }
    if (list.length && lastKept < list.length - 1) {
        const start = lastKept >= 0 ? list[lastKept].getEnd() : list[0].getStart();
        // An emptied list loses its trailing comma too
        const end =
            lastKept < 0 && list.hasTrailingComma ? list.end : list[list.length - 1].getEnd();
        edits.push({ start, end, text: lastKept >= 0 ? '' : append.join(', ') });
    } else if (!list.length && append.length) {
        edits.push({ start: list.pos, end: list.pos, text: append.join(', ') });
    }
    return edits;
}

/** The local name of an import specifier: `type A as B` is `B` */
const localOf = (specifier: string) =>
    specifier
        .replace(/^type /, '')
        .split(' as ')
        .pop()!;

/**
 * The imports of the library take the new names, lose the removed ones and get the added ones.
 * Two old names may have one new name (DateView, DateViewType): the file imports it once, as a value when one is.
 */
function importEdits(
    source: ts.SourceFile,
    names: Map<string, ImportedName>,
    added: Set<string>,
    newline: string,
): TextEdit[] {
    const declarations: {
        bindings: ts.NamedImports;
        statement: ts.ImportDeclaration;
        hasDefault: boolean;
        typeOnly: boolean;
        specifiers: string[];
    }[] = [];
    let toAdd = [...added];
    for (const statement of source.statements) {
        if (!ts.isImportDeclaration(statement) || !isPackage(statement.moduleSpecifier)) continue;
        const clause = statement.importClause;
        const bindings = clause?.namedBindings;
        if (!clause || !bindings || !ts.isNamedImports(bindings)) continue;

        const specifiers: string[] = [];
        for (const element of bindings.elements) {
            const local = element.name.text;
            const name = names.get(local)!;
            const prefix = element.isTypeOnly ? 'type ' : '';
            const renamed = renamedSymbol(name.imported);
            const takenAway = isTakenAway(name.imported);
            if ((takenAway || name.imported === PROVIDE_OPTIONS) && name.remaining === 0) continue;
            if (renamed && !takenAway) {
                specifiers.push(prefix + (name.aliased ? `${renamed} as ${local}` : renamed));
            } else {
                specifiers.push(element.getText());
            }
        }
        const typeOnly = clause.phaseModifier === ts.SyntaxKind.TypeKeyword;
        // The added names are values: an `import type` cannot have them
        if (!typeOnly) {
            const present = new Set(specifiers.map(localOf));
            specifiers.push(...toAdd.filter(name => !present.has(name)));
            toAdd = [];
        }
        declarations.push({ bindings, statement, hasDefault: !!clause.name, typeOnly, specifiers });
    }

    const values = new Set(
        declarations.flatMap(({ typeOnly, specifiers }) =>
            typeOnly
                ? []
                : specifiers.filter(specifier => !specifier.startsWith('type ')).map(localOf),
        ),
    );
    const imported = new Set<string>();
    const edits: TextEdit[] = [];
    for (const { bindings, statement, hasDefault, typeOnly, specifiers } of declarations) {
        const unique = specifiers.filter(specifier => {
            const local = localOf(specifier);
            const isType = typeOnly || specifier.startsWith('type ');
            if ((isType && values.has(local)) || imported.has(local)) return false;
            imported.add(local);
            return true;
        });

        const original = bindings.elements.map(element => element.getText());
        if (
            unique.length === original.length &&
            unique.every((specifier, index) => specifier === original[index])
        )
            continue;
        if (!unique.length && !hasDefault) {
            const end = statement.getEnd();
            edits.push({
                start: statement.getStart(),
                end: source.text.startsWith(newline, end) ? end + newline.length : end,
                text: '',
            });
            continue;
        }
        const raw = bindings.getText();
        let replacement: string;
        if (raw.includes('\n')) {
            const first = bindings.elements[0];
            const lineStart =
                source.text.lastIndexOf('\n', first ? first.getStart() : bindings.getStart()) + 1;
            const indent = first ? source.text.slice(lineStart, first.getStart()) : '  ';
            const closing = source.text.slice(
                source.text.lastIndexOf('\n', bindings.getEnd() - 1) + 1,
                bindings.getEnd() - 1,
            );
            replacement = `{${newline}${unique.map(specifier => indent + specifier).join(`,${newline}`)}${newline}${closing}}`;
        } else {
            replacement = `{ ${unique.join(', ')} }`;
        }
        edits.push({ start: bindings.getStart(), end: bindings.getEnd(), text: replacement });
    }
    return edits;
}
