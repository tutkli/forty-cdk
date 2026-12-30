/** What typing finds a time by: its label, and its label without the leading zero of the hour. */
export function slotSearch(label: string): readonly string[] {
  const unpadded = label.replace(/^(\D*)0(?=\d)/, '$1');
  return unpadded === label ? [label] : [label, unpadded];
}
