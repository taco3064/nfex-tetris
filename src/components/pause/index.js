import { memo, useEffect, useState } from 'react';
import cn from 'classnames';

import * as style from './index.less';

function Pause({ data = false }) {
  const [showPause, setShowPause] = useState(false); // 控制显示状态
  useEffect(() => { // 根据data显示闪烁或停止闪烁
    if (!data) {
      return undefined;
    }
    const timeout = setInterval(() => {
      setShowPause((show) => !show);
    }, 250);
    return () => {
      clearInterval(timeout);
      setShowPause(false);
    };
  }, [data]);
  return (
    <div
      className={cn(
        {
          bg: true,
          [style.pause]: true,
          [style.c]: showPause,
        }
      )}
    />
  );
}

export default memo(Pause);
