import { useEffect, useRef, useState } from 'react';

// People upload photos of several megabytes. On the live site Vercel hands out a small copy instead
// (vercel.json lists the widths it allows: 256, 640 and 1200).
const live = import.meta.env.PROD && window.location.hostname !== 'localhost';
const smallCopy = (src, width) => (live && /\/storage\/v1\/object\/public\/media\/.+\.(jpe?g|png|webp)$/i.test(src) ? `/_vercel/image?url=${encodeURIComponent(src)}&w=${width}&q=75` : src);

// A decorative picture that is fetched only when it is about to be seen. Falls back to the original.
export default function Photo({ src, width, ...rest }) {
  const img = useRef(null);
  const [near, setNear] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const watch = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); watch.disconnect(); } }, { rootMargin: '60px' });
    watch.observe(img.current);
    return () => watch.disconnect();
  }, []);
  return <img {...rest} ref={img} alt="" decoding="async" src={near ? (failed ? src : smallCopy(src, width)) : undefined} onError={() => setFailed(true)} />;
}
