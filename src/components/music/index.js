import { memo } from 'react';
import cn from 'classnames';

import * as style from './index.less';

function Music({ data }) {
  return (
    <div
      className={cn(
        {
          bg: true,
          [style.music]: true,
          [style.c]: !data,
        }
      )}
    />
  );
}

export default memo(Music);
