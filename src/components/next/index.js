import { memo } from 'react';

import * as style from './index.less';
import { blockShape } from '../../unit/const';

const xy = { // 方块在下一个中的坐标
  I: [1, 0],
  L: [0, 0],
  J: [0, 0],
  Z: [0, 0],
  S: [0, 0],
  O: [0, 1],
  T: [0, 0],
};

const empty = [
  [0, 0, 0, 0],
  [0, 0, 0, 0],
];

const build = (type) => {
  const shape = blockShape[type];
  const block = empty.map(e => ([...e]));
  shape.forEach((m, k1) => {
    m.forEach((n, k2) => {
      if (n) {
        block[k1 + xy[type][0]][k2 + xy[type][1]] = 1;
      }
    });
  });
  return block;
};

function Next({ data }) {
  const block = build(data);
  return (
    <div className={style.next}>
      {
        [...block.keys()].map((y) => (
          <div key={y}>
            {
              [...block[y].keys()].map((x) => (
                <b className={block[y][x] ? 'c' : ''} key={x} />
              ))
            }
          </div>
        ))
      }
    </div>
  );
}

export default memo(Next);
