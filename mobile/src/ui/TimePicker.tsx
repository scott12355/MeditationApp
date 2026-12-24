import DateTimePicker from '@react-native-community/datetimepicker';

export function TimePicker({ hour, minute, onChange }: { hour: number; minute: number; onChange: (hour: number, minute: number) => void }) {
  return (
    <DateTimePicker
      mode="time"
      display="compact"
      themeVariant="light"
      accessibilityLabel="Reminder time"
      value={new Date(2026, 0, 1, hour, minute)}
      onChange={(_e, d) => d && onChange(d.getHours(), d.getMinutes())}
    />
  );
}
