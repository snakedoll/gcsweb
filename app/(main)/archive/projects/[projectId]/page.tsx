'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { BottomTabBar, NavBar } from '@/components/layout';
import { ArchiveCard2, ProfileAvatar } from '@/components/ui';
import TimedToast from '@/components/ui/common/TimedToast';
import { useUser } from '@/hooks/useUser';
import { PROFILE_AVATAR_ATTR, PROFILE_BOUNDS_ATTR } from '@/components/ui/archive/project/ProfileAvatar';

const MAJOR_MEMBER_TYPE = 1;

/** 공유 링크 등으로 이 상세 페이지에 바로 들어왔고, 앞 페이지가 이 사이트가 아니면 true */
function enteredFromOutside() {
  const [entry] = performance.getEntriesByType('navigation');
  const landedHere = !entry || new URL(entry.name).pathname === window.location.pathname;
  const fromSameSite = document.referrer.startsWith(window.location.origin);
  return landedHere && !fromSameSite;
}

/** GET /api/v2/archive/projects/{projectId} 의 members[] */
type ProjectMember = {
  memberId: string;
  isRepresentative: boolean;
  name: string;
  memberType: number;
  major: string | null;
  displayLabel: string;
  profileImageUrl: string | null;
};

type ArchiveProjectDetail = {
  projectId: string;
  title: string;
  teamId: string;
  teamName: string;
  yearId: string;
  year: number;
  categoryId: string;
  category: string;
  thumbnailUrl: string | null;
  detailUrl: string | null;
  projectUrl: string;
  isScrap: boolean;
  members: ProjectMember[];
};

type ArchiveProjectDetailResponse = {
  status: 'success' | 'error';
  data?: { project: ArchiveProjectDetail };
  message?: string;
};

function DetailSkeleton() {
  return (
    <div className="px-4 pt-5 pb-10">
      <div className="h-[560px] animate-pulse rounded-[13px] bg-white" />
    </div>
  );
}

export default function ArchiveProjectDetailPage({
  params,
}: {
  params: { projectId: string };
}) {
  const router = useRouter();
  const projectId = params.projectId;

  const { isAuthenticated } = useUser();
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [project, setProject] = useState<ArchiveProjectDetail | null>(null);
  const [togglingScrap, setTogglingScrap] = useState(false);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setErrorMessage(null);
      setSelectedMemberId(null);

      try {
        const res = await fetch(`/api/v2/archive/projects/${projectId}`, { cache: 'no-store' });
        const json = (await res.json().catch(() => ({}))) as ArchiveProjectDetailResponse;

        if (!res.ok || json.status !== 'success' || !json.data?.project) {
          throw new Error(json.message ?? '프로젝트 상세를 불러오지 못했습니다.');
        }
        if (!cancelled) setProject(json.data.project);
      } catch (error: any) {
        console.error(error);
        if (!cancelled) {
          setProject(null);
          setErrorMessage(error?.message ?? '프로젝트 상세를 불러오지 못했습니다.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [projectId]);

  // 선택된 팀원이 있을 때 아바타 바깥을 누르면 이름표를 닫는다. 아바타끼리의 전환·해제는 onClick이 처리한다.
  useEffect(() => {
    if (!selectedMemberId) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (target?.closest(`[${PROFILE_AVATAR_ATTR}]`)) return;
      setSelectedMemberId(null);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [selectedMemberId]);

  const showToast = (message: string) => setToast({ id: Date.now(), message });

  const handleBack = () => {
    if (enteredFromOutside()) {
      router.push('/archive');
      return;
    }
    router.back();
  };

  const handleShare = async () => {
    if (!project) return;
    // 보고 있는 사이트 주소로 만든다. 서버가 준 projectUrl은 프록시 뒤에서 localhost가 될 수 있다.
    const url = `${window.location.origin}/archive/projects/${project.projectId}`;

    if (typeof navigator.share === 'function') {
      try {
        // text를 함께 넘기면 일부 앱(카톡, 복사)이 주소 대신 글자만 담는다.
        await navigator.share({ title: project.title, url });
        return;
      } catch (error: any) {
        // 사용자가 공유 창을 닫은 경우는 조용히 끝낸다.
        if (error?.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      showToast('링크가 복사되었습니다.');
    } catch (error) {
      console.error('Share link copy failed:', error);
      showToast('링크를 복사하지 못했습니다.');
    }
  };

  const handleToggleScrap = async () => {
    if (!project || togglingScrap) return;
    if (!isAuthenticated) {
      alert('로그인이 필요한 서비스입니다.');
      router.push('/login');
      return;
    }
    setTogglingScrap(true);
    try {
      const res = await fetch(`/api/v1/archive/projects/${project.projectId}/scrap`, { method: 'POST' });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.status === 'success') {
        setProject((prev) => (prev ? { ...prev, isScrap: json.data?.isScraped ?? !prev.isScrap } : prev));
      }
    } catch (err) {
      console.error('Scrap toggle failed:', err);
    } finally {
      setTogglingScrap(false);
    }
  };

  const members = project?.members ?? [];

  return (
    <div className="min-h-screen bg-neutral-3">
      <div
        className="mx-auto flex min-h-screen w-full max-w-[375px] flex-col bg-neutral-3"
        {...{ [PROFILE_BOUNDS_ATTR]: '' }}
      >
        <NavBar variant="logo-back" onBack={handleBack} />

        <main className="flex-1 pb-[72px]">
          {loading ? (
            <DetailSkeleton />
          ) : errorMessage || !project ? (
            <div className="px-4 py-16 text-center text-[13px] leading-[1.5] text-neutral-7">
              {errorMessage ?? '프로젝트 정보를 불러오지 못했습니다.'}
            </div>
          ) : (
            <div className="flex flex-col gap-5 pt-5">
              <div className="flex flex-col items-center gap-5">
                <ArchiveCard2
                  title={project.title}
                  subtitle={project.teamName}
                  year={project.year}
                  category={project.category}
                  imageSrc={project.thumbnailUrl ?? undefined}
                  selected={project.isScrap}
                  onShareClick={handleShare}
                  onBookmarkClick={handleToggleScrap}
                />

                <div className="flex flex-col items-center gap-[13px] px-4">
                  <p className="text-[15px] leading-[1.5] text-neutral-8">
                    {`${project.teamName}에 함께한 팀원들을 알아보세요!`}
                  </p>
                  {members.length > 0 ? (
                    // 이름표(아바타 아래 26px)가 다음 줄·아래 이미지와 겹치지 않도록 줄 간격과 아래 여백을 둔다.
                    <div className="flex flex-wrap justify-center gap-x-2 gap-y-9 pb-8">
                      {members.map((member) => {
                        const selected = member.memberId === selectedMemberId;
                        return (
                          <ProfileAvatar
                            key={member.memberId}
                            variant={
                              selected ? (member.memberType === MAJOR_MEMBER_TYPE ? 'major' : 'general') : 'default'
                            }
                            name={member.name}
                            major={member.major ?? undefined}
                            label={member.displayLabel}
                            imageSrc={member.profileImageUrl}
                            onClick={() => setSelectedMemberId(selected ? null : member.memberId)}
                          />
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-[13px] leading-[1.5] text-neutral-7">등록된 팀원 정보가 없습니다.</p>
                  )}
                </div>

                <div className="w-full overflow-hidden">
                  {project.detailUrl ? (
                    <Image
                      src={project.detailUrl}
                      alt={`${project.title} 상세 이미지`}
                      width={1200}
                      height={1200}
                      unoptimized
                      className="h-auto w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-[320px] items-center justify-center bg-neutral-4 text-[13px] text-neutral-7">
                      상세 이미지가 없습니다.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </main>

        {toast ? <TimedToast key={toast.id} message={toast.message} onDone={() => setToast(null)} /> : null}

        <div className="sticky bottom-0 z-20 mt-auto">
          <BottomTabBar variant="archive" />
        </div>
      </div>
    </div>
  );
}
