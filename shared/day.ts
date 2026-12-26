/** A day as the clock on the wall has it ("2027-01-04"). Never toISOString(): west of Greenwich, that is already tomorrow in the evening. */
export const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
