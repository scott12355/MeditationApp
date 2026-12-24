import { useEffect, useState, type ComponentRef, type RefObject } from 'react';
import { Keyboard, type ScrollView, type View } from 'react-native';

/** How far to scroll so a form's last button shows above the keyboard. Both are measured from the top. */
export const scrollToClear = ({ button, keyboard }: { button: number; keyboard: number }) => Math.max(0, Math.ceil(button + 12 - keyboard));

/**
 * True while the keyboard is up, changing along with it. `scroll` goes back to the top, because a shorter layout
 * fits without the scroll iOS made for the taller one. On a short screen it stops where the end of `form` is clear.
 */
export function useTyping(scroll?: RefObject<ComponentRef<typeof ScrollView> | null>, form?: RefObject<ComponentRef<typeof View> | null>) {
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const listeners = [
      Keyboard.addListener('keyboardWillShow', (e) => {
        Keyboard.scheduleLayoutAnimation(e);
        setTyping(true);
      }),
      Keyboard.addListener('keyboardDidShow', (e) => {
        const to = (y: number) => scroll?.current?.scrollTo({ y });
        const content = scroll?.current?.getInnerViewRef();
        if (!form?.current || !content) return to(0);
        form.current.measureLayout(content, (_x, y, _width, height) => to(scrollToClear({ button: y + height, keyboard: e.endCoordinates.screenY })), () => to(0));
      }),
      Keyboard.addListener('keyboardWillHide', (e) => {
        Keyboard.scheduleLayoutAnimation(e);
        setTyping(false);
      }),
    ];
    return () => listeners.forEach((listener) => listener.remove());
  }, [scroll, form]);
  return typing;
}
