// So hai chuỗi theo mã Unicode từng code point (không theo đơn vị UTF-16, không theo locale).
export function compareCodePoints(a: string, b: string): number {
  const codePointsA = Array.from(a, (char) => char.codePointAt(0) ?? 0);
  const codePointsB = Array.from(b, (char) => char.codePointAt(0) ?? 0);
  const length = Math.min(codePointsA.length, codePointsB.length);
  for (let index = 0; index < length; index += 1) {
    const difference = (codePointsA[index] ?? 0) - (codePointsB[index] ?? 0);
    if (difference !== 0) {
      return difference;
    }
  }
  return codePointsA.length - codePointsB.length;
}
