import Image from 'next/image';

interface PhotoProps {
  src: string;
  alt: string;
  /** How wide it is on the screen: decides which size is loaded. */
  sizes: string;
  className?: string;
  priority?: boolean;
}

/**
 * Fills its parent, which must be positioned. The site's own photos are sent
 * small, one from another site as it is: see images in next.config.js.
 */
export function Photo({ priority, ...props }: PhotoProps) {
  return (
    <Image
      fill
      unoptimized={!props.src.startsWith('/')}
      preload={priority}
      {...props}
    />
  );
}
