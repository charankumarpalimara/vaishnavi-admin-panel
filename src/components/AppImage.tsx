import React from "react";

export interface AppImageProps
  extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  fill?: boolean;
  priority?: boolean;
  unoptimized?: boolean;
}

export const AppImage: React.FC<AppImageProps> = ({
  src,
  alt,
  fill,
  priority: _priority,
  unoptimized: _unoptimized,
  className = "",
  style,
  ...rest
}) => {
  const mergedClassName = fill
    ? `absolute inset-0 w-full h-full ${className}`.trim()
    : className;

  return (
    <img
      src={src}
      alt={alt}
      className={mergedClassName}
      style={style}
      {...rest}
    />
  );
};

export default AppImage;
