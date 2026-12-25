import { useCallback, useEffect, useRef, useState, type ComponentRef, type RefObject } from 'react';
import { Keyboard, type ScrollView, type View } from 'react-native';

import { useLayout } from './useLayout';

/** How far to scroll so a form's last button shows above the keyboard. Both are measured from the top. */
export const scrollToClear = ({ button, keyboard }: { button: number; keyboard: number }) => Math.max(0, Math.ceil(button + 12 - keyboard));

/**
 * True while the keyboard is up, changing along with it. `scroll` goes back to the top, because a shorter layout
 * fits without the scroll iOS made for the taller one. On a short screen it stops where the end of `form` is clear,
 * and does so again when iPhone Duo opens or turns.
 */
export function useTyping(scroll?: RefObject<ComponentRef<typeof ScrollView> | null>, form?: RefObject<ComponentRef<typeof View> | null>) {
  const [typing, setTyping] = useState(false);
  const { width, height } = useLayout();
  /** Where the keyboard starts, or null while it is away. */
  const keyboard = useRef<number | null>(null);
  const settle = useCallback(() => {
    if (keyboard.current === null) return;
    const top = keyboard.current;
    const to = (y: number) => scroll?.current?.scrollTo({ y });
    const content = scroll?.current?.getInnerViewRef();
    if (!form?.current || !content) return to(0);
    form.current.measureLayout(content, (_x, y, _width, tall) => to(scrollToClear({ button: y + tall, keyboard: top })), () => to(0));
  }, [scroll, form]);
  useEffect(settle, [settle, width, height]);
  useEffect(() => {
    const listeners = [
      Keyboard.addListener('keyboardWillShow', (e) => {
        Keyboard.scheduleLayoutAnimation(e);
        setTyping(true);
      }),
      Keyboard.addListener('keyboardDidShow', (e) => {
        keyboard.current = e.endCoordinates.screenY;
        settle();
      }),
      // The keyboard can move to its new place before or after the screen does.
      Keyboard.addListener('keyboardDidChangeFrame', (e) => {
        if (keyboard.current === null || keyboard.current === e.endCoordinates.screenY) return;
        keyboard.current = e.endCoordinates.screenY;
        settle();
      }),
      Keyboard.addListener('keyboardWillHide', (e) => {
        keyboard.current = null;
        Keyboard.scheduleLayoutAnimation(e);
        setTyping(false);
      }),
    ];
    return () => listeners.forEach((listener) => listener.remove());
  }, [settle]);
  return typing;
}
