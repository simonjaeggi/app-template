// Pure logic for notes: no database, no HTTP. Tested in test/notes.test.ts.

/** One line of text: runs of whitespace become one space, ends trimmed. */
export const normaliseTitle = (s: string): string => s.replace(/\s+/g, " ").trim();

/** Line ends normalised, trailing whitespace dropped. */
export const normaliseBody = (s: string): string => s.replace(/\r\n/g, "\n").trimEnd();
