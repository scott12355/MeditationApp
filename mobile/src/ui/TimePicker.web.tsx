import { createElement } from 'react';

const two = (n: number) => String(n).padStart(2, '0');

export function TimePicker({ hour, minute, onChange }: { hour: number; minute: number; onChange: (hour: number, minute: number) => void }) {
  return createElement('input', {
    type: 'time',
    'aria-label': 'Reminder time',
    value: `${two(hour)}:${two(minute)}`,
    onChange: (e: any) => e.target.value && onChange(...(e.target.value.split(':').map(Number) as [number, number])),
    style: { font: 'inherit', fontSize: 17, border: 0, borderRadius: 10, padding: '7px 10px', background: '#E9E5CB', color: '#1F3B52' },
  });
}
