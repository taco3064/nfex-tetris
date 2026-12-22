import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import * as style from './index.less';
import { transform, i18n, lan } from '../../unit/const';
import { isMobile } from '../../unit';


export default function Guide() {
  const [mobile] = useState(isMobile);
  const [qrCode, setQRCode] = useState('');

  useEffect(() => {
    if (mobile) {
      return undefined;
    }
    let active = true;
    (async () => {
      try {
        const dataUrl = await QRCode.toDataURL(location.href, { margin: 1 });
        if (active) {
          setQRCode(dataUrl);
        }
      } catch (err) {
        // Generation failed: leave the QR code hidden.
      }
    })();
    return () => { active = false; };
  }, [mobile]);

  if (mobile) {
    return (
      null
    );
  }
  return (
    <div style={{ display: mobile ? 'none' : 'block' }}>
      <div className={`${style.guide} ${style.right}`}>
        <div className={style.up}>
          <em style={{ [transform]: 'translate(0,-3px) scale(1,2)' }} />
        </div>
        <div className={style.left}>
          <em style={{ [transform]: 'translate(-7px,3px) rotate(-90deg) scale(1,2)' }} />
        </div>
        <div className={style.down}>
          <em style={{ [transform]: 'translate(0,9px) rotate(180deg) scale(1,2)' }} /></div>
        <div className={style.right}>
          <em style={{ [transform]: 'translate(7px,3px)rotate(90deg) scale(1,2)' }} />
        </div>
      </div>
      <div className={`${style.guide} ${style.left}`}>
        <p>
          <a href="https://github.com/chvin/react-tetris" rel="noopener noreferrer" target="_blank" title={i18n.linkTitle[lan]}>{`${i18n.github[lan]}:`}</a><br />
          <iframe
            src="https://ghbtns.com/github-btn.html?user=chvin&repo=react-tetris&type=star&count=true"
            title="GitHub Star"
            frameBorder="0"
            scrolling="0"
            width="170px"
            height="20px"
            style={{ [transform]: 'scale(1.68)', [`${transform}Origin`]: 'center left' }}
          />
          <br />
          <iframe
            src="https://ghbtns.com/github-btn.html?user=chvin&repo=react-tetris&type=fork&count=true"
            title="GitHub Fork"
            frameBorder="0"
            scrolling="0"
            width="170px"
            height="20px"
            style={{ [transform]: 'scale(1.68)', [`${transform}Origin`]: 'center left' }}
          />
        </p>
        <div className={style.space}>SPACE</div>
      </div>
      { qrCode !== '' ? (
        <div className={`${style.guide} ${style.qr}`}>
          <img
            src={qrCode}
            alt={i18n.QRCode[lan]}
          />
        </div>
      ) : null }
    </div>
  );
}
