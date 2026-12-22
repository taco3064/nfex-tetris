import { memo, useEffect, useEffectEvent, useState } from 'react';
import { is, List } from 'immutable';
import classnames from 'classnames';

import * as style from './index.less';
import { isClear } from '../../unit/';
import { fillLine, blankLine } from '../../unit/const';
import states from '../../control/states';

const t = setTimeout;

// 消除行时用 animateColor 涂色, 否则把当前方块画到矩阵上
function getResult(matrix, cur, clearLines, animateColor) {
  const shape = cur && cur.shape;
  const xy = cur && cur.xy;

  if (clearLines) {
    clearLines.forEach((index) => {
      matrix = matrix.set(index, List([
        animateColor,
        animateColor,
        animateColor,
        animateColor,
        animateColor,
        animateColor,
        animateColor,
        animateColor,
        animateColor,
        animateColor,
      ]));
    });
  } else if (shape) {
    shape.forEach((m, k1) => (
      m.forEach((n, k2) => {
        if (n && xy.get(0) + k1 >= 0) { // 竖坐标可以为负
          const y = xy.get(0) + k1;
          const x = xy.get(1) + k2;
          let color;
          if (matrix.getIn([y, x]) === 1 && !clearLines) { // 矩阵与方块重合
            color = 2;
          } else {
            color = 1;
          }
          matrix = matrix.setIn([y, x], color);
        }
      })
    ));
  }
  return matrix;
}

function Matrix({ matrix, cur, reset }) {
  const [clearLines, setClearLines] = useState(false);
  const [animateColor, setAnimateColor] = useState(2);
  const [isOver, setIsOver] = useState(false);
  const [overState, setOverState] = useState(null);
  const [clearRun, setClearRun] = useState(0); // 每次开始消除动画加一
  const [overRun, setOverRun] = useState(0); // 每次开始结束动画加一
  const [seen, setSeen] = useState(null); // 上一次处理过的 matrix 和 reset

  // matrix 或 reset 变化时, 在渲染期间调整 state
  if (seen === null || seen.matrix !== matrix || seen.reset !== reset) {
    const clears = isClear(matrix);
    const overs = reset;
    setSeen({ matrix, reset });
    setClearLines(clears);
    setIsOver(overs);
    if (clears && !clearLines) {
      setClearRun((n) => n + 1);
    }
    if (!clears && overs && !isOver) {
      setOverState(getResult(matrix, cur, clearLines, animateColor));
      setOverRun((n) => n + 1);
    }
  }

  // 700ms 时读取最新的 matrix 和 clearLines
  const onCleared = useEffectEvent(() => {
    states.clearLines(matrix, clearLines);
  });

  useEffect(() => {
    if (clearRun === 0) {
      return undefined;
    }
    const ids = [];
    const timer = (func, delay) => {
      ids.push(t(func, delay));
    };
    const anima = (callback) => {
      timer(() => {
        setAnimateColor(0);
        timer(() => {
          setAnimateColor(2);
          if (typeof callback === 'function') {
            callback();
          }
        }, 100);
      }, 100);
    };
    anima(() => {
      anima(() => {
        anima(() => {
          timer(() => {
            onCleared();
          }, 100);
        });
      });
    });
    return () => ids.forEach((id) => clearTimeout(id));
  }, [clearRun, clearLines]);

  useEffect(() => {
    if (overRun === 0) {
      return undefined;
    }
    const exLine = (index) => {
      if (index <= 19) {
        setOverState((s) => s.set(19 - index, List(fillLine)));
      } else if (index >= 20 && index <= 39) {
        setOverState((s) => s.set(index - 20, List(blankLine)));
      } else {
        states.overEnd();
      }
    };
    const ids = [];
    for (let i = 0; i <= 40; i++) {
      ids.push(t(exLine.bind(null, i), 40 * (i + 1)));
    }
    return () => ids.forEach((id) => clearTimeout(id));
  }, [overRun]);

  const result = isOver ? overState : getResult(matrix, cur, clearLines, animateColor);
  return (
    <div className={style.matrix} data-testid="matrix">{
        [...result.keys()].map((y) => (<p key={y}>
          {
            [...result.get(y).keys()].map((x) => <b
              className={classnames({
                c: result.getIn([y, x]) === 1,
                d: result.getIn([y, x]) === 2,
              })}
              key={x}
            />)
          }
        </p>))
    }
    </div>
  );
}

// 使用Immutable 比较两个List 是否相等
function sameProps(prev, next) {
  return is(prev.matrix, next.matrix) &&
    is(prev.cur && prev.cur.shape, next.cur && next.cur.shape) &&
    is(prev.cur && prev.cur.xy, next.cur && next.cur.xy) &&
    prev.reset === next.reset;
}

export default memo(Matrix, sameProps);
