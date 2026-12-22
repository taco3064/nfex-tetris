import { memo, useEffect, useState } from 'react';
import cn from 'classnames';

import * as style from './index.less';

const render = (data) => (
  <div className={style.number}>
    {
      [...data.keys()].map((slot) => (
        <span className={cn(['bg', style[`s_${data[slot]}`]])} key={slot} />
      ))
    }
  </div>
);

const formate = (num) => (
  num < 10 ? `0${num}`.split('') : `${num}`.split('')
);


function Number({ number, length = 6, time }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (!time) {
      return undefined;
    }
    let timeInterval;
    const clock = () => {
      timeInterval = setTimeout(() => {
        setNow(new Date());
        clock();
      }, 1000);
    };
    clock();
    return () => clearTimeout(timeInterval);
  }, [time]);

  if (time) { // 右下角时钟
    const hour = formate(now.getHours());
    const min = formate(now.getMinutes());
    const sec = now.getSeconds() % 2;
    const t = hour.concat(sec ? 'd' : 'd_c', min);
    return (render(t));
  }

  const num = `${number}`.split('');
  for (let i = 0, len = length - num.length; i < len; i++) {
    num.unshift('n');
  }
  return (render(num));
}

export default memo(Number);
