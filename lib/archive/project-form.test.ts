import { describe, expect, it } from 'vitest';
import { dedupeOptionsByLabel, findOptionByLabel, normalizeTagLabel, validateProjectYear } from './project-form';

const NOW = new Date('2026-11-30T00:00:00+09:00');

describe('validateProjectYear', () => {
  it('2000~내년은 통과', () => {
    expect(validateProjectYear('2000', NOW)).toBeNull();
    expect(validateProjectYear('2027', NOW)).toBeNull();
  });

  it('범위 밖이나 4자리 숫자가 아니면 안내 문구', () => {
    for (const input of ['1999', '2028', '0000', '9999', '25', '20a5']) {
      expect(validateProjectYear(input, NOW)).toBe('2000~2027 사이 연도를 입력해주세요.');
    }
  });
});

describe('카테고리 비교', () => {
  const options = [
    { label: '겨울 공모전', value: 'c1' },
    { label: 'UX Design', value: 'c2' },
  ];

  it('공백을 정리한다', () => {
    expect(normalizeTagLabel('  겨울   공모전 ')).toBe('겨울 공모전');
  });

  it('대소문자·공백만 다르면 기존 항목을 찾는다', () => {
    expect(findOptionByLabel(options, ' 겨울  공모전')?.value).toBe('c1');
    expect(findOptionByLabel(options, 'ux design')?.value).toBe('c2');
    expect(findOptionByLabel(options, '여름 공모전')).toBeUndefined();
  });
});

describe('dedupeOptionsByLabel', () => {
  it('같은 연도는 한 번만 남긴다', () => {
    const result = dedupeOptionsByLabel([
      { label: '2025', value: 'y1' },
      { label: '2025', value: 'y2' },
      { label: '2024', value: 'y3' },
    ]);
    expect(result.map((option) => option.value)).toEqual(['y1', 'y3']);
  });
});
