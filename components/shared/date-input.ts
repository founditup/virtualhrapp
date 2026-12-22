export const iso = (s: FormDataEntryValue | null) => s ? new Date(String(s)).toISOString() : null;
export const localDate = (s: string | undefined) => s ? new Date(+new Date(s) - new Date(s).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '';
