import { cn } from '@/lib/utils';
import CheckboxButton from '@/components/ui/button/CheckboxButton';
import Image from 'next/image';
import ToggleSwitch from '@/components/ui/button/ToggleSwitch';

interface ProjectCardProps {
  className?: string;
  onContentClick?: () => void;
  onHomeExposeChange?: (checked: boolean) => void;
  onPublicChange?: (checked: boolean) => void;
  actionDisabled?: boolean;
  imageSrc?: string;
  brand?: string;
  title?: string;
  likeCount?: number;
  views?: number;
  postedAt?: string;
  publicExpose?: boolean;
  publicChecked?: boolean;
  publicStatusText?: string;
  projectTags?: string[];
}

function StatusChip({ label }: { label: string }) {
  return (
    // Figma Tag/Orange: 높이 24px, 모서리 4px, 흰 글씨
    <span className="inline-flex h-6 items-center justify-center rounded bg-orange-4 px-2 py-0.5 typo-body-xsmall text-white">
      {label}
    </span>
  );
}

export default function ProjectCard({
  className,
  onContentClick,
  onHomeExposeChange,
  onPublicChange,
  actionDisabled = false,
  imageSrc = '/assets/images/profile_image.png',
  brand = '팀명',
  title = '프로젝트 제목',
  likeCount = 17,
  views = 393,
  postedAt = '2025.01.04 15:13',
  publicExpose = true,
  publicChecked = true,
  publicStatusText = '공개',
  projectTags = ['2025', '겨울 공모전'],
}: ProjectCardProps) {
  return (
    <div className={cn('w-[343px] rounded-lg border border-neutral-4 bg-neutral-2 px-4 pb-4 pt-3', className)}>
      <div className="flex flex-col gap-[10px]">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <CheckboxButton checked={publicExpose} label="홈에 노출" onChange={onHomeExposeChange} disabled={actionDisabled} />
            <div className="inline-flex items-center gap-[9px]">
              <span className="text-[11px] leading-[1.5] text-neutral-7">{publicStatusText}</span>
              <ToggleSwitch checked={publicChecked} onChange={onPublicChange} disabled={actionDisabled} />
            </div>
          </div>
          <div className="h-px w-full border-t border-dashed border-neutral-5" />
        </div>

        <button
          type="button"
          onClick={onContentClick}
          className={cn('flex w-full items-center gap-4 text-left', onContentClick ? 'cursor-pointer' : 'cursor-default')}
        >
          <div className="relative h-[125px] w-[102px] overflow-hidden rounded">
            <Image src={imageSrc} alt="프로젝트 썸네일" fill unoptimized sizes="102px" className="object-cover" />
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-[7px]">
            <div className="flex flex-col gap-[3px]">
              <p className="typo-body-xsmall text-neutral-11">{brand}</p>
              <p className="truncate typo-heading-xsmall text-neutral-12">{title}</p>
            </div>

            <div className="h-px w-full border-t border-dashed border-neutral-5" />

            <div className="flex flex-wrap items-center gap-2">
              {projectTags.map((tag) => (
                <StatusChip key={tag} label={tag} />
              ))}
            </div>
          </div>
        </button>

        <div className="flex w-[250px] items-center justify-between text-[11px] leading-[1.5] text-neutral-8">
          <span>게시 <span className="text-orange-5">{postedAt}</span></span>
          <span>조회수 <span className="text-orange-5">{views}</span></span>
          <span>좋아요 <span className="text-orange-5">{likeCount}</span></span>
        </div>
      </div>
    </div>
  );
}
