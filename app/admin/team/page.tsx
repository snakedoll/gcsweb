"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { NavBar } from "@/components/layout";
import SearchBar from "@/components/ui/common/SearchBar";
import TabBar from "@/components/ui/button/TabBar";
import ToggleSwitch from "@/components/ui/button/ToggleSwitch";
import Image from "next/image";
import { formatPhoneWithHyphen } from "@/lib/format-phone";

interface Team {
  id: string;
  teamName: string;
  teamType: 0 | 1; // 0: general, 1: seller
  accountUrl: string | null;
  members: Array<{
    role: string;
    name: string;
    phone: string | null;
  }>;
}

const SAMPLE_TEAMS: Team[] = [
  {
    id: "t1",
    teamName: "제작팀 A",
    teamType: 0,
    accountUrl: null,
    members: [
      { role: "대표", name: "김무성", phone: "010-1234-5678" },
      { role: "팀원", name: "배민영", phone: "010-2222-3333" },
      { role: "팀원", name: "이웅희", phone: "010-4444-5555" },
    ],
  },
  {
    id: "t2",
    teamName: "제작팀 B",
    teamType: 1,
    accountUrl: "https://example.com",
    members: [
      { role: "대표", name: "박디자인", phone: "010-9876-5432" },
      { role: "팀원", name: "최박사", phone: "010-5555-6666" },
      { role: "팀원", name: "정아트", phone: "010-7777-8888" },
    ],
  },
];

export default function AdminTeamListPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [teams, setTeams] = useState<Team[]>(
    process.env.NODE_ENV === "development" ? SAMPLE_TEAMS : []
  );
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [sellerOnly, setSellerOnly] = useState(false);
  const [expandedTeams, setExpandedTeams] = useState<Set<string>>(new Set());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const toastParam = searchParams.get("toast");
    if (toastParam === "updated") {
      setToastMessage("수정되었습니다.");
      // url 정리
      router.replace("/admin/team");
    } else if (toastParam === "created") {
      setToastMessage("팀이 생성되었습니다.");
      // url 정리
      router.replace("/admin/team");
    }
  }, [searchParams, router]);

  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  async function load() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("name", search);
      const res = await fetch(`/api/v1/admin/teams?${params}`);
      const json = await res.json();
      if (json?.status === "success") {
        let teamList = json.data?.teams || [];
        // If running in development and no teams exist in DB, use SAMPLE_TEAMS for easier visual testing
        if (process.env.NODE_ENV === "development" && (json.data?.totalCount ?? teamList.length) === 0) {
          teamList = SAMPLE_TEAMS;
        }
        if (sellerOnly) {
          teamList = teamList.filter((t: Team) => t.teamType === 1);
        }
        // If searching, apply client-side filter as well for SAMPLE_TEAMS fallback
        if (search) {
          teamList = teamList.filter((t: Team) => t.teamName.includes(search));
        }
        setTeams(teamList);
      } else setTeams([]);
    } catch (e) {
      if (process.env.NODE_ENV === "development") {
        let teamList = SAMPLE_TEAMS;
        if (sellerOnly) {
          teamList = teamList.filter((t) => t.teamType === 1);
        }
        if (search) {
          teamList = teamList.filter((t) => t.teamName.includes(search));
        }
        setTeams(teamList);
      } else setTeams([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, sellerOnly]);

  const toggleTeam = (teamId: string) => {
    const newExpanded = new Set(expandedTeams);
    if (newExpanded.has(teamId)) {
      newExpanded.delete(teamId);
    } else {
      newExpanded.add(teamId);
    }
    setExpandedTeams(newExpanded);
  };

  return (
    <div className="flex min-h-screen w-full flex-col">
      <NavBar variant="title-back" title="사용자 관리" onBack={() => router.push("/admin")} />
      <TabBar
        className="mx-auto max-w-[375px] bg-neutral-3"
        activeKey="team"
        onChange={(key) => {
          if (key === "members") router.push("/admin/members");
        }}
        items={[
          { key: "members", title: "회원" },
          { key: "team", title: "팀" },
        ]}
      />

      <div className="flex-1 bg-neutral-3 px-4 py-4 relative">
        {/* Toast Message */}
        {toastMessage && (
          <div className="fixed top-7 left-4 right-4 z-50 max-w-[343px] mx-auto bg-orange-5 rounded-lg p-3 flex items-center gap-3 shadow-md">
            <div className="relative shrink-0 size-6">
              <svg className="w-full h-full" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="12" cy="12" r="10" stroke="white" strokeWidth="2"/>
                <path d="M12 8v4m0 4h.01" stroke="white" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            </div>
            <p className="typo-body-small text-neutral-2 flex-1">{toastMessage}</p>
          </div>
        )}

        <div className="w-full max-w-[375px] mx-auto space-y-4">
          <SearchBar
            placeholder="팀명으로 검색..."
            value={searchInput}
            onChange={setSearchInput}
            className="h-[48px] rounded-lg bg-neutral-2 border border-neutral-5"
          />

          <div className="flex items-center justify-between">
            <p className="typo-body-small text-neutral-10">
              {search
                ? `${teams.length}개의 팀이 검색되었습니다.`
                : `전체 ${teams.length}개`}
            </p>
            <button
              type="button"
              onClick={() => router.push('/admin/team/new')}
              className="rounded-lg bg-neutral-10 px-4 py-2 typo-body-small-bold text-neutral-2 flex items-center gap-2"
            >
              새 팀 추가
              <Image
                src="/assets/icons/additional/Plus2.svg"
                alt="추가"
                width={18}
                height={18}
              />
            </button>
          </div>

          {/* Toggle Switch */}
          {/* label로 감싸 상자 어디를 눌러도 스위치가 바뀐다. */}
          <label className="bg-neutral-2 rounded-lg p-3 flex cursor-pointer items-center gap-3 border border-neutral-4">
            <ToggleSwitch checked={sellerOnly} onChange={setSellerOnly} />
            <span className="typo-body-small text-neutral-10">판매팀만 보기</span>
          </label>

          {/* Team List */}
          <div className="space-y-3">
            {loading ? (
              <div className="py-8 text-center typo-body-xsmall text-neutral-7">
                로딩 중...
              </div>
            ) : teams.length === 0 ? (
              <div className="py-8 text-center typo-body-xsmall text-neutral-7">
                팀이 없습니다.
              </div>
            ) : (
              teams.map((team) => (
                <div
                  key={team.id}
                  className="border border-[#F1F1F1] rounded-lg overflow-hidden w-full flex flex-col shrink-0"
                >
                  <div className="bg-neutral-2 p-4 w-full border-b border-[#F1F1F1]">
                    <div className="flex items-start justify-between w-full">
                      <div className="flex flex-col gap-1 items-start justify-center">
                        <p className="typo-body-small-bold text-neutral-10">
                          {team.teamName}
                        </p>
                        <p className="typo-body-xsmall text-neutral-7">
                          {team.teamType === 1 ? "판매팀" : "일반팀"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/admin/team/${team.id}/edit`);
                        }}
                        className="relative size-[24px] shrink-0"
                      >
                        <div className="absolute inset-0 p-[2.5px]">
                          <Image
                            src="/assets/icons/filled/Filled/Edit 2.svg"
                            alt="편집"
                            width={19}
                            height={19}
                            className="w-full h-full"
                            style={{ filter: 'brightness(0) saturate(100%) invert(23%) sepia(4%) saturate(1255%) hue-rotate(7deg)' }}
                          />
                        </div>
                      </button>
                    </div>
                  </div>

                  <div className="bg-neutral-2 py-3 flex flex-col w-full shrink-0">
                    {team.members.map((member, idx) => (
                      <div key={idx} className="px-4 py-2 flex items-center gap-3 w-full h-10">
                        <span
                          className={`flex items-center justify-center px-2 py-0.5 rounded-lg typo-body-xsmall tracking-tight shrink-0 ${
                            member.role === "대표"
                              ? "bg-orange-3 text-orange-7"
                              : "bg-neutral-4 text-neutral-10"
                          }`}
                        >
                          {member.role}
                        </span>
                        <div className="flex flex-1 items-center justify-between min-w-0">
                          <p className="typo-body-xsmall-bold text-neutral-9">
                            {member.name}
                          </p>
                          <p className="typo-body-xsmall text-neutral-7">
                            {member.phone ? formatPhoneWithHyphen(member.phone) : ''}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {team.teamType === 1 && (
                    <>
                      <div className="bg-neutral-2 p-4 flex items-center gap-1 w-full shrink-0 border-t border-[#F1F1F1]">
                        <a
                          href={team.accountUrl || "#"}
                          download="통장사본"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="typo-body-xsmall-bold text-neutral-9 underline"
                        >
                          통장 사본 다운로드
                        </a>
                      </div>
                    </>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
