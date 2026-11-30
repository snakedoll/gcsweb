'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { NavBar } from '@/components/layout';
import UISearchBar from '@/components/ui/common/SearchBar';
import FloatingButton from '@/components/ui/button/FloatingButton';
import TimedToast from '@/components/ui/common/TimedToast';
import { FilterArea, ProjectCard } from '@/components/ui/admin/project';
import { cn } from '@/lib/utils';

type FilterState = {
  years: string[];
  categories: string[];
};

type ProjectListItem = {
  id: string;
  teamName: string;
  title: string;
  year: string;
  category: string;
  thumbnailUrl: string;
  isPublic: boolean;
  isHome: boolean;
  likeCount: number;
  viewCount: number;
  createdAt: string;
};

const SORT_OPTIONS = ['최신순', '조회순'] as const;
type SortOption = (typeof SORT_OPTIONS)[number];
const VISIBILITY_OPTIONS = ['전체', '공개', '비공개'] as const;
type VisibilityOption = (typeof VISIBILITY_OPTIONS)[number];

const TOAST_MESSAGES: Record<string, string> = {
  'project-created-private': '프로젝트가 비공개 등록되었습니다.',
  'project-created-public': '프로젝트가 공개 등록되었습니다.',
  'project-updated': '프로젝트가 수정되었습니다.',
  'project-deleted': '프로젝트가 삭제되었습니다.',
};

function toggleSelectable(values: string[], target: string) {
  return values.includes(target) ? values.filter((value) => value !== target) : [...values, target];
}

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const yy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mi = String(date.getMinutes()).padStart(2, '0');
  return `${yy}.${mm}.${dd} ${hh}:${mi}`;
}

export default function AdminProjectPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filterState, setFilterState] = useState<FilterState>({ years: [], categories: [] });
  const [sort, setSort] = useState<SortOption>('최신순');
  const [visibility, setVisibility] = useState<VisibilityOption>('전체');
  const [projects, setProjects] = useState<ProjectListItem[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [updatingProjectIds, setUpdatingProjectIds] = useState<string[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastKey = searchParams.get('toast');

  const selectedChips = useMemo(() => [...filterState.years, ...filterState.categories], [filterState]);

  // 선택지는 실제 프로젝트가 쓰는 값만 보인다.
  const yearOptions = useMemo(
    () => Array.from(new Set(projects.map((project) => project.year).filter(Boolean))).sort((a, b) => Number(b) - Number(a)),
    [projects]
  );
  const categoryOptions = useMemo(
    () => Array.from(new Set(projects.map((project) => project.category).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'ko')),
    [projects]
  );

  const filteredProjects = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    const matched = projects.filter((project) => {
      if (keyword && ![project.title, project.teamName].some((value) => String(value ?? '').toLowerCase().includes(keyword))) {
        return false;
      }
      if (filterState.years.length > 0 && !filterState.years.includes(project.year)) return false;
      if (filterState.categories.length > 0 && !filterState.categories.includes(project.category)) return false;
      if (visibility === '공개' && !project.isPublic) return false;
      if (visibility === '비공개' && project.isPublic) return false;
      return true;
    });

    const byLatest = (a: ProjectListItem, b: ProjectListItem) => Date.parse(b.createdAt) - Date.parse(a.createdAt);
    return matched.sort(
      sort === '조회순' ? (a, b) => Number(b.viewCount ?? 0) - Number(a.viewCount ?? 0) || byLatest(a, b) : byLatest
    );
  }, [projects, search, filterState, visibility, sort]);

  const summary = useMemo(
    () => ({
      totalProjectCount: filteredProjects.length,
      totalViewCount: filteredProjects.reduce((acc, project) => acc + Number(project.viewCount ?? 0), 0),
    }),
    [filteredProjects]
  );

  const hasProjects = filteredProjects.length > 0;

  useEffect(() => {
    let cancelled = false;
    setListLoading(true);
    setListError(false);

    (async () => {
      try {
        const res = await fetch('/api/v1/admin/project/list', { cache: 'no-store' });
        const json = await res.json().catch(() => ({}));

        if (!res.ok || json?.status !== 'success') {
          throw new Error(json?.message ?? '프로젝트 목록을 불러오지 못했습니다.');
        }

        if (cancelled) return;
        setProjects((json.data?.projects ?? []) as ProjectListItem[]);
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          setProjects([]);
          setListError(true);
        }
      } finally {
        if (!cancelled) setListLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // 새로고침해도 다시 뜨지 않게 알림 문구만 옮겨 두고 주소에서 ?toast=를 지운다.
  useEffect(() => {
    if (!toastKey) return;
    const message = TOAST_MESSAGES[toastKey];
    if (message) setToastMessage(message);
    router.replace('/admin/project', { scroll: false });
  }, [toastKey, router]);

  const setProjectUpdating = (projectId: string, updating: boolean) => {
    setUpdatingProjectIds((prev) =>
      updating ? (prev.includes(projectId) ? prev : [...prev, projectId]) : prev.filter((id) => id !== projectId)
    );
  };

  const patchProjectFlag = async (
    projectId: string,
    kind: 'home' | 'public',
    nextValue: boolean
  ) => {
    const field = kind === 'home' ? 'isHome' : 'isPublic';

    setProjectUpdating(projectId, true);
    setProjects((prev) =>
      prev.map((project) => (project.id === projectId ? { ...project, [field]: nextValue } : project))
    );

    try {
      const res = await fetch(`/api/v1/admin/project/${projectId}/${kind}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          [kind === 'home' ? 'isHome' : 'isPublic']: nextValue,
        }),
      });
      const json = await res.json().catch(() => ({}));

      if (!res.ok || json?.status !== 'success') {
        throw new Error(json?.message ?? '프로젝트 상태 변경에 실패했습니다.');
      }
    } catch (error: any) {
      console.error(error);
      // 실패한 카드만 되돌린다. 목록 전체를 되돌리면 동시에 바꾼 다른 카드도 함께 되돌아간다.
      setProjects((prev) =>
        prev.map((project) => (project.id === projectId ? { ...project, [field]: !nextValue } : project))
      );
      alert(error?.message ?? '프로젝트 상태 변경에 실패했습니다.');
    } finally {
      setProjectUpdating(projectId, false);
    }
  };

  const handleToggleYear = (value: string) => {
    setFilterState((prev) => ({ ...prev, years: toggleSelectable(prev.years, value) }));
  };

  const handleToggleCategory = (value: string) => {
    setFilterState((prev) => ({ ...prev, categories: toggleSelectable(prev.categories, value) }));
  };

  const handleRemoveChip = (value: string) => {
    setFilterState((prev) => ({
      years: prev.years.filter((item) => item !== value),
      categories: prev.categories.filter((item) => item !== value),
    }));
  };

  const handleReset = () => {
    setFilterState({ years: [], categories: [] });
  };

  return (
    <div className="min-h-screen bg-neutral-3 font-pretendard">
      <div className="mx-auto w-full max-w-[375px] bg-neutral-3">
        <NavBar variant="title-back" title="아카이브 관리" onBack={() => router.push('/admin')} />

        <main className="px-4 pt-4 pb-12">
          {toastMessage ? (
            <TimedToast message={toastMessage} onDone={() => setToastMessage(null)} />
          ) : null}

          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-3">
              <UISearchBar placeholder="제목, 팀명으로 검색..." value={search} onChange={setSearch} />

              <FilterArea
                className="w-full"
                isFilterOpen={isFilterOpen}
                sortValue={sort === '최신순' ? undefined : sort}
                sortOptions={[...SORT_OPTIONS]}
                onSortChange={(value) => setSort(value as SortOption)}
                visibilityValue={visibility === '전체' ? undefined : visibility}
                visibilityOptions={[...VISIBILITY_OPTIONS]}
                onVisibilityChange={(value) => setVisibility(value as VisibilityOption)}
                years={yearOptions}
                categories={categoryOptions}
                selectedYears={filterState.years}
                selectedCategories={filterState.categories}
                selectedChips={selectedChips}
                onToggleFilter={() => setIsFilterOpen((prev) => !prev)}
                onToggleYear={handleToggleYear}
                onToggleCategory={handleToggleCategory}
                onRemoveChip={handleRemoveChip}
                onReset={handleReset}
              />
            </div>

            <section className="flex flex-col items-end gap-3">
              <div className="flex items-center gap-6 typo-body-xsmall text-neutral-8">
                <div className="flex items-center gap-1">
                  <span className="font-semibold">전체 프로젝트</span>
                  <span className="text-orange-5">{summary.totalProjectCount}</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="font-semibold">총 조회수</span>
                  <span className="text-orange-5">{summary.totalViewCount}</span>
                </div>
              </div>

              {hasProjects ? (
                <div className="w-full space-y-3">
                  {filteredProjects.map((project) => (
                    <ProjectCard
                      key={project.id}
                      className="w-full"
                      onContentClick={() => router.push(`/admin/project/${project.id}/edit`)}
                      imageSrc={project.thumbnailUrl || '/assets/images/profile_image.png'}
                      brand={project.teamName || '팀명'}
                      title={project.title || '프로젝트 제목'}
                      projectTags={[project.year, project.category].filter(Boolean)}
                      postedAt={formatDateTime(project.createdAt)}
                      views={Number(project.viewCount ?? 0)}
                      likeCount={Number(project.likeCount ?? 0)}
                      publicExpose={Boolean(project.isHome)}
                      publicChecked={Boolean(project.isPublic)}
                      publicStatusText="공개"
                      actionDisabled={updatingProjectIds.includes(project.id)}
                      onHomeExposeChange={(checked) => void patchProjectFlag(project.id, 'home', checked)}
                      onPublicChange={(checked) => void patchProjectFlag(project.id, 'public', checked)}
                    />
                  ))}
                </div>
              ) : listLoading ? (
                <div className="flex min-h-[calc(100vh-340px)] w-full items-center justify-center px-4 text-center">
                  <p className="typo-heading-small text-neutral-12">불러오는 중...</p>
                </div>
              ) : listError ? (
                <div className="flex min-h-[calc(100vh-340px)] w-full flex-col items-center justify-center gap-4 px-4 text-center">
                  <p className="typo-heading-small text-neutral-12">목록을 불러오지 못했습니다.</p>
                  <button
                    type="button"
                    onClick={() => setReloadKey((prev) => prev + 1)}
                    className="rounded border border-neutral-6 bg-neutral-2 px-4 py-2 typo-body-xsmall text-neutral-10"
                  >
                    다시 시도
                  </button>
                </div>
              ) : (
                <div className="flex min-h-[calc(100vh-340px)] w-full items-center justify-center px-4 text-center">
                  <p className="typo-heading-small text-neutral-12">등록된 프로젝트가 없습니다.</p>
                </div>
              )}
            </section>
          </div>
        </main>
      </div>

      <div className={cn('fixed left-1/2 z-20 ml-[142px] -translate-x-1/2', isFilterOpen ? 'bottom-8' : 'bottom-8')}>
        <FloatingButton onClick={() => router.push('/admin/project/new')} />
      </div>
    </div>
  );
}
