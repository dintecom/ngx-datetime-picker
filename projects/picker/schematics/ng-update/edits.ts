/** A change of a text: the text from `start` to `end` is replaced */
export interface TextEdit {
    start: number;
    end: number;
    text: string;
}

/** Applies the edits, from the end of the text, so the positions of the others stay. An overlapping edit is skipped */
export function applyEdits(text: string, edits: readonly TextEdit[]): string {
    const sorted = [...edits].sort((a, b) => b.start - a.start || b.end - a.end);
    let result = text;
    let limit = Infinity;
    for (const edit of sorted) {
        if (edit.end > limit) continue;
        result = result.slice(0, edit.start) + edit.text + result.slice(edit.end);
        limit = edit.start;
    }
    return result;
}
