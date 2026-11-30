import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform } from 'react-native';

export function canPickDateTime(): boolean {
  return Platform.OS === 'android';
}

export function pickDateTime(current: Date, onPicked: (date: Date) => void): void {
  DateTimePickerAndroid.open({
    value: current,
    mode: 'date',
    maximumDate: new Date(),
    onValueChange: (_event, date) => {
      DateTimePickerAndroid.open({
        value: date,
        mode: 'time',
        is24Hour: true,
        onValueChange: (_timeEvent, picked) => onPicked(picked),
      });
    },
  });
}
