'use client';

import Image from 'next/image';
import { useState, type ComponentProps } from 'react';
import TextField from '@/components/ui/common/TextField';

export default function PasswordField(props: Omit<ComponentProps<typeof TextField>, 'type'>) {
  const [visible, setVisible] = useState(false);
  const blocked = props.state === 'blocked' || props.inputProps?.disabled;
  const statusIcon = props.state === 'error' || props.state === 'success' || props.state === 'warning';
  const show = visible && !blocked && !statusIcon;
  return <TextField {...props} type={show ? 'text' : 'password'}
    rightSlot={statusIcon ? undefined : (
      <button type="button" aria-label={props.label + (show ? ' 숨기기' : ' 표시')}
        aria-pressed={show} disabled={blocked} className="grid h-7 w-7 place-items-center"
        onClick={() => setVisible(value => !value)}>
        <Image alt="" src={show ? '/assets/icons/icon-eye-hide.svg' : '/assets/icons/icon-eye-show.svg'} width={20} height={20} />
      </button>
    )} />;
}
