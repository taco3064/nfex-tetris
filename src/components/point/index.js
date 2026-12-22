import { memo, useEffect, useState } from 'react';

import Number from '../number';
import { i18n, lan } from '../../unit/const';

const DF = i18n.point[lan];
const ZDF = i18n.highestScore[lan];
const SLDF = i18n.lastRound[lan];

function Point(props) {
  const { cur, point, max } = props;
  const [showMax, setShowMax] = useState(false); // 最高分与上轮得分交替的相位
  const [seen, setSeen] = useState(props);

  // 每次父组件重新渲染都从"上轮得分"重新开始交替
  if (seen !== props) {
    setSeen(props);
    setShowMax(false);
  }

  useEffect(() => {
    if (props.cur || props.point === 0) { // 游戏进行中, 或上轮没玩: 不交替
      return undefined;
    }
    let timeout = null;
    const toggle = () => {
      timeout = setTimeout(() => {
        setShowMax(true);
        timeout = setTimeout(() => {
          setShowMax(false);
          toggle();
        }, 3000);
      }, 3000);
    };
    toggle();
    return () => clearTimeout(timeout);
  }, [props]);

  let label;
  let number;
  if (cur) { // 在游戏进行中
    label = point >= max ? ZDF : DF;
    number = point;
  } else if (point !== 0 && !showMax) { // 游戏未开始, 上轮得分
    label = SLDF;
    number = point;
  } else { // 最高分
    label = ZDF;
    number = max;
  }

  return (
    <div>
      <p>{ label }</p>
      <Number number={number} />
    </div>
  );
}

export default memo(
  Point,
  (prev, next) => next.cur === prev.cur && next.point === prev.point && next.max === prev.max && prev.cur,
);
