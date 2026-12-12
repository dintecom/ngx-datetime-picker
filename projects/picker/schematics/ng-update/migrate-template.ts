import type * as compilerModule from '@angular/compiler';
import {
    ATTRIBUTES,
    ELEMENTS,
    EXPORT_AS,
    MULTI_YEAR_VIEW,
    PICKER_TYPE,
    PICKER_TYPE_OWNERS,
    PICKER_TYPES,
    RENAMED_INPUTS,
    RENAMED_OUTPUTS,
    renameTokens,
    START_VIEW,
    STRICT_FORMAT,
    STRICT_FORMAT_OWNER,
    SWAPPED_EXPORT_AS,
    toNgx,
} from './data';
import { applyEdits, TextEdit } from './edits';

export type AngularCompiler = typeof compilerModule;

/** `@angular/compiler` is an ES module: a schematic in CommonJS loads it with `import()` */
export const loadCompiler = (): Promise<AngularCompiler> => import('@angular/compiler');

/** Renames the elements, the attributes, the outputs and the `exportAs` names of the library in a template */
export function migrateTemplate(template: string, ng: AngularCompiler): string {
    const { nodes } = ng.parseTemplate(template, 'template.html', {
        preserveWhitespaces: true,
        leadingTriviaChars: [],
    });
    const edits: TextEdit[] = [];
    const seen = new Set<number>();

    /** Replaces `from` with `to` at the first place in the span: a node of an inline template is in its element too */
    const replaceIn = (
        span: compilerModule.ParseSourceSpan | null | undefined,
        from: string,
        to: string,
        skip = 0,
    ) => {
        if (!span) return;
        const index = template.indexOf(from, span.start.offset + skip);
        if (index < 0 || index + from.length > span.end.offset || seen.has(index)) return;
        seen.add(index);
        edits.push({ start: index, end: index + from.length, text: to });
    };

    /** Removes an attribute with the whitespace before it */
    const remove = (span: compilerModule.ParseSourceSpan) => {
        const start =
            span.start.offset -
            (/\s*$/.exec(template.slice(0, span.start.offset))?.[0].length ?? 0);
        if (seen.has(start)) return;
        seen.add(start);
        edits.push({ start, end: span.end.offset, text: '' });
    };

    /** The values of pickerType: the one of an attribute, the strings in a binding (`wide ? 'both' : 'calendar'`) */
    const renamePickerTypes = (
        attribute: compilerModule.TmplAstTextAttribute | compilerModule.TmplAstBoundAttribute,
    ) => {
        const span = attribute.valueSpan;
        if (!span) return;
        const text = template.slice(span.start.offset, span.end.offset);
        if (attribute instanceof ng.TmplAstTextAttribute) {
            if (Object.hasOwn(PICKER_TYPES, text.trim()))
                replaceIn(span, text.trim(), PICKER_TYPES[text.trim()]);
            return;
        }
        for (const match of text.matchAll(/(['"])(both|calendar|timer)\1/g)) {
            const start = span.start.offset + match.index + 1;
            if (seen.has(start)) continue;
            seen.add(start);
            edits.push({ start, end: start + match[2].length, text: PICKER_TYPES[match[2]] });
        }
    };

    const migrateNode = (
        node: compilerModule.TmplAstElement | compilerModule.TmplAstTemplate,
        tagName: string | null,
    ) => {
        const attributes = [...node.attributes, ...node.inputs];
        const attributeNames = attributes.map(attribute => attribute.name);
        if (tagName && ELEMENTS.includes(tagName)) {
            replaceIn(node.startSourceSpan, tagName, toNgx(tagName), 1);
            const end = node.endSourceSpan;
            if (
                end &&
                end.start.offset !== node.startSourceSpan.start.offset &&
                template.startsWith('</', end.start.offset)
            ) {
                replaceIn(end, tagName, toNgx(tagName), 2);
            }
        }
        for (const attribute of attributes) {
            if (ATTRIBUTES.includes(attribute.name)) {
                replaceIn(
                    attribute.keySpan ?? attribute.sourceSpan,
                    attribute.name,
                    toNgx(attribute.name),
                );
            } else if (
                attribute.name === STRICT_FORMAT &&
                attributeNames.includes(STRICT_FORMAT_OWNER)
            ) {
                remove(attribute.sourceSpan);
            } else if (tagName && ELEMENTS.includes(tagName)) {
                const input = RENAMED_INPUTS.find(
                    ([owners, from]) => attribute.name === from && owners.includes(tagName),
                );
                if (input) replaceIn(attribute.keySpan ?? attribute.sourceSpan, input[1], input[2]);
                if (attribute.name === START_VIEW)
                    replaceIn(attribute.valueSpan, ...MULTI_YEAR_VIEW);
                if (attribute.name === PICKER_TYPE && PICKER_TYPE_OWNERS.includes(tagName))
                    renamePickerTypes(attribute);
            }
        }
        for (const output of node.outputs) {
            const renamed = RENAMED_OUTPUTS.find(
                ([owner, from]) =>
                    output.name === from && (tagName === owner || attributeNames.includes(owner)),
            );
            if (renamed) replaceIn(output.keySpan, renamed[1], renamed[2]);
        }
        for (const reference of node.references) {
            const swapped = SWAPPED_EXPORT_AS.find(
                ([element, from]) => tagName === element && reference.value === from,
            );
            if (swapped) replaceIn(reference.valueSpan, swapped[1], swapped[2]);
            else if (EXPORT_AS.includes(reference.value)) {
                replaceIn(reference.valueSpan, reference.value, toNgx(reference.value));
            }
        }
    };

    class Visitor extends ng.TmplAstRecursiveVisitor {
        override visitElement(element: compilerModule.TmplAstElement): void {
            migrateNode(element, element.name);
            super.visitElement(element);
        }

        override visitTemplate(node: compilerModule.TmplAstTemplate): void {
            migrateNode(node, node.tagName);
            super.visitTemplate(node);
        }
    }

    ng.tmplAstVisitAll(new Visitor(), nodes);
    return renameTokens(applyEdits(template, edits));
}
