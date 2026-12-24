import { useEffect, useState, type RefObject } from 'react';
import { Keyboard } from 'react-native';

/** True while the keyboard is up, changing along with it. `scroll` goes back to the top, because a shorter layout fits without the scroll iOS made for the taller one. */
export function useTyping(scroll?: RefObject<{ scrollTo(to: { y: number }): void } | null>) {
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const listeners = [
      Keyboard.addListener('keyboardWillShow', (e) => {
        Keyboard.scheduleLayoutAnimation(e);
        setTyping(true);
      }),
      Keyboard.addListener('keyboardDidShow', () => scroll?.current?.scrollTo({ y: 0 })),
      Keyboard.addListener('keyboardWillHide', (e) => {
        Keyboard.scheduleLayoutAnimation(e);
        setTyping(false);
      }),
    ];
    return () => listeners.forEach((listener) => listener.remove());
  }, [scroll]);
  return typing;
}
