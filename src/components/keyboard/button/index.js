import { memo, useImperativeHandle, useRef } from 'react';
import cn from 'classnames';

import * as style from './index.less';
import { transform } from '../../../unit/const';

function Button({
  active, color, size, top, left, label, position, arrow, ref,
}) {
  const domRef = useRef(null);
  // Exposes { dom } (the <i> element) to the parent Keyboard, which binds its mouse and touch listeners on it
  useImperativeHandle(ref, () => ({ dom: domRef.current }), []);
  return (
    <div
      className={cn({ [style.button]: true, [style[color]]: true, [style[size]]: true })}
      style={{ top, left }}
    >
      <i
        className={cn({ [style.active]: active })}
        ref={domRef}
      />
      { size === 's1' && <em
        style={{
          [transform]: `${arrow} scale(1,2)`,
        }}
      /> }
      <span className={cn({ [style.position]: position })}>{label}</span>
    </div>
  );
}

export default memo(Button);
