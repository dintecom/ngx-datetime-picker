import type { logging } from '@angular-devkit/core';
import type { DirEntry, Rule, Tree } from '@angular-devkit/schematics';
import { DIALOG_CONTAINER, PACKAGE, renameTokens, TODO } from './data';
import { AngularCompiler, loadCompiler, migrateTemplate } from './migrate-template';
import { migrateTypeScript } from './migrate-typescript';

/** The folders that have no code of the application */
const SKIPPED_FOLDERS = new Set([
    'node_modules',
    'dist',
    'out-tsc',
    'coverage',
    'tmp',
    '.angular',
    '.git',
    '.nx',
    '.cache',
]);

const STYLES = /\.(css|scss|sass|less)$/;

/** A text with an old name of the library in it: `owlDateTime`, `owl-dt-`, `OwlDateTime`, `OWL_`. Not `allowList` */
const OLD_NAME = /owl[-A-Z]|Owl|OWL_/;

/** The stylesheet of the picker up to 22.3: the components bring their styles now */
const OLD_STYLESHEET = `${PACKAGE}/assets/style/picker.min.css`;

/** An `@use`, `@import` or `@forward` of the old stylesheet in a stylesheet: its whole line */
const OLD_STYLESHEET_IMPORT =
    /^[ \t]*@(?:use|import|forward)\b[^;\n]*@dintecom\/ngx-datetime-picker\/assets\/style\/picker\.min\.css[^;\n]*;?[ \t]*(?:\r?\n)?/gm;

const BYTE_ORDER_MARK = '\uFEFF';

/** The file starts with the byte order mark of UTF-8 */
function hasByteOrderMark(tree: Tree, path: string): boolean {
    const bytes = tree.read(path);
    return !!bytes && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;
}

/** `ng update` to 22.4: the prefix `Ngx` instead of `Owl`, and the API of 22.3 instead of the one of 22.2 */
export function migrate(): Rule {
    return async (tree, context) => {
        migrateTree(tree, context.logger, await loadCompiler());
        await removeOldStylesheet(tree, context.logger);
    };
}

export function migrateTree(tree: Tree, logger: logging.LoggerApi, ng: AngularCompiler): void {
    let changed = 0;
    let todos = 0;
    let stylesheetImports = 0;
    const dialogContainers: string[] = [];

    for (const path of files(tree.root)) {
        const isTypeScript = path.endsWith('.ts') && !path.endsWith('.d.ts');
        // Only the code is read: the text of a binary file, as an image, cannot be decoded
        if (!isTypeScript && !path.endsWith('.html') && !STYLES.test(path)) continue;
        const text = tree.readText(path);
        const importsOldStylesheet = STYLES.test(path) && text.includes(OLD_STYLESHEET);
        if (
            !OLD_NAME.test(text) &&
            !(isTypeScript && text.includes(PACKAGE)) &&
            !importsOldStylesheet
        ) {
            continue;
        }

        let migrated: string;
        if (isTypeScript) {
            const result = migrateTypeScript(path, text, ng);
            migrated = result.text;
            todos += result.todos;
        } else if (path.endsWith('.html')) {
            migrated = migrateTemplate(text, ng);
        } else {
            migrated = renameTokens(
                text.replace(OLD_STYLESHEET_IMPORT, () => {
                    stylesheetImports++;
                    return '';
                }),
            );
        }
        if (migrated.includes(DIALOG_CONTAINER)) dialogContainers.push(path);
        if (migrated !== text) {
            // readText() drops the byte order mark: the file keeps it
            tree.overwrite(
                path,
                hasByteOrderMark(tree, path) ? BYTE_ORDER_MARK + migrated : migrated,
            );
            changed++;
        }
    }

    logger.info(`${PACKAGE}: ${changed} file(s) migrated to the Ngx names.`);
    if (stylesheetImports) {
        logger.info(
            `${stylesheetImports} import(s) of picker.min.css taken out: the components bring their styles.`,
        );
    }
    if (todos) {
        logger.warn(`${todos} place(s) need a change by hand: search for "${TODO}".`);
    }
    if (dialogContainers.length) {
        logger.warn(
            `The dialog of the picker is a CDK dialog, its container is cdk-dialog-container: ` +
                `${DIALOG_CONTAINER} is in ${dialogContainers.join(', ')}.`,
        );
    }
    logger.info(
        'The inputs of the components are signals and the date adapters have another contract: ' +
            'see https://github.com/dintecom/ngx-datetime-picker/blob/master/MIGRATION_GUIDE.md',
    );
}

/**
 * Takes the old stylesheet out of the styles of the targets in angular.json, a string or an `input`.
 * Without the workspace utilities of the Angular CLI it asks for it.
 */
export async function removeOldStylesheet(tree: Tree, logger: logging.LoggerApi): Promise<void> {
    let utility: typeof import('@schematics/angular/utility');
    try {
        utility = await import('@schematics/angular/utility');
    } catch {
        logger.warn(
            `Take ${OLD_STYLESHEET} out of the styles of angular.json: the components bring their styles.`,
        );
        return;
    }
    let workspace: Awaited<ReturnType<typeof utility.readWorkspace>>;
    try {
        workspace = await utility.readWorkspace(tree);
    } catch {
        // No angular.json: the project is not one of the Angular CLI
        return;
    }

    let removed = 0;
    for (const project of workspace.projects.values()) {
        for (const target of project.targets.values()) {
            for (const options of [target.options, ...Object.values(target.configurations ?? {})]) {
                const styles = options?.['styles'];
                if (!options || !Array.isArray(styles)) continue;
                const kept = styles.filter(style => !isOldStylesheet(style));
                if (kept.length !== styles.length) {
                    removed += styles.length - kept.length;
                    options['styles'] = kept;
                }
            }
        }
    }
    if (removed) {
        await utility.writeWorkspace(tree, workspace);
        logger.info(
            `picker.min.css taken out of the styles of angular.json: the components bring their styles.`,
        );
    }
}

/** An entry of the styles of a target: a path or `{ input }` */
function isOldStylesheet(style: unknown): boolean {
    const path =
        typeof style === 'string'
            ? style
            : typeof style === 'object' && style !== null && 'input' in style
              ? style.input
              : null;
    return typeof path === 'string' && path.endsWith(OLD_STYLESHEET);
}

function* files(directory: DirEntry): Generator<string> {
    for (const file of directory.subfiles) yield `${directory.path}/${file}`.replace(/^\/+/, '/');
    for (const folder of directory.subdirs) {
        if (!SKIPPED_FOLDERS.has(folder)) yield* files(directory.dir(folder));
    }
}
