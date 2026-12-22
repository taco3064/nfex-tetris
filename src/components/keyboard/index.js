import { memo, useEffect, useRef } from 'react';
import { is } from 'immutable';

import * as style from './index.less';
import Button from './button';
import store from '../../store';
import todo from '../../control/todo';
import { i18n, lan } from '../../unit/const';

function Keyboard({ keyboard, filling }) {
  const rotateRef = useRef(null);
  const downRef = useRef(null);
  const leftRef = useRef(null);
  const rightRef = useRef(null);
  const spaceRef = useRef(null);
  const rRef = useRef(null);
  const sRef = useRef(null);
  const pRef = useRef(null);

  useEffect(() => {
    const touchEventCatch = {}; // 对于手机操作, 触发了touchstart, 将作出记录, 不再触发后面的mouse事件

    // 在鼠标触发mousedown时, 移除元素时可以不触发mouseup, 这里做一个兼容, 以mouseout模拟mouseup
    const mouseDownEventCatch = {};
    const refs = {
      rotate: rotateRef,
      down: downRef,
      left: leftRef,
      right: rightRef,
      space: spaceRef,
      r: rRef,
      s: sRef,
      p: pRef,
    };

    const preventDefault = (e) => {
      if (e.preventDefault) {
        e.preventDefault();
      }
    };

    // 解决issue: https://github.com/chvin/react-tetris/issues/24
    // 阻止双指放大
    const gestureStart = (e) => {
      if (e.preventDefault) {
        event.preventDefault();
      }
    };

    document.addEventListener('touchstart', preventDefault, true);
    document.addEventListener('touchend', preventDefault, true);
    document.addEventListener('gesturestart', gestureStart);
    document.addEventListener('mousedown', preventDefault, true);

    const bound = Object.keys(todo).map((key) => {
      const { dom } = refs[key].current;
      const mousedown = () => {
        if (touchEventCatch[key] === true) {
          return;
        }
        todo[key].down(store);
        mouseDownEventCatch[key] = true;
      };
      const mouseup = () => {
        if (touchEventCatch[key] === true) {
          touchEventCatch[key] = false;
          return;
        }
        todo[key].up(store);
        mouseDownEventCatch[key] = false;
      };
      const mouseout = () => {
        if (mouseDownEventCatch[key] === true) {
          todo[key].up(store);
        }
      };
      const touchstart = () => {
        touchEventCatch[key] = true;
        todo[key].down(store);
      };
      const touchend = () => {
        todo[key].up(store);
      };
      dom.addEventListener('mousedown', mousedown, true);
      dom.addEventListener('mouseup', mouseup, true);
      dom.addEventListener('mouseout', mouseout, true);
      dom.addEventListener('touchstart', touchstart, true);
      dom.addEventListener('touchend', touchend, true);
      return { dom, mousedown, mouseup, mouseout, touchstart, touchend };
    });

    return () => {
      document.removeEventListener('touchstart', preventDefault, true);
      document.removeEventListener('touchend', preventDefault, true);
      document.removeEventListener('gesturestart', gestureStart);
      document.removeEventListener('mousedown', preventDefault, true);
      bound.forEach(({ dom, mousedown, mouseup, mouseout, touchstart, touchend }) => {
        dom.removeEventListener('mousedown', mousedown, true);
        dom.removeEventListener('mouseup', mouseup, true);
        dom.removeEventListener('mouseout', mouseout, true);
        dom.removeEventListener('touchstart', touchstart, true);
        dom.removeEventListener('touchend', touchend, true);
      });
    };
  }, []);

  return (
    <div
      className={style.keyboard}
      style={{
        marginTop: 20 + filling,
      }}
    >
      <Button
        color="blue"
        size="s1"
        top={0}
        left={374}
        label={i18n.rotation[lan]}
        arrow="translate(0, 63px)"
        position
        active={keyboard.get('rotate')}
        ref={rotateRef}
      />
      <Button
        color="blue"
        size="s1"
        top={180}
        left={374}
        label={i18n.down[lan]}
        arrow="translate(0,-71px) rotate(180deg)"
        active={keyboard.get('down')}
        ref={downRef}
      />
      <Button
        color="blue"
        size="s1"
        top={90}
        left={284}
        label={i18n.left[lan]}
        arrow="translate(60px, -12px) rotate(270deg)"
        active={keyboard.get('left')}
        ref={leftRef}
      />
      <Button
        color="blue"
        size="s1"
        top={90}
        left={464}
        label={i18n.right[lan]}
        arrow="translate(-60px, -12px) rotate(90deg)"
        active={keyboard.get('right')}
        ref={rightRef}
      />
      <Button
        color="blue"
        size="s0"
        top={100}
        left={52}
        label={`${i18n.drop[lan]} (SPACE)`}
        active={keyboard.get('drop')}
        ref={spaceRef}
      />
      <Button
        color="red"
        size="s2"
        top={0}
        left={196}
        label={`${i18n.reset[lan]}(R)`}
        active={keyboard.get('reset')}
        ref={rRef}
      />
      <Button
        color="green"
        size="s2"
        top={0}
        left={106}
        label={`${i18n.sound[lan]}(S)`}
        active={keyboard.get('music')}
        ref={sRef}
      />
      <Button
        color="green"
        size="s2"
        top={0}
        left={16}
        label={`${i18n.pause[lan]}(P)`}
        active={keyboard.get('pause')}
        ref={pRef}
      />
    </div>
  );
}

export default memo(
  Keyboard,
  (prev, next) => is(prev.keyboard, next.keyboard) && prev.filling === next.filling,
);
