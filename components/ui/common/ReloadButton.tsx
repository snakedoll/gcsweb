import Button from '@/components/ui/button/Button';

type Props = { onClick: () => void; disabled?: boolean; className?: string };

export default function ReloadButton({ onClick, disabled, className }: Props) {
  return <Button type="button" size="s" color="white" className={className} disabled={disabled} onClick={onClick}>
    다시 불러오기
  </Button>;
}
