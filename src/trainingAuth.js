export function trainingAuthText(language, record) {
  for (const value of [record?.auth_text, record?.authText]) {
    if (typeof value === 'string' && value.trim()) return value;
  }
  return /^zh(?:[-_]|$)/i.test(language) ? '喀理' : 'kali';
}
