export function build24hHourOptions(defaultHour = '08'): string {
  return Array.from({ length: 24 }, (_, i) => {
    const val = String(i).padStart(2, '0');
    return `<option value="${val}"${val === defaultHour ? ' selected' : ''}>${val}</option>`;
  }).join('');
}

export function build24hMinuteOptions(defaultMin = '30'): string {
  return Array.from({ length: 60 }, (_, i) => {
    const val = String(i).padStart(2, '0');
    return `<option value="${val}"${val === defaultMin ? ' selected' : ''}>${val}</option>`;
  }).join('');
}
