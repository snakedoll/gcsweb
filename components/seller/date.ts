import { seoulOrderDate } from '@/lib/services/orders-service';

const time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit' });

export const sellerTime = (value: string) => time.format(new Date(value));
export const sellerDate = (value: string) => seoulOrderDate(new Date(value));
export const dottedDate = (date: string) => date.replaceAll('-', '.');
export const dateTitle = (date: string) => date.split('-').map(Number).map((part, i) => part + ['년', '월', '일'][i]).join(' ');
