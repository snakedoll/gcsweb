/** 아카이브 등록·수정 화면의 연도·카테고리 입력 규칙 */

export type FormOption = { label: string; value: string };

export const MIN_PROJECT_YEAR = 2000;

/** 업로드 전에 줄일 가로 최대 크기(px) */
export const PROJECT_IMAGE_MAX_WIDTH = { thumbnail: 800, detail: 1440 } as const;

export function maxProjectYear(now: Date = new Date()): number {
  return now.getFullYear() + 1;
}

/** 잘못된 연도면 안내 문구, 맞으면 null */
export function validateProjectYear(input: string, now: Date = new Date()): string | null {
  const max = maxProjectYear(now);
  const year = Number(input);
  if (!/^\d{4}$/.test(input) || year < MIN_PROJECT_YEAR || year > max) {
    return `${MIN_PROJECT_YEAR}~${max} 사이 연도를 입력해주세요.`;
  }
  return null;
}

/** 앞뒤·중복 공백을 정리한 표시용 글자 */
export function normalizeTagLabel(input: string): string {
  return input.trim().replace(/\s+/g, ' ');
}

/** 대소문자·공백만 다른 같은 항목 찾기 */
export function findOptionByLabel(options: FormOption[], input: string): FormOption | undefined {
  const key = normalizeTagLabel(input).toLowerCase();
  return options.find((option) => normalizeTagLabel(option.label).toLowerCase() === key);
}

/** 같은 글자의 선택지는 첫 번째만 남긴다(연도 표에 같은 연도가 여러 줄일 수 있다). */
export function dedupeOptionsByLabel(options: FormOption[]): FormOption[] {
  const seen = new Set<string>();
  return options.filter((option) => {
    if (seen.has(option.label)) return false;
    seen.add(option.label);
    return true;
  });
}
