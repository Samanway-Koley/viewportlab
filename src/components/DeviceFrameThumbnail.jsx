import React, { useMemo } from 'react';
import { getAutoMockupFrame, getMockupFrameUrl, getMockupGeometry } from '../services/mockupFrames';

/** A decorative, blank-screen device-frame sample for viewport preset cards. */
export function DeviceFrameThumbnail({ device }) {
  const frame = useMemo(() => getAutoMockupFrame(device), [device]);
  const url = useMemo(() => getMockupFrameUrl(frame), [frame]);
  const geometry = useMemo(() => frame ? getMockupGeometry(frame, device) : null, [frame, device]);
  if (!frame || !url || !geometry) return null;

  const boxWidth = 72;
  const boxHeight = 60;
  const rotated = Math.abs(geometry.rotation || 0) === 90;
  const scale = rotated
    ? Math.min(boxHeight / frame.width, boxWidth / frame.height)
    : Math.min(boxWidth / frame.width, boxHeight / frame.height);

  return <span className="device-frame-thumbnail" title={`${frame.title} device frame · visual reference only`} aria-label={`${frame.title} device frame preview, blank screen`}>
    <img
      src={url}
      alt={`${frame.title} device frame, blank screen`}
      loading="lazy"
      decoding="async"
      width={Math.round(frame.width * scale)}
      height={Math.round(frame.height * scale)}
      style={{
        position: 'absolute', left: '50%', top: '50%',
        width: Math.round(frame.width * scale), height: Math.round(frame.height * scale),
        maxWidth: 'none', objectFit: 'contain',
        transform: `translate(-50%, -50%) rotate(${geometry.rotation || 0}deg)`,
        transformOrigin: 'center center'
      }}
    />
  </span>;
}
