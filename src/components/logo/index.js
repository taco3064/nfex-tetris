import { Fragment, memo, useEffect, useState } from 'react';
import cn from 'classnames';

import * as style from './index.less';
import { i18n, lan } from '../../unit/const';

function Logo({ cur, reset }) {
  const [styleName, setStyleName] = useState(style.r1);
  const [display, setDisplay] = useState('none');
  const [seen, setSeen] = useState({ cur, reset });

  // 只有在游戏进入开始, 或结束时 触发改变: 先复位样式
  if (seen.cur !== cur || seen.reset !== reset) {
    setSeen({ cur, reset });
    setStyleName(style.r1);
    setDisplay('none');
  }

  useEffect(() => {
    if (cur || reset) {
      return undefined;
    }

    let timeout = null;
    let m = 'r'; // 方向
    let count = 0;

    const set = (func, delay) => {
      if (!func) {
        return;
      }
      timeout = setTimeout(func, delay);
    };

    const show = (func) => { // 显示
      set(() => {
        setDisplay('block');
        if (func) {
          func();
        }
      }, 150);
    };

    const hide = (func) => { // 隐藏
      set(() => {
        setDisplay('none');
        if (func) {
          func();
        }
      }, 150);
    };

    const eyes = (func, delay1, delay2) => { // 龙在眨眼睛
      set(() => {
        setStyleName(style[m + 2]);
        set(() => {
          setStyleName(style[m + 1]);
          if (func) {
            func();
          }
        }, delay2);
      }, delay1);
    };

    const run = (func) => { // 开始跑步啦！
      set(() => {
        setStyleName(style[m + 4]);
        set(() => {
          setStyleName(style[m + 3]);
          count++;
          if (count === 10 || count === 20 || count === 30) {
            m = m === 'r' ? 'l' : 'r';
          }
          if (count < 40) {
            run(func);
            return;
          }
          setStyleName(style[m + 1]);
          if (func) {
            set(func, 4000);
          }
        }, 100);
      }, 100);
    };

    const dra = () => {
      count = 0;
      eyes(() => {
        eyes(() => {
          eyes(() => {
            setStyleName(style[m + 2]);
            run(dra);
          }, 150, 150);
        }, 150, 150);
      }, 1000, 1500);
    };

    show(() => { // 忽隐忽现
      hide(() => {
        show(() => {
          hide(() => {
            show(() => {
              dra(); // 开始运动
            });
          });
        });
      });
    });

    return () => clearTimeout(timeout);
  }, [cur, reset]);

  if (cur) {
    return null;
  }
  return (
    <div className={style.logo} style={{ display }}>
      <div className={cn({ bg: true, [style.dragon]: true, [styleName]: true })} />
      <p>
        {i18n.titleCenter[lan].split('<br />').map((line, i) => (
          <Fragment key={line}>{i > 0 && <br />}{line}</Fragment>
        ))}
      </p>
    </div>
  );
}

export default memo(Logo);
