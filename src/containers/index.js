import { useLayoutEffect, useState } from 'react';
import { useSelector, useStore } from 'react-redux';
import classnames from 'classnames';

import * as style from './index.less';

import Matrix from '../components/matrix';
import Decorate from '../components/decorate';
import Number from '../components/number';
import Next from '../components/next';
import Music from '../components/music';
import Pause from '../components/pause';
import Point from '../components/point';
import Logo from '../components/logo';
import Keyboard from '../components/keyboard';
import Guide from '../components/guide';

import { transform, lastRecord, speeds, i18n, lan } from '../unit/const';
import { visibilityChangeEvent, isFocus } from '../unit/';
import states from '../control/states';

const getSize = () => ({
  w: document.documentElement.clientWidth,
  h: document.documentElement.clientHeight,
});

function App() {
  const store = useStore();
  const pause = useSelector((state) => state.get('pause'));
  const music = useSelector((state) => state.get('music'));
  const matrix = useSelector((state) => state.get('matrix'));
  const next = useSelector((state) => state.get('next'));
  const cur = useSelector((state) => state.get('cur'));
  const speedStart = useSelector((state) => state.get('speedStart'));
  const speedRun = useSelector((state) => state.get('speedRun'));
  const startLines = useSelector((state) => state.get('startLines'));
  const clearLines = useSelector((state) => state.get('clearLines'));
  const points = useSelector((state) => state.get('points'));
  const max = useSelector((state) => state.get('max'));
  const reset = useSelector((state) => state.get('reset'));
  const drop = useSelector((state) => state.get('drop'));
  const keyboard = useSelector((state) => state.get('keyboard'));
  const [windowSize, setWindowSize] = useState(getSize);

  // 窗口大小变化时更新尺寸 (capture phase, 与原来一致)
  useLayoutEffect(() => {
    const onResize = () => setWindowSize(getSize());
    window.addEventListener('resize', onResize, true);
    return () => window.removeEventListener('resize', onResize, true);
  }, []);

  useLayoutEffect(() => {
    const onVisibilityChange = () => {
      states.focus(isFocus());
    };
    if (visibilityChangeEvent) { // 将页面的焦点变换写入store
      document.addEventListener(visibilityChangeEvent, onVisibilityChange, false);
    }

    if (lastRecord) { // 读取记录
      if (lastRecord.cur && !lastRecord.pause) { // 拿到上一次游戏的状态, 如果在游戏中且没有暂停, 游戏继续
        const currentSpeedRun = store.getState().get('speedRun');
        let timeout = speeds[currentSpeedRun - 1] / 2; // 继续时, 给予当前下落速度一半的停留时间
        // 停留时间不小于最快速的速度
        timeout = currentSpeedRun < speeds[speeds.length - 1] ? speeds[speeds.length - 1] : currentSpeedRun;
        states.auto(timeout);
      }
      if (!lastRecord.cur) {
        states.overStart();
      }
    } else {
      states.overStart();
    }

    return () => {
      if (visibilityChangeEvent) {
        document.removeEventListener(visibilityChangeEvent, onVisibilityChange, false);
      }
    };
  }, [store]);

  let filling = 0;
  const size = (() => {
    const { w, h } = windowSize;
    const ratio = h / w;
    let scale;
    let css = {};
    if (ratio < 1.5) {
      scale = h / 960;
    } else {
      scale = w / 640;
      filling = (h - (960 * scale)) / scale / 3;
      css = {
        paddingTop: Math.floor(filling) + 42,
        paddingBottom: Math.floor(filling),
        marginTop: Math.floor(-480 - (filling * 1.5)),
      };
    }
    css[transform] = `scale(${scale})`;
    return css;
  })();

  return (
    <div
      className={style.app}
      style={size}
    >
      <div className={classnames({ [style.rect]: true, [style.drop]: drop })}>
        <Decorate />
        <div className={style.screen}>
          <div className={style.panel}>
            <Matrix
              matrix={matrix}
              cur={cur}
              reset={reset}
            />
            <Logo cur={!!cur} reset={reset} />
            <div className={style.state}>
              <Point cur={!!cur} point={points} max={max} />
              <p>{ cur ? i18n.cleans[lan] : i18n.startLine[lan] }</p>
              <Number number={cur ? clearLines : startLines} />
              <p>{i18n.level[lan]}</p>
              <Number
                number={cur ? speedRun : speedStart}
                length={1}
              />
              <p>{i18n.next[lan]}</p>
              <Next data={next} />
              <div className={style.bottom}>
                <Music data={music} />
                <Pause data={pause} />
                <Number time />
              </div>
            </div>
          </div>
        </div>
      </div>
      <Keyboard filling={filling} keyboard={keyboard} />
      <Guide />
    </div>
  );
}

export default App;
